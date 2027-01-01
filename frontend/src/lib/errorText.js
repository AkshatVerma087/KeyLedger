// Error messages that more than one page shows.

export const CANNOT_REACH_SERVER =
  "We can’t reach the server. Check your connection and try again.";

export const somethingWentWrong = (requestId) =>
  "Something went wrong. Try again." +
  (requestId ? ` If you report it, include this number: ${requestId}` : "");
