import type { TripJson } from "../schema";

/** How badly an authoring problem affects the published site. */
export type IssueSeverity = "blocking" | "warning" | "suggestion";

/**
 * What an issue is about, so an editor can select the subject across its panes
 * instead of leaving the reader to find it. Kept as a serializable union so an
 * issue can travel through a URL or a CI report unchanged.
 */
export type IssueSubject =
  | { kind: "trip"; tripId: string }
  | {
      kind: "step";
      tripId: string;
      index: number;
      outing?: number;
      leg?: number;
    }
  | { kind: "city"; cityId: string }
  | { kind: "config" };

/**
 * A concrete, reversible repair for an issue.
 * @property {string} label - Short imperative describing the repair
 * @property {(trip: TripJson) => TripJson} apply - Returns a repaired copy
 */
export interface IssueFix {
  label: string;
  apply: (trip: TripJson) => TripJson;
}

/**
 * One authoring problem, expressed once and rendered in several places.
 * `code` and `params` are the canonical form so a host can translate; `message`
 * carries plain English for hosts without translations, such as a CI check.
 * @property {string} code - Stable identifier, also the translation key suffix
 * @property {IssueSeverity} severity - How badly the problem affects the site
 * @property {IssueSubject} subject - What the issue is about
 * @property {string} path - Dataset-relative path of the offending document
 * @property {string} message - Untranslated fallback description
 * @property {Record<string, string | number>} [params] - Translation parameters
 * @property {IssueFix} [fix] - An available repair
 */
export interface Issue {
  code: string;
  severity: IssueSeverity;
  subject: IssueSubject;
  path: string;
  message: string;
  params?: Record<string, string | number>;
  fix?: IssueFix;
}

/**
 * Names the most serious severity among some issues, for a single mark that
 * stands for all of them.
 * @param {Issue[]} issues - Issues to inspect
 * @returns {IssueSeverity | undefined} The worst severity, or nothing when there are no issues
 */
export function worstSeverity(issues: Issue[]): IssueSeverity | undefined {
  return (["blocking", "warning", "suggestion"] as const).find((severity) =>
    issues.some((issue) => issue.severity === severity),
  );
}
