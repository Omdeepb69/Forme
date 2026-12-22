import { mount } from 'svelte';
import '../src/app.css';
import './site.css';
import App from './App.svelte';

const faces = ['100px "Forme Display"', '600 16px "Forme UI"', '400 16px "Forme Text"', 'italic 400 16px "Forme Text"'];
await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f))), new Promise((ok) => setTimeout(ok, 4000))]);
mount(App, { target: document.getElementById('app')! });
