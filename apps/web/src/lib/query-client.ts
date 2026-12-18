import { environmentManager, QueryClient } from "@tanstack/react-query";

const MAX_RETRIES = 3;

function shouldRetry(failureCount: number, error: Error) {
  if (environmentManager.isServer()) return false;
  const status = "status" in error ? Number(error.status) : 0;
  const isClientError = status >= 400 && status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } },
  });
}

let browserQueryClient: QueryClient | undefined;

// The server must never share a client between requests: it would leak one user's data to another.
export function getQueryClient() {
  if (environmentManager.isServer()) return makeQueryClient();
  return (browserQueryClient ??= makeQueryClient());
}
