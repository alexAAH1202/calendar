import type { Step } from '../data/types';

/** Parent → Wall → Weather (settings/weather). */
export interface WeatherSettings {
  /** Where the forecast is for, chosen by suburb search; unset: no weather. */
  place?: string;
  lat?: number | null;
  lon?: number | null;
  /** A "hot day" (hat, water bottle, sunscreen) when the top is at least this (°C). */
  hotFrom: number;
  /** A "rainy day" (raincoat) when the chance of rain between 7 am and 9 pm reaches this (%). */
  rainFrom: number;
  /** Add the weather steps to the children's morning lists. */
  steps: boolean;
}

export const DEFAULT_WEATHER: WeatherSettings = { hotFrom: 25, rainFrom: 50, steps: true };

/** The parts of Open-Meteo's forecast the wall uses. Times are local to the place ("2026-12-26T19:00"). */
export interface Forecast {
  current?: { temperature_2m: number; weather_code: number };
  hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: (number | null)[] };
  daily: { time: string[]; temperature_2m_max: number[]; weather_code: number[] };
}

export function forecastUrl(lat: number, lon: number): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability' +
    '&daily=temperature_2m_max,weather_code&timezone=auto&forecast_days=2';
}

export interface DayWeather {
  day: string;
  code: number;
  nowTemp?: number;
  nowCode?: number;
  top: number;
  /** Lowest from 7 pm tonight to 6 am tomorrow: short or long pyjamas. */
  tonight?: number;
  /** Highest chance of rain from 7 am to 9 pm (%). */
  rain: number;
}

const hourOf = (t: string) => Number(t.slice(11, 13));

/** The whole day's weather for `day` (yyyy-MM-dd): kept all day, including tonight. */
export function dayWeather(f: Forecast, day: string): DayWeather | undefined {
  const i = f.daily.time.indexOf(day);
  if (i < 0) return undefined;
  const next = f.daily.time[i + 1];
  let rain = 0;
  const night: number[] = [];
  f.hourly.time.forEach((t, k) => {
    const d = t.slice(0, 10);
    const h = hourOf(t);
    if (d === day && h >= 7 && h <= 21) rain = Math.max(rain, f.hourly.precipitation_probability[k] ?? 0);
    if ((d === day && h >= 19) || (d === next && h <= 6)) night.push(f.hourly.temperature_2m[k]);
  });
  return {
    day,
    code: f.daily.weather_code[i],
    nowTemp: f.current?.temperature_2m,
    nowCode: f.current?.weather_code,
    top: f.daily.temperature_2m_max[i],
    tonight: night.length ? Math.min(...night) : undefined,
    rain,
  };
}

/** WMO weather code → picture and word. */
export function describe(code: number): { icon: string; text: string } {
  if (code === 0) return { icon: '☀️', text: 'Sunny' };
  if (code <= 2) return { icon: '🌤️', text: 'Partly cloudy' };
  if (code === 3) return { icon: '☁️', text: 'Cloudy' };
  if (code === 45 || code === 48) return { icon: '🌫️', text: 'Foggy' };
  if (code >= 51 && code <= 57) return { icon: '🌦️', text: 'Drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { icon: '🌧️', text: 'Rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { icon: '🌨️', text: 'Snow' };
  if (code >= 95) return { icon: '⛈️', text: 'Storms' };
  return { icon: '🌤️', text: '' };
}

const step = (id: string, title: string, emoji: string): Step => ({ id: `wx_${id}`, title, image: `emoji:${emoji}`, stars: 0 });

/** Steps the weather adds to the children's morning lists: hat, water bottle and sunscreen when hot; raincoat when rain is likely. */
export function weatherSteps(w: DayWeather | undefined, s: WeatherSettings): Step[] {
  if (!w || !s.steps) return [];
  const out: Step[] = [];
  if (w.top >= s.hotFrom) out.push(step('hat', 'Hat', '🧢'), step('water', 'Water bottle', '💧'), step('sunscreen', 'Sunscreen', '🧴'));
  if (w.rain >= s.rainFrom) out.push(step('raincoat', 'Raincoat', '🧥'));
  return out;
}

export interface Place { name: string; lat: number; lon: number }

/** Suburb or town search (Open-Meteo geocoding, no key). */
export async function findPlaces(query: string, fetchImpl: typeof fetch = fetch): Promise<Place[]> {
  const res = await fetchImpl(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=en`);
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] };
  return (data.results ?? []).map((r) => ({ name: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}
