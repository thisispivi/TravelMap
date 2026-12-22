import { LoaderFunctionArgs, replace } from "react-router";

import { Album, LoadedAlbum } from "@/data/albums";

import { albumLoader, IndexParamSchema } from "./GalleryAlbum.loader";

/**
 * The album a lightbox route resolves to, plus the photo it opens on.
 * @property {LoadedAlbum} album - The album, with its photos
 * @property {number} photoIdx - The open photo's position in the whole album
 */
export interface LightboxRouteData {
  album: LoadedAlbum;
  photoIdx: number;
}

/**
 * Resolves the lightbox route on top of its album, falling back to the
 * album itself for a photo that is not in it.
 * @param {LoaderFunctionArgs} args - React Router loader arguments
 * @param {Album["kind"]} kind - Which kind of album the route serves
 * @returns {Promise<LightboxRouteData>} The album and photo index
 */
export async function lightboxLoader(
  args: LoaderFunctionArgs,
  kind: Album["kind"],
): Promise<LightboxRouteData> {
  const album = await albumLoader(args, kind);
  const photoIdx = IndexParamSchema.safeParse(args.params.photoIdx);
  if (!photoIdx.success || photoIdx.data >= album.count)
    throw replace(`/gallery/${kind}/${encodeURIComponent(album.id)}`);

  return { album, photoIdx: photoIdx.data };
}
