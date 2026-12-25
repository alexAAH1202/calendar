import { describe } from './weather';
import { useWeather } from './WeatherContext';

const deg = (n: number) => `${Math.round(n)}°`;

/** "🌤️ 18° now · Top 26° · Tonight 14° · Rain 60%": the whole day's weather, kept until midnight. */
export function WeatherStrip() {
  const { today: w, settings, waiting } = useWeather();
  if (!w) {
    // Say why there is no weather, so the space is not a mystery.
    return (
      <section className="weather-strip weather-strip--empty" aria-label="Weather">
        <span className="weather-icon" aria-hidden="true">🌤️</span>
        <span className="weather-text">
          {waiting ? `Weather for ${settings.place?.split(',')[0]}: waiting for the forecast…` : 'Weather: choose your suburb in Parent → Wall → Weather.'}
        </span>
      </section>
    );
  }
  const d = describe(w.code);
  const now = w.nowCode != null ? describe(w.nowCode) : d;
  return (
    <section className="weather-strip" aria-label="Today’s weather">
      <span className="weather-icon" aria-hidden="true">{now.icon}</span>
      <span className="weather-text">
        {w.nowTemp != null && <span className="weather-now">{deg(w.nowTemp)} now</span>}
        <span className="weather-part">{d.text ? `${d.text} · ` : ''}Top {deg(w.top)}</span>
        {w.tonight != null && <span className="weather-part">🌙 Tonight {deg(w.tonight)}</span>}
        <span className="weather-part">☔ Rain {Math.round(w.rain / 10) * 10}%</span>
      </span>
    </section>
  );
}
