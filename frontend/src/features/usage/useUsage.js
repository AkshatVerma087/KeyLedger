import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getUsage } from "./usageApi.js";

// The usage of all keys together.
// days:     7, 14 or 30
// keepData: for another range, give the old numbers until the new ones are
//           there
export const useUsage = (days, { keepData = false } = {}) =>
  useQuery({
    queryKey: ["usage", days],
    queryFn: (context) => getUsage(days, context),
    placeholderData: keepData ? keepPreviousData : undefined,
  });
