import { useState } from 'react';
import { useStore } from '../data/StoreContext';
import { useSettingsDoc } from '../now/useSettingsDoc';

/** Another family app (settings/otherApp), opened from its own tab on the wall. */
export interface OtherAppSettings { name: string; url: string }
const NONE: OtherAppSettings = { name: '', url: '' };

export const validAppUrl = (url: string) => /^https:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/.test(url.trim());

export function useOtherApp() {
  const s = useSettingsDoc<OtherAppSettings>(useStore(), 'otherApp', NONE);
  const on = validAppUrl(s.value.url);
  return { ...s, on, name: s.value.name.trim() || 'Life' };
}

/**
 * Opens the other app on its own (a Chrome tab over the wall app), where its Google sign-in works and is remembered.
 * Back, or closing that tab, returns to the calendar, which keeps running underneath.
 */
export function openOtherApp(url: string) {
  window.open(url, '_blank', 'noopener');
}

/** The other app inside the wall (only for apps without a sign-in; not used from the menu now), with a way to open it full screen if it will not show here. */
export function OtherAppView() {
  const app = useOtherApp();
  if (!app.on) return <p className="hint">Add the other app’s link in Parent → Wall.</p>;
  return (
    <section className="other-app" aria-label={app.name}>
      <iframe className="other-app-frame" src={app.value.url} title={app.name} allow="clipboard-write; fullscreen" />
      <p className="other-app-note">
        Blank? <a href={app.value.url} target="_blank" rel="noopener">Open {app.name} on its own</a>, then come back to the calendar.
      </p>
    </section>
  );
}

/** Parent → Wall: the other app's name and link. */
export function OtherAppSetup() {
  const app = useOtherApp();
  const [name, setName] = useState(app.value.name);
  const [url, setUrl] = useState(app.value.url);
  const ok = !url.trim() || validAppUrl(url);
  return (
    <section className="panel" aria-label="Other app">
      <h3>Another app on the wall</h3>
      <p className="panel-text">Adds a tab to the wall’s top menu that opens another family app (an https link) on its own, so its Google sign-in works. Back, or closing it, returns to the calendar.</p>
      <div className="editor-row editor-row--start">
        <label className="inline-field">Tab name<input id="other-app-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Life" /></label>
        <label className="inline-field" style={{ flex: '1 1 420px' }}>Link<input id="other-app-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></label>
        <button type="button" className="btn btn--primary" disabled={!ok} onClick={() => app.change({ name: name.trim(), url: url.trim() })}>Save</button>
        {app.on && <button type="button" className="pill" onClick={() => { setName(''); setUrl(''); app.change({ name: '', url: '' }); }}>Remove the tab</button>}
      </div>
      {!ok && <p className="notice notice--info">The link must start with https://</p>}
    </section>
  );
}
