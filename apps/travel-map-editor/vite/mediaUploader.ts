import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream, existsSync } from "node:fs";
import { readFile, rm, stat } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";

import { type Image } from "@travelmap/core";
import sharp from "sharp";
import type { Plugin, ResolvedConfig, ViteDevServer } from "vite";
import { loadEnv } from "vite";
import { z } from "zod";

import { resolveOwnedPath, writeAtomically } from "./files.ts";
import {
  assertLocalRequest,
  RequestError,
  sendError,
  sendJson,
} from "./http.ts";

const run = promisify(execFile);

/* A phone video runs to a few hundred megabytes; anything larger is a mistake. */
const UPLOAD_LIMIT_BYTES = 300 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".tif",
  ".tiff",
  ".heic",
  ".avif",
]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".avi", ".mkv", ".flv"]);
/*
 * The editor sends three files at a time; more than that is a second tab or a
 * script, and each one holds up to 300 MB of temporary disk while it converts.
 */
const MAX_CONVERSIONS = 3;
/* Grabbing one frame takes seconds; a file that stalls ffmpeg longer is broken. */
const FFMPEG_TIMEOUT_MS = 2 * 60 * 1000;
/* A thumbnail or a 1.5 MB WEBP; a PUT still open after this has stalled. */
const BUNNY_PUT_TIMEOUT_MS = 2 * 60 * 1000;
const DEFAULT_MEDIA_ROOT = "/Travels";

/**
 * Treats an empty `.env` value as unset, which is how `example.env` leaves the
 * settings an author has not filled in yet.
 * @param {unknown} value - Raw environment value
 * @returns {unknown} The value, or undefined when it is an empty string
 */
function blankAsUnset(value: unknown): unknown {
  return value === "" ? undefined : value;
}

/**
 * Reads one whole-number encoding setting: a size in KB or an edge in pixels.
 * @param {number} fallback - Value used when the variable is blank or absent
 * @returns {z.ZodType<number>} Schema for the setting
 */
function encodingSetting(fallback: number): z.ZodType<number> {
  return z.preprocess(
    blankAsUnset,
    z.coerce.number().int().positive().default(fallback),
  );
}

/* Bunny zone and region names become part of the storage host and path. */
const BunnyNameSchema = z
  .string()
  .regex(/^[a-zA-Z0-9-]*$/, "Use only letters, digits, and dashes.")
  .default("");

/**
 * The editor's upload environment. Bunny credentials carry no `VITE_` prefix,
 * so Vite never exposes them to the browser; they are read here, on the server,
 * and nowhere else. Bunny is enabled only when both a zone and a key are set.
 */
const UploadEnvSchema = z
  .object({
    CDN_BASE_STORAGE_PATH: z.string().default(""),
    CDN_STORAGE_ZONE_API_KEY: z.string().default(""),
    CDN_STORAGE_ZONE_NAME: BunnyNameSchema,
    CDN_STORAGE_ZONE_REGION: BunnyNameSchema,
    COMPRESSED_MAX_SIZE: encodingSetting(1500),
    COMPRESSED_MIN_SIZE: encodingSetting(750),
    COMPRESSED_RESOLUTION: encodingSetting(2000),
    THUMBNAIL_MAX_SIZE: encodingSetting(250),
    THUMBNAIL_MIN_SIZE: encodingSetting(70),
    THUMBNAIL_RESOLUTION: encodingSetting(900),
  })
  .transform((env) => ({
    bunny:
      env.CDN_STORAGE_ZONE_NAME && env.CDN_STORAGE_ZONE_API_KEY
        ? {
            basePath: env.CDN_BASE_STORAGE_PATH.replace(/^\/+|\/+$/g, ""),
            key: env.CDN_STORAGE_ZONE_API_KEY,
            region: env.CDN_STORAGE_ZONE_REGION,
            zone: env.CDN_STORAGE_ZONE_NAME,
          }
        : null,
    compressed: {
      maxKb: env.COMPRESSED_MAX_SIZE,
      minKb: env.COMPRESSED_MIN_SIZE,
      resolution: env.COMPRESSED_RESOLUTION,
    },
    thumbnail: {
      maxKb: env.THUMBNAIL_MAX_SIZE,
      minKb: env.THUMBNAIL_MIN_SIZE,
      resolution: env.THUMBNAIL_RESOLUTION,
    },
  }));

/** Where an upload is going and how its variants are encoded. */
type UploadSettings = z.output<typeof UploadEnvSchema>;

/** A size window in kilobytes and a longest edge in pixels for one variant. */
export type VariantSettings = UploadSettings["compressed"];

/** Bunny Storage credentials, present only when Bunny is configured. */
type BunnySettings = NonNullable<UploadSettings["bunny"]>;

/** A folder or file name segment: no separators, no dot-only names. */
const SegmentSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^/\\:*?"<>|]+$/)
  .refine((value) => value !== "." && value !== "..");

const UploadQuerySchema = z.strictObject({
  city: SegmentSchema,
  country: SegmentSchema,
  name: z.string().trim().min(1).max(200),
  naming: z.enum(["hash", "replace"]).default("hash"),
  target: z.enum(["local", "bunny"]),
});

const SiteMediaSchema = z.looseObject({
  media: z.looseObject({ root: z.string().trim().min(1) }).optional(),
});

/**
 * Reduces a width and height to their smallest whole ratio, which is what the
 * gallery stores: it only needs the shape, not the pixel count.
 * @param {number} width - Width in pixels
 * @param {number} height - Height in pixels
 * @returns {{ width: number; height: number }} The reduced ratio
 */
export function reduceRatio(
  width: number,
  height: number,
): { width: number; height: number } {
  /**
   * Finds the greatest common divisor.
   * @param {number} a - First value
   * @param {number} b - Second value
   * @returns {number} Their greatest common divisor
   */
  const divisor = (a: number, b: number): number =>
    b === 0 ? a : divisor(b, a % b);
  const common = divisor(width, height) || 1;
  return { height: height / common, width: width / common };
}

/**
 * Turns an uploaded file's name into a safe, stable file stem, so uploading
 * the same photo twice overwrites rather than duplicates it.
 * @param {string} name - The original file name
 * @returns {string} A stem of letters, digits, dots, dashes and underscores
 */
export function safeStem(name: string): string {
  const stem = (name.split(/[\\/]/).pop() ?? "")
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^[-.]+|-+$/g, "");
  return stem || "photo";
}

/**
 * Encodes one WEBP variant at the highest quality, in steps of 5, whose file
 * fits under the size window's maximum. A small source is kept at full quality
 * instead of being crushed to reach a minimum it can never hit.
 * @param source - The decoded-orientation source bytes
 * @param settings - Size window and resolution
 * @returns The encoded WEBP
 */
export async function encodeWithinSize(
  source: Buffer,
  settings: VariantSettings,
): Promise<Buffer> {
  const resized = sharp(source)
    .rotate()
    .resize(settings.resolution, settings.resolution, {
      fit: "inside",
      withoutEnlargement: true,
    });

  /**
   * Encodes the resized image at one quality.
   * @param quality - WEBP quality, 1 to 100
   * @returns The encoded bytes
   */
  const encode = (quality: number): Promise<Buffer> =>
    resized.clone().webp({ quality }).toBuffer();
  const full = await encode(100);
  if (
    source.byteLength / 1024 < settings.minKb ||
    full.byteLength / 1024 <= settings.maxKb
  )
    return full;

  /*
   * The file shrinks as quality drops, so a binary search over qualities 10 to
   * 95 finds the highest that fits in about five encodes instead of eighteen.
   */
  let low = 2;
  let high = 19;
  let fitting: Buffer | undefined;
  while (low <= high) {
    const step = Math.floor((low + high) / 2);
    const encoded = await encode(step * 5);
    if (encoded.byteLength / 1024 <= settings.maxKb) {
      fitting = encoded;
      low = step + 1;
    } else high = step - 1;
  }
  return fitting ?? encode(10);
}

/**
 * Reads the encoding and Bunny settings, refusing to start on a value that is
 * set but malformed. Falling back to a default instead would quietly encode a
 * whole gallery at the wrong size, or upload locally while the author believes
 * Bunny is on.
 * @param {Record<string, string>} env - Loaded environment values
 * @returns {UploadSettings} The resolved settings
 */
export function readSettings(env: Record<string, string>): UploadSettings {
  const result = UploadEnvSchema.safeParse(env);
  if (result.success) return result.data;

  const problems = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid upload settings in .env — ${problems}`);
}

/**
 * Builds the Bunny Storage URL for one file.
 * @param {BunnySettings} bunny - Bunny credentials
 * @param {string} relativePath - Path below the configured base folder
 * @returns {string} The storage URL
 */
export function bunnyUrl(bunny: BunnySettings, relativePath: string): string {
  const host =
    bunny.region === "" || bunny.region === "de"
      ? "storage.bunnycdn.com"
      : `${bunny.region}.storage.bunnycdn.com`;
  const path = [bunny.basePath, relativePath].filter(Boolean).join("/");
  return `https://${host}/${bunny.zone}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Streams a request body to a temporary file, refusing anything over the limit
 * before it fills the disk.
 * @param {IncomingMessage} request - The upload request
 * @returns {Promise<string>} The temporary file path
 */
async function receiveFile(request: IncomingMessage): Promise<string> {
  const declared = Number(request.headers["content-length"] ?? 0);
  if (declared > UPLOAD_LIMIT_BYTES)
    throw new RequestError("fileTooLarge", "The file is larger than 300 MB.");
  const path = join(tmpdir(), `travelmap-upload-${randomUUID()}`);
  let received = 0;
  request.on("data", (chunk: Buffer) => {
    received += chunk.byteLength;
    if (received > UPLOAD_LIMIT_BYTES)
      request.destroy(
        new RequestError("fileTooLarge", "The file is larger than 300 MB."),
      );
  });
  try {
    await pipeline(request, createWriteStream(path));
  } catch (error) {
    await rm(path, { force: true });
    throw error instanceof RequestError
      ? error
      : new RequestError("uploadInterrupted", "The upload was interrupted.");
  }
  return path;
}

/**
 * Reports whether ffmpeg can be run, which video thumbnails need.
 * @returns {Promise<boolean>} Whether ffmpeg answered
 */
async function hasFfmpeg(): Promise<boolean> {
  try {
    await run("ffmpeg", ["-version"], { timeout: 10_000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Turns an upload into its gallery files and its manifest entry: a photo
 * becomes a full-size and a thumbnail WEBP; a video becomes a thumbnail of its
 * first frame and an entry waiting for its YouTube id. By default names carry a
 * hash of what they hold, so a new version never overwrites the pair the
 * manifest still points to: if one write fails, the old pair stays whole, and
 * the manifest moves to the new one only once the author saves the entry this
 * upload returns.
 * @param {string} file - The received temporary file
 * @param {string} name - The original file name
 * @param {UploadSettings} settings - Encoding settings
 * @param {"hash" | "replace"} naming - Stable names allow overwriting existing files
 * @param {AbortSignal} signal - Aborted when the author cancels the upload
 * @returns {Promise<{ files: { name: string; content: Buffer }[]; ratio: { width: number; height: number }; isVideo: boolean }>} Files to store, the reduced ratio, and whether it was a video
 */
async function processUpload(
  file: string,
  name: string,
  settings: UploadSettings,
  naming: "hash" | "replace",
  signal: AbortSignal,
): Promise<{
  files: { name: string; content: Buffer }[];
  ratio: { width: number; height: number };
  isVideo: boolean;
}> {
  const extension = extname(name).toLowerCase();
  const stem = safeStem(name);

  /**
   * Names a set of outputs after their combined content.
   * @param {Buffer[]} contents - The encoded outputs, in a fixed order
   * @returns {string} The stem with an optional content hash
   */
  const versioned = (contents: Buffer[]): string => {
    /* A video and photo can share a camera basename and must not share a thumbnail. */
    if (naming === "replace" && IMAGE_EXTENSIONS.has(extension)) return stem;
    const hash = createHash("sha256");
    for (const content of contents) hash.update(content);
    return `${stem}-${hash.digest("hex").slice(0, 8)}`;
  };

  if (VIDEO_EXTENSIONS.has(extension)) {
    if (!(await hasFfmpeg()))
      throw new RequestError(
        "ffmpegMissing",
        "Install ffmpeg to upload videos.",
      );
    const frame = `${file}.png`;
    try {
      await run(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-i", file, "-frames:v", "1", frame],
        { killSignal: "SIGKILL", signal, timeout: FFMPEG_TIMEOUT_MS },
      );
      const source = await readFile(frame);
      const { height = 1, width = 1 } = await sharp(source).metadata();
      const thumbnail = await encodeWithinSize(source, settings.thumbnail);
      return {
        files: [
          { content: thumbnail, name: `${versioned([thumbnail])}t.webp` },
        ],
        isVideo: true,
        ratio: reduceRatio(width, height),
      };
    } finally {
      await rm(frame, { force: true });
    }
  }

  if (!IMAGE_EXTENSIONS.has(extension))
    throw new RequestError(
      "notMedia",
      `${extension || "This file type"} is not a photo or video.`,
    );

  const source = await readFile(file);
  const {
    height = 1,
    orientation = 1,
    width = 1,
  } = await sharp(source).metadata();
  /* EXIF orientations 5–8 are quarter turns, so the stored ratio swaps. */
  const isTurned = orientation >= 5;
  const compressed = await encodeWithinSize(source, settings.compressed);
  const thumbnail = await encodeWithinSize(source, settings.thumbnail);
  const version = versioned([compressed, thumbnail]);
  return {
    files: [
      { content: compressed, name: `${version}c.webp` },
      { content: thumbnail, name: `${version}t.webp` },
    ],
    isVideo: false,
    ratio: isTurned ? reduceRatio(height, width) : reduceRatio(width, height),
  };
}

/**
 * Provides the editor's media endpoints: one that takes a photo or video,
 * encodes it the way the gallery expects, and stores it locally or on Bunny
 * Storage, and one that tells the browser which of those it can do.
 * @param {string} repoRoot - Absolute repository root, which holds `media/`
 * @param {string} dataRoot - Absolute dataset root, which holds the site config
 * @returns {Plugin} Serve-only Vite plugin
 */
export function mediaUploader(repoRoot: string, dataRoot: string): Plugin {
  let settings: UploadSettings = readSettings({});
  let conversions = 0;

  /**
   * Reads the media root the site configuration names.
   * @returns {Promise<string>} A root such as `/Travels`
   */
  async function mediaRoot(): Promise<string> {
    const path = join(dataRoot, "site.config.json");
    /* A dataset without a site configuration yet uses the documented default. */
    if (!existsSync(path)) return DEFAULT_MEDIA_ROOT;

    const config = SiteMediaSchema.parse(
      JSON.parse(await readFile(path, "utf8")),
    );
    const parts = (config.media?.root ?? DEFAULT_MEDIA_ROOT)
      .split(/[\\/]/)
      .filter((part) => part && part !== "." && part !== "..");
    return parts.length ? `/${parts.join("/")}` : DEFAULT_MEDIA_ROOT;
  }

  return {
    name: "media-uploader",
    apply: "serve",

    /**
     * Loads encoding and Bunny settings from the env directory Vite uses.
     * @param {ResolvedConfig} config - The resolved Vite config
     * @returns {void}
     */
    configResolved(config: ResolvedConfig): void {
      if (config.envDir)
        settings = readSettings(
          loadEnv(config.mode, config.envDir, [
            "CDN_",
            "COMPRESSED_",
            "THUMBNAIL_",
          ]),
        );
    },

    /**
     * Installs the media endpoints on the development server.
     * @param {ViteDevServer} server - Editor development server
     * @returns {void}
     */
    configureServer(server: ViteDevServer): void {
      server.middlewares.use("/__media/config", async (request, response) => {
        try {
          assertLocalRequest(request);
          sendJson(response, 200, {
            bunny: settings.bunny !== null,
            ffmpeg: await hasFfmpeg(),
            mediaRoot: await mediaRoot(),
          });
        } catch (error) {
          sendError(response, error, "Media settings could not be read.");
        }
      });

      server.middlewares.use("/__media/upload", async (request, response) => {
        if (request.method !== "POST") {
          sendJson(response, 405, {
            code: "badRequest",
            error: "Use POST to upload media.",
          });
          return;
        }
        let file: string | undefined;
        let isCounted = false;
        /* An author who cancels closes the request; stop converting and storing. */
        const cancelled = new AbortController();
        response.on("close", () => {
          if (!response.writableFinished) cancelled.abort();
        });
        try {
          assertLocalRequest(request);
          const query = UploadQuerySchema.parse(
            Object.fromEntries(
              new URL(request.url ?? "", "http://localhost").searchParams,
            ),
          );
          if (query.target === "bunny" && !settings.bunny)
            throw new RequestError(
              "storageNotConfigured",
              "Bunny Storage is not configured.",
            );
          if (conversions >= MAX_CONVERSIONS)
            throw new RequestError(
              "uploadsBusy",
              "Other uploads are still being processed. Try again shortly.",
              429,
            );
          conversions += 1;
          isCounted = true;
          file = await receiveFile(request);
          if ((await stat(file)).size === 0)
            throw new RequestError("emptyFile", "The file is empty.");

          const { files, isVideo, ratio } = await processUpload(
            file,
            query.name,
            settings,
            query.naming,
            cancelled.signal,
          );
          cancelled.signal.throwIfAborted();
          const root = await mediaRoot();
          const folder = `${query.country}/${query.city}`;
          /*
           * A photo's few outputs (original, thumbnail) are independent, so
           * they are stored at the same time; any failure rejects the upload.
           */
          await Promise.all(
            files.map(async (output) => {
              if (query.target === "bunny" && settings.bunny) {
                const upload = await fetch(
                  bunnyUrl(settings.bunny, `${folder}/${output.name}`),
                  {
                    body: new Uint8Array(output.content),
                    headers: {
                      AccessKey: settings.bunny.key,
                      "Content-Type": "application/octet-stream",
                    },
                    method: "PUT",
                    redirect: "error",
                    signal: AbortSignal.any([
                      cancelled.signal,
                      AbortSignal.timeout(BUNNY_PUT_TIMEOUT_MS),
                    ]),
                  },
                ).catch((error: unknown) => {
                  if (error instanceof Error && error.name === "TimeoutError")
                    throw new RequestError(
                      "storageTimeout",
                      "Bunny Storage did not answer in time.",
                      504,
                    );
                  throw error;
                });
                if (!upload.ok)
                  throw new RequestError(
                    "storageRejected",
                    `Bunny Storage rejected the upload (HTTP ${upload.status}).`,
                  );
                return;
              }
              const mediaDirectory = join(repoRoot, "media");
              await writeAtomically(
                await resolveOwnedPath(
                  mediaDirectory,
                  `${root.slice(1)}/${folder}/${output.name}`,
                ),
                output.content,
              );
            }),
          );

          /**
           * Builds the media-root path a manifest stores for one file.
           * @param {string} name - The stored file name
           * @returns {string} The path below the CDN or local media base
           */
          const url = (name: string): string => `${root}/${folder}/${name}`;
          const image: Image = isVideo
            ? { ...ratio, thumbnail: url(files[0].name), youtube: true }
            : {
                ...ratio,
                original: url(files[0].name),
                thumbnail: url(files[1].name),
              };
          sendJson(response, 200, image);
        } catch (error) {
          sendError(response, error, "The file could not be processed.");
        } finally {
          if (isCounted) conversions -= 1;
          if (file) await rm(file, { force: true });
        }
      });
    },
  };
}
