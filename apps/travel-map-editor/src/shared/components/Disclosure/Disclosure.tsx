import "./Disclosure.scss";

import { ChevronDown } from "lucide-react";
import { ReactNode } from "react";

import { Collapse } from "../Collapse/Collapse";

/**
 * Properties accepted by the Disclosure component.
 * @property {ReactNode} summary - What always shows, and opens the rest when pressed
 * @property {boolean} isOpen - Whether the rest is showing
 * @property {() => void} onToggle - Opens or closes it
 * @property {ReactNode} children - The fields that unfold
 */
interface DisclosureProps {
  summary: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/**
 * Disclosure component
 * The editor's one accordion: a row that unfolds its fields below a dashed
 * line while its chevron turns.
 * @component
 * @param {DisclosureProps} props - The disclosure props
 * @param {ReactNode} props.summary - What always shows
 * @param {boolean} props.isOpen - Whether the rest is showing
 * @param {() => void} props.onToggle - Opens or closes it
 * @param {ReactNode} props.children - The fields that unfold
 * @returns {ReactNode} The accordion
 */
export function Disclosure({
  summary,
  isOpen,
  onToggle,
  children,
}: DisclosureProps): ReactNode {
  return (
    <>
      <button
        aria-expanded={isOpen}
        className="disclosure"
        onClick={onToggle}
        type="button"
      >
        {summary}
        <ChevronDown aria-hidden="true" className="disclosure__chevron" />
      </button>
      <Collapse isOpen={isOpen}>
        <div className="disclosure__body">{children}</div>
      </Collapse>
    </>
  );
}
