/* Kept in step with the "Version bump" check in .github/workflows/release.yml. */
const SHIPS_NOTHING =
  /(\.md$|^docs\/|^\.github\/|^\.claude\/|^\.agents\/|^LICENSE$)/;

/**
 * Picks the changed files that need a release before they can be deployed.
 * Documentation, CI and agent files reach `main` without one.
 * @param {string[]} files - Repository paths changed since the version's tag
 * @returns {string[]} The files whose change no release covers
 */
export function unreleasedFiles(files) {
  return files.filter((file) => file && !SHIPS_NOTHING.test(file));
}
