import {
  CoordinatesSchema,
  LocalDateSchema,
  type TransportMode,
  type TripJson,
} from "@travelmap/core";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { z } from "zod";

/** The input formats the editor can read without a network round trip. */
type ImportFormat =
  | "trip-json"
  | "bundle"
  | "csv"
  | "geojson"
  | "gpx"
  | "kml"
  | "text"
  | "unknown";

/** A parser problem that the UI can translate without parsing prose. */
type ImportProblemCode =
  | "csvMissingName"
  | "csvUnreadableDate"
  | "geoJsonNotPoint"
  | "invalidJson"
  | "invalidXml"
  | "unsupportedJson"
  | "unsupportedXml";

/**
 * One recoverable problem found while parsing imported content.
 * @property {ImportProblemCode} code - Translation key suffix
 * @property {number} [position] - One-based row or feature position
 */
interface ImportProblem {
  code: ImportProblemCode;
  position?: number;
}

/**
 * One place recovered from imported input, before it is matched to the dataset.
 * @property {number} line - Source line or row the place came from
 * @property {string} text - The original source text
 * @property {string} name - The parsed place name
 * @property {[number, number]} [coordinates] - Longitude and latitude when carried
 * @property {string} [sDate] - Arrival date when carried
 * @property {string} [eDate] - Departure date when carried
 * @property {TransportMode} [mode] - Transport used to reach it, when carried
 */
export interface ParsedRow {
  line: number;
  text: string;
  name: string;
  coordinates?: [number, number];
  sDate?: string;
  eDate?: string;
  mode?: TransportMode;
}

/**
 * The outcome of reading one input, whatever its format.
 * @property {ImportFormat} format - What the input was detected as
 * @property {ParsedRow[]} rows - Places recovered from it
 * @property {TripJson} [trip] - A complete trip, when the input carried one
 * @property {ImportProblem[]} problems - Content that could not be read
 */
export interface ParsedInput {
  format: ImportFormat;
  rows: ParsedRow[];
  trip?: TripJson;
  problems: ImportProblem[];
}

const MODE_WORDS: Record<string, TransportMode> = {
  bike: "walk",
  boat: "ferry",
  bus: "bus",
  car: "car",
  coach: "bus",
  cycle: "walk",
  drive: "car",
  drove: "car",
  ferry: "ferry",
  flew: "plane",
  flight: "plane",
  fly: "plane",
  plane: "plane",
  rail: "train",
  ship: "ferry",
  taxi: "taxi",
  train: "train",
  walk: "walk",
  walked: "walk",
};

/* Ends on "not a digit" rather than a word boundary, so a date with a time still reads. */
const ISO_DATE = /\b(\d{4}-\d{2}-\d{2})(?!\d)/;
const SLASH_DATE = /\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/;

/**
 * Reads a date out of a line, accepting the two forms people actually write.
 * Ambiguous `DD/MM` versus `MM/DD` is resolved as day-first, matching the
 * dataset's European origin; the review table shows the result either way.
 * @param {string} line - The source line
 * @returns {string | undefined} An ISO date when a real one is present
 */
function parseDate(line: string): string | undefined {
  const [, day, month, year] = SLASH_DATE.exec(line) ?? [];
  const date =
    ISO_DATE.exec(line)?.[1] ??
    `${year}-${month?.padStart(2, "0")}-${day?.padStart(2, "0")}`;
  return LocalDateSchema.safeParse(date).success ? date : undefined;
}

/**
 * Reads a transport mode out of a line's words.
 * @param {string} line - The source line
 * @returns {TransportMode | undefined} The mode when a keyword appears
 */
function parseMode(line: string): TransportMode | undefined {
  for (const word of line.toLowerCase().split(/[^a-z]+/))
    if (Object.hasOwn(MODE_WORDS, word)) return MODE_WORDS[word];
  return undefined;
}

/*
 * Words that introduce a place rather than name one. Stripped from the ends of
 * a line only, so a genuine "Port of Spain" keeps its middle intact.
 */
const FILLER_WORDS = new Set([
  "am",
  "arrive",
  "arrived",
  "at",
  "by",
  "day",
  "days",
  "for",
  "from",
  "in",
  "into",
  "night",
  "nights",
  "on",
  "onto",
  "overnight",
  "pm",
  "stay",
  "then",
  "to",
  "towards",
  "via",
]);

/**
 * Strips the decoration people put around a place name in a written itinerary:
 * bullets, day numbering, dates, transport verbs, and the little words that
 * join them. Everything is removed from the ends inward so a multi-word place
 * name survives intact.
 * @param {string} line - The source line
 * @returns {string} The bare place name
 */
function cleanName(line: string): string {
  /*
   * "Day 3: Rome" puts the place after the colon, while "Rome, Italy" puts the
   * qualifier after the comma. Taking the last colon-separated part and then
   * the first comma-separated one handles both without a grammar.
   */
  const afterLabel = line.split(":").at(-1) ?? line;
  const words = afterLabel
    .replace(ISO_DATE, " ")
    .replace(SLASH_DATE, " ")
    .replace(/^[\s\-*•\d.)]+/, " ")
    .replace(/[(){}[\]]/g, " ")
    .split(/[,;|]| - | – | — /)[0]
    .split(/\s+/)
    .filter(Boolean);

  while (words.length > 0) {
    const first = words[0].toLowerCase().replace(/[^a-z]/g, "");
    if (!first || Object.hasOwn(MODE_WORDS, first) || FILLER_WORDS.has(first))
      words.shift();
    else break;
  }
  while (words.length > 0) {
    const last = words
      .at(-1)!
      .toLowerCase()
      .replace(/[^a-z]/g, "");
    if (!last || Object.hasOwn(MODE_WORDS, last) || FILLER_WORDS.has(last))
      words.pop();
    else break;
  }
  return words.join(" ").trim();
}

/**
 * Reads a written itinerary line by line.
 * This is the non-AI path, and it is the default: most pasted itineraries are
 * one place per line, and a deterministic parser the author can see through is
 * worth more than a model that is right slightly more often.
 * @param {string} input - The pasted text
 * @returns {ParsedInput} What could be read from it
 */
export function parseText(input: string): ParsedInput {
  const rows: ParsedRow[] = [];
  input.split(/\r?\n/).forEach((raw, index) => {
    const text = raw.trim();
    if (!text) return;
    const name = cleanName(text);
    if (name.length < 2) return;
    const sDate = parseDate(text);
    rows.push({
      coordinates: undefined,
      eDate: sDate,
      line: index + 1,
      mode: parseMode(text),
      name,
      sDate,
      text,
    });
  });
  return { format: "text", problems: [], rows };
}

/**
 * Splits a delimited table into rows of trimmed cells. A quoted cell may hold
 * the delimiter, a line break or a doubled quote, as RFC 4180 describes.
 * @param {string} input - The table
 * @param {string} delimiter - The character between cells
 * @returns {{ cells: string[]; line: number }[]} Every row that is not blank, with the line it starts on
 */
function splitTable(
  input: string,
  delimiter: string,
): { cells: string[]; line: number }[] {
  const rows = [{ cells: [""], line: 1 }];
  let line = 1;
  let isQuoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    const { cells } = rows.at(-1)!;
    if (character === "\n") line += 1;
    if (isQuoted && character === '"' && input[index + 1] === '"') {
      cells[cells.length - 1] += '"';
      index += 1;
    } else if (character === '"' && (isQuoted || !cells.at(-1)!.trim()))
      isQuoted = !isQuoted;
    else if (isQuoted) cells[cells.length - 1] += character;
    else if (character === delimiter) cells.push("");
    else if (character === "\n") rows.push({ cells: [""], line });
    else cells[cells.length - 1] += character;
  }
  return rows
    .map((row) => ({ ...row, cells: row.cells.map((cell) => cell.trim()) }))
    .filter(({ cells }) => cells.some(Boolean));
}

/**
 * Reads a delimited table of places, using its header row to find the columns.
 * @param {string} input - The pasted or dropped CSV
 * @returns {ParsedInput} What could be read from it
 */
export function parseCsv(input: string): ParsedInput {
  const header = input.trimStart().split(/\r?\n/)[0];

  const delimiter = header.includes("\t")
    ? "\t"
    : header.includes(";")
      ? ";"
      : ",";
  const [heading, ...body] = splitTable(input, delimiter);
  if (!heading) return { format: "csv", problems: [], rows: [] };
  const columns = heading.cells.map((name) => name.toLowerCase());

  /**
   * Finds the first column matching any of the names a header might use.
   * @param {string[]} names - Accepted header names
   * @returns {number} The column index, or -1 when absent
   */
  const indexOf = (...names: string[]): number => {
    const accepted = new Set(names);
    return columns.findIndex((column) => accepted.has(column));
  };
  const nameAt = indexOf("name", "place", "city");
  const latitudeAt = indexOf("lat", "latitude");
  const longitudeAt = indexOf("lng", "lon", "long", "longitude");
  const startAt = indexOf("start", "arrival", "from", "sdate");
  const endAt = indexOf("end", "departure", "to", "edate");
  const modeAt = indexOf("mode", "transport");
  const problems: ImportProblem[] = [];
  const rows: ParsedRow[] = [];

  body.forEach(({ cells, line }) => {
    const name = (nameAt >= 0 ? cells[nameAt] : cells[0]) ?? "";
    if (!name) {
      problems.push({ code: "csvMissingName", position: line });
      return;
    }
    const start = cells[startAt] ?? "";
    const end = cells[endAt] ?? "";
    const sDate = parseDate(start);
    const eDate = parseDate(end);
    if ((start && !sDate) || (end && !eDate))
      problems.push({ code: "csvUnreadableDate", position: line });
    const coordinates = parseCoordinates(cells[longitudeAt], cells[latitudeAt]);
    rows.push({
      coordinates,
      eDate,
      line,
      mode: modeAt >= 0 ? parseMode(cells[modeAt] ?? "") : undefined,
      name,
      sDate,
      text: cells.join(delimiter),
    });
  });
  return { format: "csv", problems, rows };
}

/**
 * Reads point features out of GeoJSON, ignoring geometry the dataset has no
 * place for: a city is a point, so a polygon carries nothing usable.
 * @param {unknown} value - The parsed GeoJSON
 * @returns {ParsedInput} What could be read from it
 */
export function parseGeoJson(value: unknown): ParsedInput {
  const collection = z
    .looseObject({ features: z.array(z.unknown()) })
    .safeParse(value);
  if (!collection.success)
    return {
      format: "geojson",
      problems: [{ code: "unsupportedJson" }],
      rows: [],
    };
  const problems: ImportProblem[] = [];
  const rows: ParsedRow[] = [];

  collection.data.features.forEach((value, index) => {
    const feature = PointFeatureSchema.safeParse(value);
    if (!feature.success) {
      problems.push({ code: "geoJsonNotPoint", position: index + 1 });
      return;
    }
    const [longitude, latitude] = feature.data.geometry.coordinates;
    const name =
      feature.data.properties?.name ??
      feature.data.properties?.title ??
      `#${index + 1}`;
    rows.push({
      coordinates: [longitude, latitude],
      line: index + 1,
      name,
      text: name,
    });
  });
  return { format: "geojson", problems, rows };
}

/* GeoJSON permits extra properties and an optional altitude after longitude/latitude. */
const PointFeatureSchema = z.looseObject({
  geometry: z.looseObject({
    type: z.literal("Point"),
    coordinates: CoordinatesSchema.rest(z.number()),
  }),
  properties: z
    .looseObject({ name: z.string().optional(), title: z.string().optional() })
    .nullish(),
});
const TextCoordinatesSchema = z
  .tuple([z.string().trim().min(1), z.string().trim().min(1)])
  .transform(([longitude, latitude]) => [Number(longitude), Number(latitude)])
  .pipe(CoordinatesSchema);

/**
 * Validates textual coordinates without turning an empty field into zero.
 * @param {unknown} longitude - CSV cell or XML attribute
 * @param {unknown} latitude - CSV cell or XML attribute
 * @returns {[number, number] | undefined} Valid coordinates, if both fields are present
 */
function parseCoordinates(
  longitude: unknown,
  latitude: unknown,
): [number, number] | undefined {
  const parsed = TextCoordinatesSchema.safeParse([longitude, latitude]);
  return parsed.success ? parsed.data : undefined;
}

/* DTD entities can expand imported input far beyond the source file's size. */
const XML_DOCTYPE = /<!DOCTYPE/i;
const XML_PARSER = new XMLParser({
  attributeNamePrefix: "",
  ignoreAttributes: false,
  parseAttributeValue: false,
  parseTagValue: false,
  removeNSPrefix: true,
  trimValues: true,
});

/**
 * Narrows parser output to an XML element-shaped record before reading it.
 * @param {unknown} value - Candidate parser value
 * @returns {value is Record<string, unknown>} Whether the value can contain XML fields
 */
function isXmlRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Finds every value for a named XML element beneath parser output. GPX and KML
 * allow extension elements around their standard fields, so traversal cannot
 * assume one fixed wrapper shape.
 * @param {unknown} value - XML parser output to search
 * @param {string} elementName - Namespace-free element name to find
 * @returns {unknown[]} Values carried by matching elements
 */
function xmlValues(value: unknown, elementName: string): unknown[] {
  if (Array.isArray(value))
    return value.flatMap((item) => xmlValues(item, elementName));
  if (!isXmlRecord(value)) return [];

  return Object.entries(value).flatMap(([name, child]) => {
    if (name !== elementName) return xmlValues(child, elementName);
    return Array.isArray(child) ? child : [child];
  });
}

/**
 * Reads the first text value carried by a named descendant element.
 * @param {unknown} value - XML parser output to search
 * @param {string} elementName - Namespace-free element name to read
 * @returns {string | undefined} Trimmed element text when present
 */
function xmlText(value: unknown, elementName: string): string | undefined {
  const text = xmlValues(value, elementName).find(
    (candidate) => typeof candidate === "string",
  );
  return typeof text === "string" ? text.trim() : undefined;
}

/**
 * Reads waypoints out of GPX or placemarks out of KML without creating DOM
 * nodes from imported markup. DTDs are rejected before validation so custom
 * entities cannot amplify a small import into an expensive expansion.
 * @param {string} input - The dropped file contents
 * @param {"gpx" | "kml"} format - Which of the two it is
 * @returns {ParsedInput} What could be read from it
 */
export function parseXmlPlaces(
  input: string,
  format: "gpx" | "kml",
): ParsedInput {
  if (XML_DOCTYPE.test(input) || XMLValidator.validate(input) !== true)
    return {
      format,
      problems: [{ code: "invalidXml" }],
      rows: [],
    };

  let document: unknown;
  try {
    document = XML_PARSER.parse(input);
  } catch {
    return {
      format,
      problems: [{ code: "invalidXml" }],
      rows: [],
    };
  }

  const rows: ParsedRow[] = [];
  if (format === "gpx") {
    xmlValues(document, "wpt").forEach((node, index) => {
      if (!isXmlRecord(node)) return;
      const coordinates = parseCoordinates(node.lon, node.lat);
      if (!coordinates) return;
      const name = xmlText(node, "name");
      rows.push({
        coordinates,
        line: index + 1,
        name: name || `#${index + 1}`,
        text: name || `#${index + 1}`,
      });
    });
    return { format, problems: [], rows };
  }

  xmlValues(document, "Placemark").forEach((node, index) => {
    const point = xmlValues(node, "Point")[0];
    const raw = xmlText(point, "coordinates");
    if (!raw) return;
    const [longitude, latitude] = raw.split(",");
    const coordinates = parseCoordinates(longitude, latitude);
    if (!coordinates) return;
    const name = xmlText(node, "name");
    rows.push({
      coordinates,
      line: index + 1,
      name: name || `#${index + 1}`,
      text: name || `#${index + 1}`,
    });
  });
  return { format, problems: [], rows };
}
