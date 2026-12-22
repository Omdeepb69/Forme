import './app.css';
import { mount } from 'svelte';
import { SplashScreen } from '@capacitor/splash-screen';
import App from './App.svelte';
import { setBars } from './lib/native';
import { load } from './lib/store.svelte';

async function start() {
  if (__LAB__) await (await import('./lab')).prepare();
  await Promise.all([
    load(),
    ...['80px "Forme Display"', '500 16px "Forme UI"', '20px "Forme Text"', 'italic 20px "Forme Text"'].map((f) => document.fonts.load(f)),
  ]);
  mount(App, { target: document.getElementById('app')! });
  requestAnimationFrame(() => requestAnimationFrame(() => void SplashScreen.hide({ fadeOutDuration: 260 }).catch(() => {})));
  for (const ms of [400, 1200]) setTimeout(() => void setBars(), ms);
}
void start();
