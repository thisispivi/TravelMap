import "./FallbackPage.scss";

import { Button } from "@travelmap/ui/components/Button/Button";
import { PageHeading } from "@travelmap/ui/components/PageHeading/PageHeading";
import { ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";

import { claimChunkRetry } from "./FallbackPage.retry";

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

  /* The reader gets a plain message; the details are for whoever opens the console. */
  useEffect(() => {
    if (isHttpError) return;
    console.error(rawError);
    if (claimChunkRetry(rawError)) window.location.reload();
  }, [isHttpError, rawError]);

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
