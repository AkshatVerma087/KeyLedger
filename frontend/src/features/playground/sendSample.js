import { fetchText, parseJson } from "../../lib/api.js";

const LIMIT_MS = 20_000;

/*
  One request to /v1 with an API key. Not through api(): a 401 is about the key
  here, and must not refresh or end the login. The login cookies stay at home.

  The answer, also a 4xx or 5xx:
  { status, ms, body, code, limit, remaining, retryAfter }
  body:             the text to show
  limit, remaining: undefined when the key was refused before it was counted
  null when there was no answer from the backend.
*/
export async function sendSample(apiKey, { method, path, body }) {
  const startedAt = performance.now();
  try {
    const { response, text } = await fetchText(
      path,
      {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
        credentials: "omit",
        cache: "no-store",
      },
      LIMIT_MS,
    );
    const ms = Math.round(performance.now() - startedAt);
    const data = parseJson(text);
    // Our backend always answers with JSON. This came from a proxy in front.
    if (data === undefined) return null;

    return {
      status: response.status,
      ms,
      body: JSON.stringify(data, null, 2),
      code: data?.error?.code,
      limit: numberFrom(response, "X-RateLimit-Limit"),
      remaining: numberFrom(response, "X-RateLimit-Remaining"),
      retryAfter: data?.error?.retryAfter,
    };
  } catch {
    return null;
  }
}

function numberFrom(response, header) {
  const text = response.headers.get(header);
  return text === null ? undefined : Number(text);
}
