/** The pages that share a tab of the rail, in the order the switch shows them. */
export const TAB_SECTIONS = {
  places: [
    { id: "cities", to: "/places" },
    { id: "roles", to: "/places/roles" },
    { id: "unesco", to: "/places/unesco" },
  ],
  site: [
    { id: "details", to: "/site" },
    { id: "languages", to: "/site/languages" },
    { id: "map", to: "/site/map" },
  ],
} as const;

/** A tab that holds more than one page. */
export type SectionedTab = keyof typeof TAB_SECTIONS;

/** One page of such a tab. */
export type SectionId = (typeof TAB_SECTIONS)[SectionedTab][number]["id"];

/**
 * Tells whether a path edits the site configuration. Those pages share one
 * draft: two drafts of one file would overwrite each other's edits.
 * @param {string} pathname - The current path
 * @returns {boolean} Whether it is a page of the configuration
 */
export function isConfigPath(pathname: string): boolean {
  return Object.values(TAB_SECTIONS)
    .flat()
    .some(({ id, to }) => id !== "cities" && to === pathname);
}
