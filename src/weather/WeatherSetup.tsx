import { useState, type FormEvent } from 'react';
import { Tabs } from '../components/Tabs';
import { findPlaces, type Place } from './weather';
import { useWeather } from './WeatherContext';

/** Parent → Wall: where the forecast is for, and when the weather adds steps to the children's morning lists. */
export function WeatherSetup() {
  const { settings, change } = useWeather();
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [message, setMessage] = useState<string>();

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setMessage(undefined);
    try {
      const found = await findPlaces(query);
      setPlaces(found);
      if (!found.length) setMessage('No place found. Try the suburb or town name only.');
    } catch {
      setMessage('Could not search just now. Check the internet connection.');
    }
  };

  return (
    <section className="panel" aria-label="Weather">
      <h3>Weather</h3>
      <p className="panel-text">
        Today shows the day’s weather until midnight, including how cold it gets tonight.
        {settings.place ? <> Forecast for <strong>{settings.place}</strong>.</> : ' Choose your suburb to turn it on.'}
      </p>
      <form className="editor-row editor-row--start" onSubmit={search}>
        <input id="weather-place" className="meals-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Suburb or town, e.g. Ringwood" />
        <button type="submit" className="btn">Search</button>
        {settings.place && <button type="button" className="pill" onClick={() => change({ place: '', lat: null, lon: null })}>Turn weather off</button>}
      </form>
      {places && places.length > 0 && (
        <div className="editor-row editor-row--start">
          {places.map((p) => (
            <button key={`${p.lat},${p.lon}`} type="button" className="btn"
              onClick={() => { change({ place: p.name, lat: p.lat, lon: p.lon }); setPlaces(null); setQuery(''); }}>{p.name}</button>
          ))}
        </div>
      )}
      {message && <p className="notice notice--info" role="status">{message}</p>}
      <p className="panel-text">On the children’s morning lists: <strong>Hat, Water bottle, Sunscreen</strong> on hot days, <strong>Raincoat</strong> when rain is likely.</p>
      <Tabs<string> label="Weather steps" value={settings.steps ? 'on' : 'off'} onChange={(v) => change({ steps: v === 'on' })}
        options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} />
      <div className="editor-row editor-row--start">
        <Tabs<string> label="Hot day from" value={String(settings.hotFrom)} onChange={(v) => change({ hotFrom: Number(v) })}
          options={[22, 24, 25, 26, 28, 30].map((t) => ({ value: String(t), label: `${t}°` }))} />
        <span className="panel-text">Hot day: top temperature at least {settings.hotFrom}°.</span>
      </div>
      <div className="editor-row editor-row--start">
        <Tabs<string> label="Raincoat from" value={String(settings.rainFrom)} onChange={(v) => change({ rainFrom: Number(v) })}
          options={[30, 40, 50, 60, 70].map((t) => ({ value: String(t), label: `${t}%` }))} />
        <span className="panel-text">Raincoat: chance of rain between 7 am and 9 pm at least {settings.rainFrom}%.</span>
      </div>
    </section>
  );
}
