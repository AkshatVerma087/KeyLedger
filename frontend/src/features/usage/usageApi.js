import { api } from "../../lib/api.js";

// days: 7, 14 or 30. Gives the UsageDto of docs/api.md.
export const getUsage = (days, { signal }) =>
  api(`/api/usage?days=${days}`, { signal });
