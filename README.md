<p align="center"><img src="docs/images/icon.png" width="96" alt=""></p>
<h1 align="center">Forme</h1>
<p align="center">A daily journal for Android that holds you to what you said you'd do.<br>Set your lines in the morning, ink them through the day, print the page at night.</p>
<p align="center"><a href="https://github.com/Omdeepb69/Forme/releases/latest"><b>Download the latest release</b></a></p>

![Four screens: goals as raised type in the morning, one being inked by finger, the shape of the day, and the printed page](docs/images/hero.webp)

A *forme* is the page of type a printer locks up before printing. In this app every day is one printed sheet, and by bedtime you have made a page.

## How a day works

### Morning: set up to three lines

![Typing a line, planning when to do it, and signing the page](docs/images/morning.webp)

Write what you mean to do. Tap a line to say when you'll do it, what might get in the way and the smaller version that still counts on a bad day. Then hold to sign with your own signature.

### Day: the shadows get longer

![Raised lines in the morning and evening, a line inked flat, and the five-minute start](docs/images/day.webp)

Unfinished lines stand on the page as raised type, and their shadows lengthen as the real day passes. When you've done one, drag your finger across it to ink it and press it flat. If you can't get going, **Begin, for five minutes** starts a short timer.

### Night: write, shape, print

![Answering for unfinished lines, writing, shaping the mood, and pulling the page down](docs/images/night.webp)

Answer for whatever is still standing, then write about what happened, what you achieved, what went wrong and what you learned. Drag to give the day a shape, from calm to charged and light to heavy. Add a headline, leave a first line for tomorrow, and pull the page down to print it.

### Afterwards: pages, weeks and ambitions

![A calendar of day-shapes, a past page and the weekly reflection](docs/images/pages.webp)

Each printed day leaves its shape in the calendar, where you can reread or search it. The weekly page shows your own words back to you: what you learned, when you get things done, and the reasons you gave for what you didn't.

<img src="docs/images/ambitions.webp" width="50%" alt="Long-term ambitions whose titles darken with progress">

Long-term ambitions start out nearly invisible and darken with every line you keep for them. You can seal a letter inside one to open when you finish.

Every month also has its own paper and ink. There are reminders, a home-screen widget, photos in the journal, and printed pages you can send to someone you answer to.

## Why it's built this way

| In the app | The research |
|---|---|
| Lines with a time and an "if it gets hard" plan | [If-then plans make follow-through more likely](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions) |
| Inking, signing and telling someone | [Tracking progress works better when it is recorded or public](https://eprints.whiterose.ac.uk/id/eprint/87431/) |
| Blank leaves in place of streaks | [Broken streaks put people off](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions), and [one missed day doesn't undo a habit](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit) |
| No guilt messages | [Self-compassion increases the motivation to improve](https://pubmed.ncbi.nlm.nih.gov/22645164/) |
| New paper every month | [Fresh starts prompt people to pursue goals](https://pmc.ncbi.nlm.nih.gov/articles/PMC4839284) |
| Tomorrow's first line, written tonight | [A bedtime to-do list helped people fall asleep faster](https://www2.baylor.edu/baylorproud/2018/02/trouble-falling-asleep-baylor-profs-research-identifies-a-simple-trick-that-can-help/) |

Move a line three times and the app asks you to decide what to do with it.

## Install

1. On your phone, download `Forme.apk` from the [latest release](https://github.com/Omdeepb69/Forme/releases/latest).
2. Open it and allow installs from your browser when Android asks.

It needs Android 7 or later. To update, install a newer release over the old one; your journal stays.

## Your journal is private

There is no account and no server. Everything is stored on the phone, so **uninstalling the app deletes the journal**. Use **Settings → Save a copy** now and then, and **Bring one back** to restore it.

## The website

[`site/`](site) is a one-page taste of the app: shape your day, give it a headline and keep the printed page. It reuses the app's own drawing code, stores nothing, and never uploads what you type.

```bash
npm run site          # run it in a browser
npm run site:build    # build it into dist-site/
```

[`site.yml`](.github/workflows/site.yml) publishes it to GitHub Pages when it changes. This needs **Settings → Pages → Source** set to **GitHub Actions** once. To show a waiting-list button for iPhone, put a form address in `site/config.ts`.

## Development

Built with Svelte 5, TypeScript, Vite and Capacitor, with a WebGL2 shader for the raised type and a small native widget in Java. You need Node 24, JDK 21 and the Android SDK (platform 36, build tools 36.0.0).

```bash
npm install
npm run dev      # run it in a browser
npm run check    # types
npm test         # unit tests
./build-apk.sh   # signed Forme.apk, needs signing/ (see below)
```

The browser scenarios drive the app in Chrome at `/usr/bin/google-chrome` and save screenshots:

```bash
FORME_LAB=1 npx vite build --outDir /tmp/forme-lab
mkdir -p /tmp/forme-shots
LAB_DIR=/tmp/forme-lab node tests/shots.mjs /tmp/forme-shots            # all of them
LAB_DIR=/tmp/forme-lab node tests/shots.mjs /tmp/forme-shots evening    # one
```

| Folder | What's there |
|---|---|
| `src/screens`, `src/ui` | Screens and the pieces they share |
| `src/lib` | Storage, dates, typesetting, shader, printing, reminders |
| `android` | The Android project and home-screen widget |
| `tests` | Unit tests and browser scenarios |

## Releases

Every push to `main` that changes more than docs is checked, built, signed and published as a [release](https://github.com/Omdeepb69/Forme/releases) by [`release.yml`](.github/workflows/release.yml). The last number of the version goes up by itself. From the command line, commit your changes and run:

```bash
./release.sh          # check, push and release the next number
./release.sh 1.1.0    # start a new series
```

The workflow needs two repository secrets, under **Settings → Secrets and variables → Actions**. Without them it still builds, but doesn't release.

| Secret | Value |
|---|---|
| `SIGNING_KEYSTORE` | Output of `base64 -w0 signing/forme-release.jks` |
| `SIGNING_PROPERTIES` | Contents of `signing/keystore.properties` |

`signing/` is never committed. Keep a backup: Android rejects an update signed with a different key.

## Fonts

Roboto Serif and Newsreader, both under the SIL Open Font License. The licences are in [`src/fonts`](src/fonts).
