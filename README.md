# Shush

A very simple baby-shushing Progressive Web App. One big button; tap to start, tap to stop. Plays indefinitely, keeps playing in the background, minimal dark UI tuned for 3 a.m. use.

## Run

```
bun install
bun run dev      # http://localhost:5173
bun run build    # production build into dist/
bun run preview  # serve the built dist/
```

## How it works

- **Audio engine.** Procedural noise (pink, white, brown, breath-rhythm "shhh", ocean) is rendered once at 30 s via `OfflineAudioContext`, encoded as a WAV blob, and played through an `<audio>` element. A second `<audio>` element is preloaded with the same source and starts ~0.3 s before the first ends, producing a seamless loop that keeps running when the PWA is backgrounded on iOS.
- **Background playback.** The `Media Session API` is wired up so iOS and Android keep the audio session alive when the screen locks, and lock-screen controls reflect the current state.
- **Persistence.** Selected sound and gain are stored in `localStorage` under `shush-app:v1`.
- **PWA.** Installable via Add to Home Screen. Service worker (via `vite-plugin-pwa`) precaches the app shell.

## Install on iOS / Android

Open the deployed site in Safari / Chrome, then **Share → Add to Home Screen**. Launch from the home-screen icon for the full-screen standalone experience with background audio.

### iOS silent-switch caveat

Web audio on iOS respects the physical mute switch. Keep the ringer on, or use the forthcoming native iOS build (via Capacitor + `@capgo/capacitor-audio-session`) to override this.

## Project layout

```
src/
  main.ts                  app entry; wires UI ↔ audio ↔ state
  styles.css               single stylesheet
  audio/
    player.ts              dual-<audio> handoff loop engine
    generator.ts           OfflineAudioContext → WAV Blob
    mediaSession.ts        lock-screen controls + background keepalive
    sources.ts             registry of available sounds
  state/
    settings.ts            localStorage-backed settings
  ui/
    button.ts              big play/stop button
    settings.ts            bottom-sheet sound picker
    hint.ts                first-run silent-switch hint
```

## iOS native (planned)

Scaffolding in place to later run `bun add @capacitor/core @capacitor/cli @capacitor/ios @capgo/capacitor-audio-session` and wrap the PWA. The `Player` class exposes a small surface (`start`, `stop`, `setSource`, `setGain`) so a native audio backend can be swapped in behind the same interface.
