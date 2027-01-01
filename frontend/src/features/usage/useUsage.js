import { useQuery } from "@tanstack/react-query";
import { getUsage } from "./usageApi.js";

// The usage of all keys together. days: 7, 14 or 30
export const useUsage = (days) =>
  useQuery({
    queryKey: ["usage", days],
    queryFn: (context) => getUsage(days, context),
  });
