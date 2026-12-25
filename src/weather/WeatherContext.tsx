import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../data/StoreContext';
import type { Step } from '../data/types';
import { dayKey } from '../date/dayKey';
import { useSettingsDoc } from '../now/useSettingsDoc';
import { DEFAULT_WEATHER, dayWeather, forecastUrl, weatherSteps, type DayWeather, type Forecast, type WeatherSettings } from './weather';

interface WeatherState {
  settings: WeatherSettings;
  change: (c: Partial<WeatherSettings>) => void;
  today?: DayWeather;
  /** A place is chosen but no forecast has arrived yet (or it could not be fetched). */
  waiting: boolean;
  /** For the children's morning lists today. */
  steps: Step[];
}

const WeatherContext = createContext<WeatherState>({ settings: DEFAULT_WEATHER, change: () => {}, steps: [], waiting: false });
export const useWeather = () => useContext(WeatherContext);

const CACHE = 'fwc-weather';
const EVERY = 30 * 60_000;

/** Fetches the forecast every 30 minutes (kept in this browser so it shows offline) for the place chosen in Parent → Wall. */
export function WeatherProvider({ children }: { children: ReactNode }) {
  const { value: settings, change } = useSettingsDoc<WeatherSettings>(useStore(), 'weather', DEFAULT_WEATHER);
  const where = settings.lat != null && settings.lon != null ? `${settings.lat},${settings.lon}` : '';
  const [forecast, setForecast] = useState<Forecast | undefined>(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as { where: string; forecast: Forecast } | null;
      return c?.forecast;
    } catch {
      return undefined;
    }
  });
  const [, tick] = useState(0);

  useEffect(() => {
    if (!where) return;
    let stop = false;
    const load = async () => {
      try {
        const [lat, lon] = where.split(',').map(Number);
        const res = await fetch(forecastUrl(lat, lon));
        if (!res.ok) return;
        const f = (await res.json()) as Forecast;
        if (stop) return;
        setForecast(f);
        localStorage.setItem(CACHE, JSON.stringify({ where, forecast: f }));
      } catch {
        // Offline: keep the last forecast.
      }
    };
    void load();
    const t = window.setInterval(() => { void load(); tick((n) => n + 1); }, EVERY);
    return () => { stop = true; window.clearInterval(t); };
  }, [where]);

  const today = where && forecast ? dayWeather(forecast, dayKey(new Date())) : undefined;
  return (
    <WeatherContext.Provider value={{ settings, change, today, waiting: !!where && !today, steps: weatherSteps(today, settings) }}>
      {children}
    </WeatherContext.Provider>
  );
}
