/**
 * 404 fallback styled for Sudoku Garden.
 */
import { useEffect } from "react";
import { useNavigate, useLocation } from "@tanstack/react-router";

import { useSettings } from "@/hooks/useSettings";
import { ActionButton } from "@/components/ActionButton";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useSettings();

  useEffect(() => {
    console.error("404: unknown route", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 text-center">
      <div className="text-5xl">🍃</div>
      <h1 className="mt-4 text-3xl font-bold text-foreground">404</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("appName")}</p>
      <div className="mt-6">
        <ActionButton variant="primary" onClick={() => navigate({ to: "/" })}>
          {t("backHome")}
        </ActionButton>
      </div>
    </div>
  );
};

export default NotFound;
