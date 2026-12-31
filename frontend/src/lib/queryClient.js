import { QueryClient } from "@tanstack/react-query";
import { ApiError, SERVER_UNREACHABLE } from "./api.js";

const MAX_RETRIES = 2;

// Only when a new try can help: no answer, or an error in the server.
export const shouldRetry = (retries, error) =>
  retries < MAX_RETRIES &&
  error instanceof ApiError &&
  (error.code === SERVER_UNREACHABLE || error.status >= 500);

export const queryClient = new QueryClient({
  defaultOptions: {
    // networkMode "always": without it, a request made offline waits and is
    // sent by itself later. We want an error now, above all for a change.
    queries: { retry: shouldRetry, networkMode: "always" },
    // A change is never sent twice by itself: it could make two keys.
    mutations: { retry: false, networkMode: "always" },
  },
});
