import { Button } from "@travelmap/ui/components/Button/Button";
import { PageHeading } from "@travelmap/ui/components/PageHeading/PageHeading";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Component, PropsWithChildren, ReactNode } from "react";
import { Link } from "react-router";

/**
 * CrashedScreen component
 * Stands in for a screen that failed to render, with a way to retry or leave.
 * @component
 * @param {{ onRetry: () => void }} props
 * @param {() => void} props.onRetry - Renders the screen again
 * @returns {ReactNode} The message and its two ways out
 */
function CrashedScreen({ onRetry }: { onRetry: () => void }): ReactNode {
  const { t } = useLanguage(["editor"]);
  return (
    <div className="editor__screen">
      <div className="editor__empty" role="alert">
        <PageHeading name={t("app.crashed")} />
        <p>{t("app.crashedHint")}</p>
        <Button onClick={onRetry} variant="primary">
          {t("app.tryAgain")}
        </Button>
        <Link className="button button--neutral" onClick={onRetry} to="/">
          {t("app.backToOverview")}
        </Link>
      </div>
    </div>
  );
}

/**
 * ScreenBoundary component
 * Keeps the navigation and the map usable when one screen fails to render. A
 * class because React offers no hook for catching a rendering error; React
 * itself logs the error to the console. Keyed by route, so moving on clears it.
 * @component
 */
export class ScreenBoundary extends Component<
  PropsWithChildren,
  { hasCrashed: boolean }
> {
  state = { hasCrashed: false };

  /**
   * Switches to the fallback once a child has thrown.
   * @returns {{ hasCrashed: boolean }} The failed state
   */
  static getDerivedStateFromError(): { hasCrashed: boolean } {
    return { hasCrashed: true };
  }

  /**
   * Shows the screen, or the fallback once it has failed.
   * @returns {ReactNode} The screen or its stand-in
   */
  render(): ReactNode {
    const { children } = this.props;
    const { hasCrashed } = this.state;
    return hasCrashed ? (
      <CrashedScreen onRetry={() => this.setState({ hasCrashed: false })} />
    ) : (
      children
    );
  }
}
