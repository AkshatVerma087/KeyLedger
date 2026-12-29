import { AppError } from "../errors/AppError.js";
import { logger } from "../logger/logger.js";

const TEN_MINUTES = 10 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map();

export async function getWeather(lat, lon) {
  const place = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const saved = cache.get(place);
  if (saved && Date.now() - saved.time < TEN_MINUTES) return saved.data;

  const data = await fetchWeather(lat, lon);

  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
  cache.set(place, { time: Date.now(), data });
  return data;
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m`;

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);

    const { current } = await response.json();
    return { lat, lon, temperature: current.temperature_2m, windSpeed: current.wind_speed_10m };
  } catch (err) {
    logger.warn({ err }, "Weather request failed");
    throw new AppError(502, "WEATHER_UNAVAILABLE", "Weather is not available right now");
  }
}
