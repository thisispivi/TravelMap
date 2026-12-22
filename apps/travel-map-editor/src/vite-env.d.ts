/**
 * The build facts the editor's Vite config defines for its About.
 * @property {string} VITE_BUILD_VERSION - The released version
 * @property {string} VITE_BUILD_DATE - When the dev server started, as an ISO instant
 * @property {string} [VITE_BUILD_COMMIT] - The short commit, when it was known
 */
interface ImportMetaEnv {
  readonly VITE_BUILD_VERSION: string;
  readonly VITE_BUILD_DATE: string;
  readonly VITE_BUILD_COMMIT?: string;
}
