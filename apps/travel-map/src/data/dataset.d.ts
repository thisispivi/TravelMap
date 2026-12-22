/** The dataset as the `published-dataset` plugin ships it; raw until `buildWorld` validates it. */
declare module "virtual:dataset" {
  export const cities: unknown[];
  export const config: unknown;
  export const trips: unknown[];
  export const photoIndex: Record<string, string>;
  export const manifests: Record<string, () => Promise<unknown>>;
}
