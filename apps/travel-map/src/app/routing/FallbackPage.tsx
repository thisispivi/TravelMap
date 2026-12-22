import "./FallbackPage.scss";

import { Button } from "@travelmap/ui/components/Button/Button";
import { PageHeading } from "@travelmap/ui/components/PageHeading/PageHeading";
import { getWithExpiry, setWithExpiry } from "@travelmap/ui/lib/storage";
import { ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";

/*
 * Long enough that a single stale-chunk reload settles, short enough that a
 * genuinely broken deploy is retried on the viewer's next visit.
 */
const CHUNK_RELOAD_COOLDOWN_MS = 10_000;
const CHUNK_LOAD_FAILURE_PATTERN =
  /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk \d+ failed/i;

/**
 * FallbackPage component
 * Renders route and application errors and retries stale dynamic chunks once.
 * @component
 * @returns {ReactNode} The route error page
 */
export function FallbackPage(): ReactNode {
  const routerError = useRouteError();
  const { t } = useTranslation(["error"]);
  const navigate = useNavigate();

  const isHttpError = isRouteErrorResponse(routerError);

  const rawError =
    !isHttpError &&
    routerError != null &&
    typeof routerError === "object" &&
    "error" in routerError
      ? routerError.error
      : routerError;

  const error = rawError instanceof Error ? rawError : null;

  /* The reader gets a plain message; the details are for whoever opens the console. */
  useEffect(() => {
    if (!isHttpError) console.error(rawError);
  }, [isHttpError, rawError]);

  useEffect(() => {
    if (
      isHttpError ||
      !error ||
      !CHUNK_LOAD_FAILURE_PATTERN.test(error.message)
    )
      return;
    if (!getWithExpiry("chunk_failed")) {
      setWithExpiry("chunk_failed", true, CHUNK_RELOAD_COOLDOWN_MS);
      window.location.reload();
    }
  }, [error, isHttpError]);

  const is404 = isHttpError && routerError.status === 404;
  const message = is404 ? "notFound" : "details";
  return (
    <main className="fallback-page">
      <div className="fallback-page__content">
        {isHttpError ? (
          <span className="fallback-page__code">{routerError.status}</span>
        ) : null}
        <PageHeading
          className="fallback-page__title"
          name={t(`${message}.title`)}
        />
        <p className="fallback-page__subtitle">{t(`${message}.subtitle`)}</p>
        <Button
          className="fallback-page__button"
          onClick={() => navigate("/")}
          variant="primary"
        >
          {t("goToHome")}
        </Button>
      </div>
    </main>
  );
}
