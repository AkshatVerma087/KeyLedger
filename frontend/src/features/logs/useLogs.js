import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listLogs } from "./logsApi.js";

// filters:  { keyId, result, page }, all optional
// keepRows: for other filters, give the old rows until the new ones are there.
//           query.isPlaceholderData is true then.
export const useLogs = (filters, { keepRows = false } = {}) =>
  useQuery({
    queryKey: ["logs", filters],
    queryFn: (context) => listLogs(filters, context),
    placeholderData: keepRows ? keepPreviousData : undefined,
  });
