import { describe, expect, it } from 'vitest';
import { DEFAULT_WEATHER, dayWeather, weatherSteps, type Forecast } from './weather';

const hours = (day: string, next: string) => [
  ...Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, '0')}:00`),
  ...Array.from({ length: 24 }, (_, h) => `${next}T${String(h).padStart(2, '0')}:00`),
];
const forecast = (temps: (h: number) => number, rain: (h: number) => number): Forecast => ({
  current: { temperature_2m: 21.4, weather_code: 1 },
  hourly: { time: hours('2026-12-28', '2026-12-29'), temperature_2m: Array.from({ length: 48 }, (_, i) => temps(i)), precipitation_probability: Array.from({ length: 48 }, (_, i) => rain(i)) },
  daily: { time: ['2026-12-28', '2026-12-29'], temperature_2m_max: [31, 22], weather_code: [0, 3] },
});

describe('weather', () => {
  it('keeps the whole day, with tonight’s low from 7 pm to 6 am', () => {
    // Coldest at 5 am today (not tonight) and 4 am tomorrow (tonight).
    const f = forecast((i) => (i === 5 ? 9 : i === 28 ? 13 : 20), () => 10);
    const w = dayWeather(f, '2026-12-28')!;
    expect(w.top).toBe(31);
    expect(w.tonight).toBe(13);
    expect(w.nowTemp).toBe(21.4);
  });
  it('counts rain only between 7 am and 9 pm', () => {
    expect(dayWeather(forecast(() => 20, (i) => (i === 3 ? 90 : 20)), '2026-12-28')!.rain).toBe(20);
    expect(dayWeather(forecast(() => 20, (i) => (i === 15 ? 70 : 20)), '2026-12-28')!.rain).toBe(70);
  });
  it('adds hat, water bottle and sunscreen on hot days, raincoat when rain is likely', () => {
    const hot = dayWeather(forecast(() => 20, () => 10), '2026-12-28')!;
    expect(weatherSteps(hot, DEFAULT_WEATHER).map((s) => s.title)).toEqual(['Hat', 'Water bottle', 'Sunscreen']);
    const wet = dayWeather(forecast(() => 20, () => 60), '2026-12-29')!;
    expect(weatherSteps(wet, DEFAULT_WEATHER).map((s) => s.title)).toEqual(['Raincoat']);
    expect(weatherSteps(hot, { ...DEFAULT_WEATHER, steps: false })).toEqual([]);
    expect(weatherSteps(hot, { ...DEFAULT_WEATHER, hotFrom: 32 })).toEqual([]);
  });
});
