import "./EditorShell.scss";

import { useMotionPreference } from "@travelmap/ui/hooks/useMotionPreference";
import { useThemeDetector } from "@travelmap/ui/hooks/useThemeDetector";
import { MotionConfig } from "framer-motion";
import { ReactNode, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

import { EditorMap } from "@/features/map/components/EditorMap/EditorMap";
import { CommandPalette } from "@/features/palette/components/CommandPalette/CommandPalette";
import { SaveChip } from "@/shared/components/SaveChip/SaveChip";
import { isConfigPath } from "@/shared/components/SectionSwitch/SectionSwitch.sections";
import { useSaveStatus } from "@/shared/context/SaveStatus.context";

import { EditorRoutes } from "../routing/EditorRoutes";
import { EditorNav } from "./EditorShell.nav";
import { ScreenBoundary } from "./ScreenBoundary";

/**
 * EditorShell component
 * The editor's shell, built like the site's: one map fills the window, the
 * rail runs down its left edge, and every screen opens in a frosted panel
 * beside the map. The map stays mounted while the panel changes, and each
 * screen tells it what to draw.
 * @component
 * @returns {ReactNode} The local editor UI
 */
export function EditorShell(): ReactNode {
  const { isDarkTheme } = useThemeDetector();
  const { reducedMotion } = useMotionPreference();
  const { status } = useSaveStatus();
  const { pathname } = useLocation();
  const panelRef = useRef<HTMLElement>(null);
  const [insetLeft, setInsetLeft] = useState(0);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const observer = new ResizeObserver(() =>
      setInsetLeft(panel.getBoundingClientRect().right),
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion={reducedMotion}>
      <div className="editor">
        <EditorMap insetLeft={insetLeft} isDarkTheme={isDarkTheme} />
        <EditorNav />
        <main className="editor__panel" ref={panelRef}>
          {/* The configuration's pages edit one draft, so they stay one screen. */}
          <ScreenBoundary key={isConfigPath(pathname) ? "config" : pathname}>
            <EditorRoutes />
          </ScreenBoundary>
        </main>
        {status ? (
          <div className="editor__status">
            <SaveChip
              error={status.error}
              onRetry={status.retry}
              savedAt={status.savedAt}
              state={status.state}
            />
          </div>
        ) : null}
        <CommandPalette />
      </div>
    </MotionConfig>
  );
}
