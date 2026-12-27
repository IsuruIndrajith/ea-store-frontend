import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ErrorComponent } from "./routes/__root";
import { ApiError } from "./lib/api";

export const shouldRetry = (count: number, error: unknown, ssr = typeof window === "undefined") =>
  !ssr && !(error instanceof ApiError && error.status < 500) && count < 3;

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Don't retry client errors — a 4xx won't change on retry.
        // SSR never retries: backoff (1+2+4 s) would hold the response when the API is down.
        retry: (count, error) => shouldRetry(count, error),
      },
    },
  });

  const router = createRouter({
    defaultErrorComponent: ErrorComponent,
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
