import { easeOut } from "@travelmap/ui/lib/motion";
import { AnimatePresence, m } from "framer-motion";
import { ReactNode } from "react";

/* Clipped only while it moves, so an open menu or focus ring is never cut. */
const VARIANTS = {
  closed: { height: 0, opacity: 0, overflow: "hidden" },
  open: {
    height: "auto",
    opacity: 1,
    transitionEnd: { overflow: "visible" },
  },
};

/**
 * Properties accepted by the Collapse component.
 * @property {boolean} isOpen - Whether the content is showing
 * @property {ReactNode} children - What unfolds
 */
interface CollapseProps {
  isOpen: boolean;
  children: ReactNode;
}

/**
 * Collapse component
 * Content that unfolds to its own height and folds back. Closed content is
 * not in the page at all, and nothing moves when the screen first opens.
 * @component
 * @param {CollapseProps} props - The collapse props
 * @param {boolean} props.isOpen - Whether the content is showing
 * @param {ReactNode} props.children - What unfolds
 * @returns {ReactNode} The content
 */
export function Collapse({ isOpen, children }: CollapseProps): ReactNode {
  return (
    <AnimatePresence initial={false}>
      {isOpen ? (
        <m.div
          animate="open"
          exit="closed"
          initial="closed"
          transition={easeOut}
          variants={VARIANTS}
        >
          {children}
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
