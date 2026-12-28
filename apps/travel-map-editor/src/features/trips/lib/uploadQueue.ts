import { Image, ImageSchema } from "@travelmap/core";
import { z } from "zod";

import {
  EditorError,
  errorFromResponse,
  parseJsonResponse,
} from "@/data/httpResponse";

/** How far one file has got. */
type UploadStatus = "waiting" | "uploading" | "processing" | "done" | "failed";

/**
 * One file in the upload panel.
 * @property {string} id - Stable key for the row
 * @property {File} file - The chosen file
 * @property {UploadStatus} status - How far it has got
 * @property {number} progress - Bytes sent, from 0 to 1
 * @property {string} [error] - Why it failed, in words the author can act on
 * @property {Image} [image] - The manifest entry once the server has made it
 */
export interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  progress: number;
  error?: string;
  image?: Image;
}

/**
 * Where uploads for one visit go.
 * @property {string} country - The visit's country id
 * @property {string} city - The visit's city id
 * @property {"hash" | "replace"} naming - How to handle changed files
 * @property {"local" | "bunny"} target - Local media folder or Bunny Storage
 */
export interface UploadDestination {
  country: string;
  city: string;
  naming: "hash" | "replace";
  target: "local" | "bunny";
}

/** What the editor's server can do with media, so the panel offers only that. */
const MediaConfigSchema = z.strictObject({
  bunny: z.boolean(),
  ffmpeg: z.boolean(),
  mediaRoot: z.string(),
});

/** What the editor's server can do with media. */
export type MediaConfig = z.infer<typeof MediaConfigSchema>;

/* Three keeps a home connection busy without starving the encoder. */
export const UPLOAD_CONCURRENCY = 3;

/**
 * Sends one file to the editor's server, reporting bytes sent as it goes.
 * XHR rather than fetch because fetch still cannot report upload progress.
 * @param {File} file - The file
 * @param {UploadDestination} destination - Where it goes
 * @param {(progress: number) => void} onProgress - Called with 0–1 as bytes leave
 * @returns {Promise<Image>} The manifest entry the server made
 */
export function uploadFile(
  file: File,
  destination: UploadDestination,
  onProgress: (progress: number) => void,
): Promise<Image> {
  const query = new URLSearchParams({ ...destination, name: file.name });
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `/__media/upload?${query}`);
    request.setRequestHeader("Content-Type", "application/octet-stream");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onerror = () =>
      reject(
        new EditorError(
          "connectionLost",
          "The connection to the editor was lost.",
        ),
      );
    request.onload = () => {
      let body: unknown;
      try {
        body = JSON.parse(request.responseText);
      } catch {
        reject(
          new EditorError(
            "unreadableResponse",
            "The editor sent back something unreadable.",
          ),
        );
        return;
      }
      if (request.status === 200) {
        const image = ImageSchema.safeParse(body);
        if (image.success) resolve(image.data);
        else
          reject(
            new EditorError(
              "unreadableResponse",
              "The editor sent back an invalid gallery entry.",
            ),
          );
        return;
      }
      reject(errorFromResponse(request.status, body));
    };
    request.send(file);
  });
}

const fileOrder = new Intl.Collator("en", { numeric: true });

function fileName(image: Image): string {
  /* The generated thumbnail suffix would put ABt.webp before At.webp. */
  return image.thumbnail
    .slice(image.thumbnail.lastIndexOf("/") + 1)
    .replace(/t\.webp$/i, "");
}

function compareFiles(first: Image, second: Image): number {
  return (
    fileOrder.compare(fileName(first), fileName(second)) ||
    fileOrder.compare(first.thumbnail, second.thumbnail)
  );
}

/**
 * Sorts the merged gallery by filename unless numbered visits pin existing
 * positions. In that case only the newly appended photos can be sorted.
 * @param existing - Current gallery
 * @param added - Successful uploads in write order
 * @param preservePositions - Whether a visit references a photo range
 * @returns The gallery to write
 */
export function nextManifest(
  existing: Image[],
  added: Image[],
  preservePositions: boolean,
): Image[] {
  const byThumbnail = new Map(added.map((image) => [image.thumbnail, image]));
  const kept = existing.map((image) => {
    const replacement = byThumbnail.get(image.thumbnail);
    return replacement ? { ...image, ...replacement } : image;
  });
  for (const image of existing) byThumbnail.delete(image.thumbnail);
  const fresh = [...byThumbnail.values()];
  return preservePositions
    ? [...kept, ...fresh.sort(compareFiles)]
    : [...kept, ...fresh].sort(compareFiles);
}

/**
 * Asks the editor's server what it can do with media.
 * @returns {Promise<MediaConfig>} Whether Bunny and ffmpeg are available, and the media root
 */
export async function fetchMediaConfig(): Promise<MediaConfig> {
  return parseJsonResponse(await fetch("/__media/config"), MediaConfigSchema);
}
