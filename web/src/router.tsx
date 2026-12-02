import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import type { Difficulty } from "./lib/sudoku/types";
import { routeTree } from "./routeTree.gen";

// Called once per request on the server and once in the browser, so each request gets its own QueryClient.
export function getRouter() {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: "intent",
    scrollRestoration: true,
  });
  // Provides the QueryClient to the app and sends queries loaded on the server to the browser.
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

// Navigation state the screens hand to each other (never in the URL):
// Home/Difficulty → /game ({ action, difficulty, practice }), /game → /complete (the result).
declare module "@tanstack/history" {
  interface HistoryState {
    action?: "new" | "continue" | "daily";
    difficulty?: Difficulty;
    practice?: boolean;
    elapsedMs?: number;
    mistakes?: number;
    hintsUsed?: number;
    isDaily?: boolean;
  }
}
