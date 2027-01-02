/*
  Every call to our own backend (/api) goes through api(). Calls to /v1 use an
  API key instead of the login, so they must not come here.
*/

const LOADING_LIMIT_MS = 20_000;
// Longer: giving up on a change too early could hide a key that was created.
const CHANGE_LIMIT_MS = 60_000;
// The other tab's new cookies need a moment to arrive.
const OTHER_TAB_WAIT_MS = 300;

// Codes of our own, next to those of the backend in docs/api.md.
export const SERVER_UNREACHABLE = "SERVER_UNREACHABLE";
export const RESULT_UNKNOWN = "RESULT_UNKNOWN";
const UNEXPECTED_RESPONSE = "UNEXPECTED_RESPONSE";

const MESSAGES = {
  [SERVER_UNREACHABLE]: "We can’t reach the server.",
  [RESULT_UNKNOWN]:
    "We don’t know if this worked. Check before you try again.",
  [UNEXPECTED_RESPONSE]: "Something went wrong",
};

/*
  The one error type for a failed call.
  status:     0 when there was no answer
  errors:     [{ field, error }], for input the backend refused
  retryAfter: seconds, after too many attempts
  requestId:  for a report; missing when there was no answer
*/
export class ApiError extends Error {
  constructor({
    status = 0,
    code,
    message = MESSAGES[code],
    errors = [],
    retryAfter,
    requestId,
  }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.retryAfter = retryAfter;
    this.requestId = requestId;
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// fetch with a time limit. It also covers reading the answer.
export async function fetchText(path, options, limitMs, signal) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, limitMs);
  signal?.addEventListener("abort", stop);
  try {
    signal?.throwIfAborted();
    const response = await fetch(path, {
      ...options,
      signal: controller.signal,
    });
    return { response, text: await response.text() };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

// undefined when the text is not JSON.
export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/*
  One request, without any refresh.
  lostCode: the error code when there is no answer from our backend. A lost
  change may still have been made, so by default it has its own code.
*/
async function send(path, { method = "GET", body, signal, lostCode } = {}) {
  const isLoading = method === "GET";
  lostCode ??= isLoading ? SERVER_UNREACHABLE : RESULT_UNKNOWN;

  let response;
  let text;
  try {
    ({ response, text } = await fetchText(
      path,
      {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body && JSON.stringify(body),
        credentials: "same-origin",
        // The browser must not keep private data after a logout.
        cache: "no-store",
      },
      isLoading ? LOADING_LIMIT_MS : CHANGE_LIMIT_MS,
      signal,
    ));
  } catch (error) {
    // The page did not need it any more. That is not a failure to show.
    if (signal?.aborted) throw error;
    throw new ApiError({ code: lostCode });
  }

  if (response.status === 204) return null;

  const { status } = response;
  const data = parseJson(text);
  if (response.ok && data !== undefined) return data;

  const requestId = response.headers.get("X-Request-Id") ?? undefined;
  if (data?.error?.code) {
    throw new ApiError({ requestId, ...data.error, status });
  }

  // Not from our backend but from a proxy in front of it, which answers with
  // a 5xx when the backend is down.
  const isLost = response.ok || status >= 500;
  throw new ApiError({
    status,
    code: isLost ? lostCode : UNEXPECTED_RESPONSE,
    requestId,
  });
}

/* Session refresh */

let tellSessionEnded = () => {};
let refreshing = null; // the refresh that is running
let loggingOut = null; // the logout that is running
let refreshesDone = 0;
let lastRefreshEnded = false; // the last refresh said the session is over

// Called when the backend says the session is over.
export function onSessionEnded(listener) {
  tellSessionEnded = listener;
}

const isUnauthorized = (error) =>
  error instanceof ApiError && error.code === "UNAUTHORIZED";

/*
  A refresh token works only once. If requests that fail together each sent
  it, all but one would be refused, and after 10 seconds the backend would take
  it for theft and end the session. So they all wait for the same refresh.
*/
function refreshSession() {
  refreshing ??= send("/api/auth/refresh", {
    method: "POST",
    // Nothing is lost for the user if this gets no answer.
    lostCode: SERVER_UNREACHABLE,
  })
    .then(
      () => {
        lastRefreshEnded = false;
      },
      (error) => {
        lastRefreshEnded = isUnauthorized(error);
        if (lastRefreshEnded) tellSessionEnded();
        throw error;
      },
    )
    .finally(() => {
      refreshesDone += 1;
      refreshing = null;
    });
  return refreshing;
}

/*
  Calls the backend and returns the data, or null when there is none (204).
  Every failure is an ApiError.

  refresh: false for login and signup, where a 401 is not about the session.
*/
export async function api(
  path,
  { method, body, signal, refresh = true } = {},
) {
  if (!path.startsWith("/api/")) throw new Error(`Not an /api path: ${path}`);

  const request = { method, body, signal };
  const refreshesBefore = refreshesDone;

  try {
    return await send(path, request);
  } catch (error) {
    if (!refresh || !isUnauthorized(error)) throw error;

    // A refresh now would give the user a new session just as they leave.
    if (loggingOut) {
      const isLoggedOut = await loggingOut.then(
        () => true,
        () => false,
      );
      if (isLoggedOut) throw error;
    }

    if (refreshesDone === refreshesBefore) {
      try {
        await refreshSession();
      } catch (refreshError) {
        if (isUnauthorized(refreshError)) throw error;
        // Another tab has just refreshed, so its new cookies will do.
        if (refreshError.code !== "REFRESH_IN_PROGRESS") throw refreshError;
        await wait(OTHER_TAB_WAIT_MS);
      }
    } else if (lastRefreshEnded) {
      throw error;
    }
    // Otherwise a refresh finished while this request was on its way.
  }

  // Once more, with the new cookies. The backend refused the first request
  // before doing anything, so this is safe for a change too.
  try {
    return await send(path, request);
  } catch (error) {
    if (isUnauthorized(error)) tellSessionEnded();
    throw error;
  }
}

/*
  Logout ends the session that belongs to the current refresh token. During a
  refresh that token is about to be replaced, and the backend would find no
  session to end. So this waits for the refresh, and api() starts no new one
  until the logout is done.
*/
export function sendLogout() {
  const run = async () => {
    await refreshing?.catch(() => {});
    return send("/api/auth/logout", { method: "POST" });
  };
  loggingOut ??= run().finally(() => {
    loggingOut = null;
  });
  return loggingOut;
}
