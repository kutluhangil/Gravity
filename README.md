<div align="center">

<a href="https://cosmic-flow-dun.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-cosmic--flow-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="live demo" /></a>
<img src="https://img.shields.io/badge/Cosmic_Flow-v0.1-8B5CF6?style=for-the-badge&logoColor=white" alt="version" />
<img src="https://img.shields.io/badge/WebGL-Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white" alt="webgl" />

<br />

<img src="https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="typescript" />
<img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="react" />
<img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="vite" />
<img src="https://img.shields.io/badge/Three.js-0.182-000000?style=for-the-badge&logo=three.js&logoColor=white" alt="three" />
<img src="https://img.shields.io/badge/R3F-Fiber_9-black?style=for-the-badge&logo=react&logoColor=61DAFB" alt="r3f" />
<img src="https://img.shields.io/badge/WebSocket-20Hz_Sync-FF6B00?style=for-the-badge" alt="ws" />
<img src="https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="tailwind" />
<img src="https://img.shields.io/badge/Zustand-State-443E38?style=for-the-badge" alt="zustand" />
<img src="https://img.shields.io/badge/WebAudio-Reactive_Drone-EC4899?style=for-the-badge" alt="audio" />

<br /><br />

```text
 ██████╗ ██████╗ ███████╗███╗   ███╗██╗ ██████╗    ███████╗██╗      ██████╗ ██╗    ██╗
██╔════╝██╔═══██╗██╔════╝████╗ ████║██║██╔════╝    ██╔════╝██║     ██╔═══██╗██║    ██║
██║     ██║   ██║███████╗██╔████╔██║██║██║         █████╗  ██║     ██║   ██║██║ █╗ ██║
██║     ██║   ██║╚════██║██║╚██╔╝██║██║██║         ██╔══╝  ██║     ██║   ██║██║███╗██║
╚██████╗╚██████╔╝███████║██║ ╚═╝ ██║██║╚██████╗    ██║     ███████╗╚██████╔╝╚███╔███╔╝
 ╚═════╝ ╚═════╝ ╚══════╝╚═╝     ╚═╝╚═╝ ╚═════╝    ╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝ 
```

### **One canvas. Every cursor. Living particle art.**
### Paint with curl-noise particles in real time — drop gravity wells, pull the flow, and watch everyone else move the same field with you.

<br />

### 🌐 Live: **[cosmic-flow-dun.vercel.app](https://cosmic-flow-dun.vercel.app)**

</div>

---

## 🚀 Live Demo

**▶ https://cosmic-flow-dun.vercel.app** — deployed on Vercel.

> **Note on multiplayer.** Vercel serves the static WebGL client. The **real-time WebSocket server** (`server.ts`) needs a persistent process, which Vercel serverless does not host — so on the live demo the particle sandbox, curl-noise flow, palettes, and audio all work, but **live multiplayer sync (other cursors + shared force fields) is inactive**. For full multiplayer, run locally (`npm run dev`) or host the server on a persistent platform (Render / Railway / Fly.io) and point the client at it.

---

## ✦ What is Cosmic Flow?

**Cosmic Flow** is a **real-time collaborative WebGL toy** where your cursor becomes a source of up to 15,000 flowing particles driven by **curl-noise turbulence**. Everyone sharing the space sees every other cursor and every **force field** live — drop an **attractor** to pull the swarm in, a **repulsor** to blow it apart, and the whole field reshapes for everyone at once.

No account, no build step for players — open the tab, move your mouse, make light. A tiny **WebSocket server** relays cursors and force fields at **20 Hz**; rendering is pure client-side **Three.js / React Three Fiber** with bloom post-processing and a **Web Audio** drone that reacts to the motion on screen.

Built as a **React 19 + Vite 6 + TypeScript** app, rendered with **@react-three/fiber** + **postprocessing**, state in **Zustand**, styled with **Tailwind CSS v4** and **Motion**.

> **Ephemeral by design.** Nothing is stored server-side. Force fields self-expire after ~10.5s and players vanish on disconnect. The art lives in the moment — export a frame if you want to keep it.

---

## ⚡ Features

| Feature | Description |
|---------|-------------|
| 🌐 **Live Multiplayer** | Every connected cursor and force field syncs over WebSocket at 20 Hz; join/leave broadcast instantly |
| 🎨 **Curl-Noise Particles** | Up to 15,000 GPU-instanced particles flow through a 3D simplex curl field with trails, life/decay, multi-shape |
| 🧲 **Force Fields** | Drop **attractors** and **repulsors** that bend the flow for everyone — owner-colored, auto-expiring |
| 🖱️ **Cursor-as-Source** | Your pointer emits particles and drives the local field; other players render as colored ghosts |
| 🔊 **Reactive Audio** | Web Audio drone (dual-oscillator + biquad filter) with an analyser that responds to on-screen energy |
| 🌈 **Palettes** | `default` · `fire` · `ocean` · `neon` re-color the whole particle system live |
| 🖼️ **Backgrounds** | `gradient` · `starfield` · `fluid` scene backdrops |
| ✨ **Ghost Trails & Gravity** | Toggle persistent motion trails and a global gravity pull on the swarm |
| 🎚️ **Particle Speed** | Live slider scales flow velocity |
| 🚀 **Quality Presets** | `performance` · `balanced` · `cinematic` + FPS target `30 / 60 / unlimited` |
| 📸 **Capture & Save** | Screenshot the canvas; save / load scene state |
| 📊 **Live FPS HUD** | On-screen frame counter, green/red threshold at 30 FPS |
| 🖥️ **Fullscreen + Idle UI** | Fullscreen toggle; controls fade out when idle for a clean stage |
| 🔁 **Auto-Reconnect** | Client re-dials the socket 1s after an unintended drop |

---

## 🛠️ Tech Stack

```
Framework       →  React 19 · Vite 6 · TypeScript 5
3D / Render     →  Three.js 0.182 · @react-three/fiber 9 · @react-three/drei · @react-three/postprocessing (bloom)
Simulation      →  simplex-noise (3D curl noise) · InstancedMesh particles (15k) + line trails
Realtime        →  ws (WebSocketServer) · Express · custom 20Hz broadcast loop
State           →  Zustand
Audio           →  Web Audio API (oscillators · biquad filter · analyser)
Styling         →  Tailwind CSS v4 (@tailwindcss/vite) · Motion · lucide-react
Server          →  Express + Vite middleware (dev) / static dist (prod) · tsx runtime
AI (optional)   →  @google/genai (GEMINI_API_KEY)
```

> **Server is a thin relay.** It holds players and force fields in memory only, assigns a color per connection, and rebroadcasts. No database write path for scene data — `better-sqlite3` is available for future persistence.

---

## 🎮 How to Play

| Action | Result |
|--------|--------|
| **Move cursor** | Emit particles, drive the local curl field |
| **Drop attractor** | Pull the swarm toward a point (shared with everyone) |
| **Drop repulsor** | Push the swarm away (shared with everyone) |
| **Open controls** | Switch palette, background, quality, speed, gravity, trails, audio |
| **Watch the ghosts** | Colored cursors = other live players in the same room |

Force fields you drop are tagged with your color and clean themselves up after a few seconds. Leave the tab and your particles + fields disappear for everyone.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `>= 18`

### Install & run

```bash
# Install
npm install

# (optional) enable Gemini features
cp .env.example .env.local   # set GEMINI_API_KEY

# Dev — Express + Vite + WebSocket on one port
npm run dev                  # http://localhost:3000

# Quality gates
npm run lint                 # tsc --noEmit
npm run build                # production web build → /dist
npm run preview              # preview built client
```

`npm run dev` runs `server.ts` via `tsx`: Express serves the app through Vite middleware and hosts the WebSocket server on the **same port (3000)** — open the URL in two tabs to see multiplayer sync locally.

The app runs out of the box with **no required env vars**. `GEMINI_API_KEY` is only needed for optional Gemini-powered features.

---

## 🏗️ Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                     CLIENT (browser · WebGL)                    │
│                                                                 │
│   ┌────────────┐   ┌──────────────┐   ┌──────────────────────┐  │
│   │  Zustand   │   │  React 19    │   │  Motion + Tailwind v4 │  │
│   │  gameStore │   │  App / HUD   │   │  (glass controls)     │  │
│   └─────┬──────┘   └──────┬───────┘   └──────────────────────┘  │
│         │                 │                                     │
│   ┌─────▼─────────────────▼──────────────────────────────────┐ │
│   │  CosmicCanvas — @react-three/fiber                        │ │
│   │  Particles (curl noise · 15k instanced · trails)          │ │
│   │  ForceFields · OtherPlayers · Bloom postprocessing        │ │
│   └─────────────────────────┬─────────────────────────────────┘ │
│   ┌─────────────────────────▼──────────┐                        │
│   │  AudioManager (Web Audio · analyser)│                       │
│   └────────────────────────────────────┘                       │
└──────────────────────────────┬────────────────────────────────┘
                     WebSocket  │  ▲ cursor / ▼ sync (20Hz)
                                │  ▲ add_force / ▼ force_added
┌──────────────────────────────▼────────────────────────────────┐
│                  SERVER (Express + ws · in-memory)              │
│   players Map · forceFields Map · clients Map                   │
│   assign color · broadcast join/leave · expire fields (~10.5s)  │
│   20Hz broadcast loop · GET /api/health                         │
└────────────────────────────────────────────────────────────────┘
```

The client owns all rendering and physics; the server only relays cursor positions and force-field events between peers. State flows through Zustand, into React Three Fiber each frame, and out to the socket on pointer move.

---

## 📡 Wire Protocol

| Direction | Message | Payload |
|-----------|---------|---------|
| S → C | `init` | your `id`, `color`, current `players`, `forceFields` |
| S → C | `player_joined` / `player_left` | player entering / leaving |
| S → C | `sync` | active player positions (20Hz), force fields on change |
| S → C | `force_added` | a new attractor / repulsor from any peer |
| C → S | `cursor` | your pointer `{ x, y, z }` |
| C → S | `add_force` | `position`, `forceType` (`attractor` / `repulsor`), `color` |

---

## 📄 License

Source files carry `SPDX-License-Identifier: Apache-2.0`. Add a top-level `LICENSE` file to make the terms explicit before distribution.

---

<div align="center">

Built with React 19 · Three.js · React Three Fiber · WebSockets · Web Audio.

*Move your cursor. Make light. Share the field.*

</div>
