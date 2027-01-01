import { useQuery } from "@tanstack/react-query";
import { listLogs } from "./logsApi.js";

// filters: { keyId, result, page }, all optional
export const useLogs = (filters) =>
  useQuery({
    queryKey: ["logs", filters],
    queryFn: (context) => listLogs(filters, context),
  });
