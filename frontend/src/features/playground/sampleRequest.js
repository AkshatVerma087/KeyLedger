// The three requests of the Playground: what they ask for, the checks before
// sending (the rules of WeatherQuery and ReportBody in docs/api.md) and the
// words around the reply.

export const WEATHER = "weather";
export const SAVE = "save";
export const LIST = "list";

export const REQUESTS = {
  [WEATHER]: { label: "Get weather", method: "GET", path: "/v1/read/weather" },
  [SAVE]: { label: "Save report", method: "POST", path: "/v1/write/reports" },
  [LIST]: { label: "List reports", method: "GET", path: "/v1/read/reports" },
};

export const FIRST_VALUES = {
  lat: "28.61",
  lon: "77.21",
  location: "Delhi",
  temperature: "18.4",
  note: "Clear sky",
};

const isNumber = (text, limit = Number.MAX_VALUE) =>
  text.trim() !== "" && Math.abs(Number(text)) <= limit;

// A header can't hold other characters: the browser would refuse the request.
const isHeaderText = (text) => /^[\x21-\x7e]+$/.test(text);

// The first thing that is wrong, as { field, text }, or null.
export function findMistake(kind, apiKey, values) {
  const key = apiKey.trim();
  if (!key) return { field: "apiKey", text: "Paste an API key first." };
  if (!isHeaderText(key)) {
    return {
      field: "apiKey",
      text: "This is not an API key. Copy the whole key and paste it again.",
    };
  }
  if (kind === WEATHER && !isNumber(values.lat, 90)) {
    return {
      field: "lat",
      text: "Latitude must be a number from -90 to 90.",
    };
  }
  if (kind === WEATHER && !isNumber(values.lon, 180)) {
    return {
      field: "lon",
      text: "Longitude must be a number from -180 to 180.",
    };
  }
  if (kind === SAVE && !values.location.trim()) {
    return { field: "location", text: "Enter a place." };
  }
  if (kind === SAVE && !isNumber(values.temperature)) {
    return { field: "temperature", text: "Temperature must be a number." };
  }
  return null;
}

// What to send, as { method, path, body }. Check the input first.
export function buildRequest(kind, values) {
  const { method, path } = REQUESTS[kind];
  if (kind === WEATHER) {
    const query = new URLSearchParams({
      lat: Number(values.lat),
      lon: Number(values.lon),
    });
    return { method, path: `${path}?${query}` };
  }
  if (kind === SAVE) {
    const note = values.note.trim();
    return {
      method,
      path,
      body: {
        location: values.location.trim(),
        temperature: Number(values.temperature),
        ...(note && { note }),
      },
    };
  }
  return { method, path };
}

// One more line for replies that are easy to get wrong. The 429 has its own
// line, with a countdown.
export function explainReply({ status, code }) {
  if (code === "WEATHER_UNAVAILABLE") {
    return "Your key is fine. The weather service didn’t answer, so try again in a moment.";
  }
  if (status === 401) {
    return "This key doesn’t work. It may be mistyped, revoked or expired.";
  }
  if (status === 403) return "This key isn’t allowed to do this.";
  return null;
}
