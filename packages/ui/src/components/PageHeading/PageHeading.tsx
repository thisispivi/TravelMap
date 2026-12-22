import { ReactNode, useEffect, useRef } from "react";

/* The page's own title, from its HTML, which every screen's title ends with. */
let siteTitle: string | undefined;
/* The first heading, not a flag: StrictMode runs its effect twice. */
let firstHeading: HTMLHeadingElement | null = null;

/**
 * Properties accepted by the PageHeading component.
 * @property {string} name - What the screen shows, in words, for the browser title
 * @property {ReactNode} [children] - The heading's content, when it is more than the name
 * @property {string} [className] - The owner's class for it
 */
interface PageHeadingProps {
  name: string;
  children?: ReactNode;
  className?: string;
}

/**
 * PageHeading component
 * The one first-level heading of a screen. It names the browser tab, and takes
 * focus when its screen replaces another, since the control that led here is
 * usually gone. Focus is left alone on the first screen, and where something
 * on this screen or in a dialog already has it.
 * @component
 * @param {PageHeadingProps} props - The heading props
 * @param {string} props.name - What the screen shows, for the browser title
 * @param {ReactNode} [props.children] - The heading's content, by default the name
 * @param {string} [props.className] - The owner's class for it
 * @returns {ReactNode} The heading
 */
export function PageHeading({
  name,
  children = name,
  className,
}: PageHeadingProps): ReactNode {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    siteTitle ??= document.title;
    const title = `${name} · ${siteTitle}`;
    document.title = title;
    return () => {
      /* A screen that animates out must not rename the one that replaced it. */
      if (document.title === title) document.title = siteTitle ?? "";
    };
  }, [name]);

  useEffect(() => {
    firstHeading ??= headingRef.current;
    const active = document.activeElement;
    if (
      firstHeading === headingRef.current ||
      active?.closest("dialog, [role='dialog']") ||
      headingRef.current?.closest(".panel-frame")?.contains(active)
    )
      return;
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <h1 className={className} ref={headingRef} tabIndex={-1}>
      {children}
    </h1>
  );
}
