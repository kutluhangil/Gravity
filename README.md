<div align="center">

<img src="docs/media/hero.svg" alt="Cosmic Flow — collaborative curl-noise particle painting with gravity wells" width="100%">

<p>
  <a href="https://cosmic-flow-dun.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-make%20light-ff7ae0?style=for-the-badge&labelColor=040311"></a>
  <img alt="React Three Fiber" src="https://img.shields.io/badge/R3F-instanced%20particles-6ef0ff?style=for-the-badge&labelColor=040311">
  <img alt="WebSockets" src="https://img.shields.io/badge/WebSockets-20%20Hz-ffd36e?style=for-the-badge&labelColor=040311">
  <img alt="Web Audio" src="https://img.shields.io/badge/Web%20Audio-reactive%20drone-ff7ae0?style=for-the-badge&labelColor=040311">
</p>

<p><em>Paint with curl-noise particles in real time. Drop gravity wells, pull the flow,<br>
and watch everyone else move the same field with you.</em></p>

</div>

<img src="docs/media/divider.svg" width="100%" alt="">

## What it is

Cosmic Flow is a collaborative WebGL toy. Your cursor becomes a source of up to 15,000 particles driven by curl-noise turbulence, and everyone sharing the space sees every other cursor and every force field. No account and nothing to install: open the tab, move the mouse, make light.

A tiny WebSocket server relays cursors and force fields at 20 Hz. All rendering happens on the client.

> **Ephemeral by design.** Nothing is stored on the server. Force fields expire after about 10.5 s and players vanish on disconnect. Export a frame if you want to keep it.

<img src="docs/media/divider.svg" width="100%" alt="">

## Features

| | |
|---|---|
| **Curl-noise particles** | Up to 15,000 GPU-instanced particles in a 3D simplex curl field, with trails, life and decay, and several shapes. |
| **Force fields** | Attractors and repulsors that bend the flow for everyone, coloured by owner and auto-expiring. |
| **Cursor as source** | Your pointer emits particles; other players appear as coloured ghosts. |
| **Reactive audio** | A dual-oscillator Web Audio drone with a filter and an analyser that follows the energy on screen. |
| **Palettes and backdrops** | `default`, `fire`, `ocean`, `neon` palettes; `gradient`, `starfield`, `fluid` backgrounds. |
| **Ghost trails and gravity** | Persistent motion trails and a global gravity pull on the swarm. |
| **Quality presets** | `performance`, `balanced`, `cinematic`, with a 30 / 60 / unlimited FPS target and a live FPS HUD. |
| **Capture** | Screenshot the canvas and save or load scene state. |
| **Resilient** | Idle UI fades away; the socket re-dials one second after an unintended drop. |

<img src="docs/media/divider.svg" width="100%" alt="">

## How it fits together

```mermaid
flowchart LR
  P[Your pointer] --> S[zustand store]
  S --> R[R3F scene<br/>instanced particles · curl field]
  S <--> WS[WebSocket client]
  WS <--> SV[server.ts relay · 20 Hz]
  SV <--> O[Other players]
  R --> PP[postprocessing · bloom]
  R --> A[Web Audio drone]
```

On the Vercel demo only the static client runs, so the sandbox is single-player there. Run `server.ts` yourself for the shared field.

<img src="docs/media/divider.svg" width="100%" alt="">

## Türkçe özet

**Cosmic Flow**, imlecinin 15.000'e kadar parçacık saçtığı, gerçek zamanlı ve çok oyunculu bir WebGL oyuncağı. Parçacıklar curl-noise akışıyla hareket ediyor; çekici ve itici kütleçekim kuyuları bırakarak akışı herkes için bükebiliyorsun. Küçük bir WebSocket sunucusu imleçleri ve kuvvet alanlarını saniyede 20 kez paylaştırıyor. Hiçbir şey kaydedilmiyor; sanat o anda yaşıyor.

<img src="docs/media/divider.svg" width="100%" alt="">

## Development

```sh
npm install
npm run dev     # tsx server.ts: Vite client + WebSocket relay
npm run build
npm run lint    # tsc --noEmit
```

```
src/components/   canvas, particles, force fields, controls
src/store/        zustand scene and multiplayer state
src/utils/        curl noise and audio helpers
server.ts         Express + ws relay
```

<div align="center">
<br>
<a href="https://github.com/kutluhangil"><img src="docs/media/signature.svg" width="100%" alt="Built by kutluhangil"></a>
<sub>Move your mouse. Make light.</sub>
</div>
