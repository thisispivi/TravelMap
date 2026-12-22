import type { Image } from "@travelmap/core";
import { findCountry, ImageSchema, toId } from "@travelmap/core";

import type { DatasetSnapshot } from "@/data/store";

import { youtubeId } from "./youtubeId";

/** A problem found while reading a photo manifest. */
type PhotoManifestProblemCode =
  | "invalidJson"
  | "notArray"
  | "invalidEntry"
  | "missingOriginal"
  | "unexpectedRoot";

/** Whether a manifest problem blocks the import or only needs review. */
type PhotoManifestProblemSeverity = "error" | "warning";

/**
 * One validation result tied to an optional manifest entry or media path.
 * @property {PhotoManifestProblemCode} code - Translation and handling key
 * @property {number} [index] - Zero-based manifest entry index
 * @property {string} [path] - Path that does not use the configured root
 * @property {PhotoManifestProblemSeverity} severity - Whether import is blocked
 */
interface PhotoManifestProblem {
  code: PhotoManifestProblemCode;
  index?: number;
  path?: string;
  severity: PhotoManifestProblemSeverity;
}

/**
 * Parsed media entries and every issue the import review needs to surface.
 * @property {Image[]} images - Structurally valid entries
 * @property {PhotoManifestProblem[]} problems - Blocking errors and warnings
 */
export interface ParsedPhotoManifest {
  images: Image[];
  problems: PhotoManifestProblem[];
}

/**
 * A visit that photos can be attached to: a stay, or a place seen on a day
 * trip or along a journey, for which both dates are the same day.
 * @property {string} cityId - The place
 * @property {string} sDate - The first day
 * @property {string} eDate - The last day
 */
export interface PhotoVisit {
  cityId: string;
  sDate: string;
  eDate: string;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Converts an ISO date into the compact manifest filename format.
 * @param {string} value - Stop date beginning with YYYY-MM-DD
 * @returns {string} Date formatted as DDMMYY
 */
function compactDate(value: string): string {
  const match = ISO_DATE.exec(value);
  if (!match) throw new Error(`Invalid stop date: ${value}`);
  return `${match[3]}${match[2]}${match[1].slice(2)}`;
}

/**
 * Normalizes the configured media prefix for consistent path comparisons.
 * @param {string} mediaRoot - Authored root from site.config.json
 * @returns {string} Root with a leading slash and no trailing slash
 */
function normalizeMediaRoot(mediaRoot: string): string {
  const root = mediaRoot.trim().replaceAll("\\", "/");
  const parts = root.split("/").filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === "." || part === ".."))
    return "/Travels";
  return `/${parts.join("/")}`;
}

/**
 * Reports whether a visit resolves to a manifest path. The import entry point
 * calls this so a visit left pointing at a deleted city disables the action
 * instead of throwing while the dialog renders.
 * @param {DatasetSnapshot} dataset - Current editor dataset
 * @param {PhotoVisit} step - Visit whose city and dates define the path
 * @returns {boolean} Whether the visit can receive an imported manifest
 */
export function canImportForVisit(
  dataset: DatasetSnapshot,
  step: PhotoVisit,
): boolean {
  return (
    dataset.cities.some(({ value }) => value.id === step.cityId) &&
    ISO_DATE.test(step.sDate) &&
    ISO_DATE.test(step.eDate)
  );
}

/**
 * Names the folder a city's photos live in, on the CDN and in the dataset
 * alike. Both name a country in words rather than by its code.
 * @param {DatasetSnapshot} dataset - Current editor dataset
 * @param {string} cityId - The city the photos were taken in
 * @returns {{ city: string; country: string }} The folder's two segments
 */
export function photoFolderFor(
  dataset: DatasetSnapshot,
  cityId: string,
): { city: string; country: string } {
  const city = dataset.cities.find(({ value }) => value.id === cityId)?.value;
  if (!city) throw new Error(`Unknown city: ${cityId}`);
  return {
    city: city.id,
    country: toId(findCountry(city.countryId)?.name ?? city.countryId),
  };
}

/**
 * Resolves the canonical photo document path from a visit and its city record.
 * @param {DatasetSnapshot} dataset - Current editor dataset
 * @param {PhotoVisit} step - Visit whose city and dates define the path
 * @returns {string} Dataset-relative photo manifest path
 */
export function manifestPathForVisit(
  dataset: DatasetSnapshot,
  step: PhotoVisit,
): string {
  const { city, country } = photoFolderFor(dataset, step.cityId);
  return `photos/${country}/${city}/tr_${compactDate(step.sDate)}_${compactDate(step.eDate)}.json`;
}

/**
 * Converts a dataset photo path into the reference stored on a stay or leg.
 * @param {string} path - Dataset-relative photo manifest path
 * @returns {string} Photo path without the collection prefix and extension
 */
export function manifestKeyFor(path: string): string {
  return path.replace(/^photos\//, "").replace(/\.json$/, "");
}

/**
 * Validates uploader JSON and reports reviewable video and media-root issues.
 * Invalid entries are excluded so callers cannot accidentally persist them.
 * @param {string} text - Pasted or selected JSON source
 * @param {string} [mediaRoot="/Travels"] - Expected generated path prefix
 * @returns {ParsedPhotoManifest} Valid entries plus errors and warnings
 */
export function parseManifest(
  text: string,
  mediaRoot = "/Travels",
): ParsedPhotoManifest {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return {
      images: [],
      problems: [{ code: "invalidJson", severity: "error" }],
    };
  }
  if (!Array.isArray(value))
    return {
      images: [],
      problems: [{ code: "notArray", severity: "error" }],
    };

  const root = normalizeMediaRoot(mediaRoot || "/Travels");
  const images: Image[] = [];
  const problems: PhotoManifestProblem[] = [];

  value.forEach((entry, index) => {
    const parsed = ImageSchema.safeParse(entry);
    if (!parsed.success) {
      problems.push({ code: "invalidEntry", index, severity: "error" });
      return;
    }

    /* An empty id is stored as an absent one, so a later read cannot mistake it. */
    const { original, youtube } = parsed.data;
    const videoId = youtube ? youtubeId(original) : null;
    const image: Image = {
      ...parsed.data,
      original: videoId ?? (original || undefined),
    };
    images.push(image);

    if (youtube && !videoId)
      problems.push({ code: "missingOriginal", index, severity: "warning" });
    const paths = [
      image.thumbnail,
      ...(image.original && !image.youtube ? [image.original] : []),
    ];
    for (const path of paths)
      if (path !== root && !path.startsWith(`${root}/`))
        problems.push({
          code: "unexpectedRoot",
          index,
          path,
          severity: "warning",
        });
  });

  return problems.some(({ severity }) => severity === "error")
    ? { images: [], problems }
    : { images, problems };
}
