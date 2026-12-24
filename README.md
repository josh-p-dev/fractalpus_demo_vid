# Fractalpus — Animated Explainer Video

A 100% code-generated **2m 35s (`155.0s`) 1080p 60fps** animated explainer for **[Fractalpus](https://github.com/josh-p-dev/Fractalpus)** — built *by Fractalpus itself* using 4-tier `L0 -> L1 -> L2 -> L3 -> /swarm` parallelism, disjoint file ownership, GitHub Epics/Sub-Issues shared memory, and pure-Python programmatic synth audio.

![Fractalpus Explainer — 6-Act Preview Strip](docs/preview-strip.png)

> **Watch on YouTube:** _Link coming soon — upload `out/fractalpus-explainer.mp4` and replace this placeholder._

## The 6-Act Storyboard

Every act maps directly to `ACTS` in [`src/types/storyboard.ts`](src/types/storyboard.ts) and its frame-accurate audio cues in [`audio/timeline_cues.json`](audio/timeline_cues.json).

| Act | Timestamp | Frames (`start–end` · duration) | Scene File | On-Screen Concept |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `0:00–0:25` (`0.0–25.0s`) | `0–1499` (`1500` frames · `25.0s`) | `src/scenes/Act1_SingleChat.tsx` | `1 CHAT · SERIAL · CONTEXT ROT` |
| **2** | `0:25–0:55` (`25.0–55.0s`) | `1500–3299` (`1800` frames · `30.0s`) | `src/scenes/Act2_Topology.tsx` | `4-TIER PARALLEL FAN-OUT` |
| **3** | `0:55–1:25` (`55.0–85.0s`) | `3300–5099` (`1800` frames · `30.0s`) | `src/scenes/Act3_DisjointMemory.tsx` | `1 WRITER / FILE · 0 COLLISIONS` |
| **4** | `1:25–1:50` (`85.0–110.0s`) | `5100–6599` (`1500` frames · `25.0s`) | `src/scenes/Act4_ShiftHandoff.tsx` | `LOSSLESS SHIFT HANDOFF` |
| **5** | `1:50–2:15` (`110.0–135.0s`) | `6600–8099` (`1500` frames · `25.0s`) | `src/scenes/Act5_GearingRails.tsx` | `SMART GEARING · SAFETY RAILS` |
| **6** | `2:15–2:35` (`135.0–155.0s`) | `8100–9299` (`1200` frames · `20.0s`) | `src/scenes/Act6_MetaPayoff.tsx` | `BUILT BY FRACTALPUS` |

**Totals:** `TOTAL_FRAMES = 9300` · `VIDEO_FPS = 60` · `1920x1080` · `155.0s` (`2m 35s`) · frames `0–9299` (zero narration, zero external audio samples).

## Watch, Preview, Regenerate Audio & Render

### Prerequisites

- **Node.js** (for Remotion 4, TypeScript, and the Vite web player)
- **Python 3.10+** (optional `numpy` / `scipy`; pure-Python `stdlib` fallback built in)
- **FFmpeg / FFprobe 6+** (available on `PATH` for MP3 encoding and media verification)

### Install Dependencies

```bash
npm ci
# or: npm install
```

### Live Browser Player (`@remotion/player` + Act 1–6 Chapter Jumps)

The Wave 3 assembly adds a standalone browser player powered by `@remotion/player` with chapter jumps for Acts 1–6:

```bash
npm run web:dev      # Launch local Vite player
npm run web:build    # Build static site into dist/ (base: "./", publicDir: "public" for GitHub Pages or any static host)
npm run web:preview  # Preview the built static bundle locally
```

### Remotion Studio & Typecheck

```bash
npm run studio       # Open interactive Remotion Studio (src/index.ts)
npm run typecheck    # Run TypeScript check (tsc --noEmit)
```

### Regenerate Programmatic Synth Audio

The soundtrack (`public/audio/soundtrack.mp3`) is synthesized deterministically from [`audio/timeline_cues.json`](audio/timeline_cues.json):

```bash
python audio/synth_soundtrack.py
python -m unittest audio/test_synth.py -v
```

See [`audio/README.md`](audio/README.md) for synthesis flags (`--wav`, `--engine auto|numpy|stdlib`, `--keep-wav`, `--cues`, `--output`, `--no-mp3`) and the cue invariant tests.

### Render 1080p60 Master MP4

```bash
npm run render:master
```

Outputs `out/fractalpus-explainer.mp4` (`--codec=h264 --concurrency=4`). Note that `out/` and `dist/` are gitignored build artifacts.

## Architecture & Repo Layout

```text
fractalpus_demo_vid/
├── src/
│   ├── FractalpusExplainer.tsx   # Master 6-act composition assembly (Wave 3)
│   ├── Root.tsx                  # Remotion composition registry
│   ├── index.ts                  # Remotion entry point
│   ├── components/               # Reusable kinetic primitives (CodeCard, ContextMeter, GlowingNode, KineticBadge, ObsidianCanvas, SceneFade, TentacleEdge)
│   ├── scenes/                   # Act1_SingleChat.tsx .. Act6_MetaPayoff.tsx (+ stubs.tsx)
│   ├── theme/                    # Obsidian & bioluminescent design tokens (tokens.ts)
│   └── types/                    # Storyboard contract & timing constants (storyboard.ts)
├── web/                          # Standalone @remotion/player web app (Wave 3)
│   ├── App.tsx                   # Player UI with Act 1–6 chapter jumps
│   └── main.tsx                  # Vite/React entry point
├── audio/
│   ├── synth_soundtrack.py       # Pure-Python / optional-NumPy dark-synth & SFX generator
│   ├── timeline_cues.json        # Frame-accurate 6-act cue sheet (0–9299 @ 60fps)
│   ├── test_synth.py             # Cue & audio verification unit tests
│   └── README.md                 # Audio pipeline reference
├── public/
│   └── audio/
│       └── soundtrack.mp3        # Generated 155.0s master soundtrack
├── docs/
│   └── preview-strip.png         # 6-act visual preview strip (Wave 3)
├── index.html                    # Vite HTML entry (Wave 3)
├── vite.config.ts                # Static build config: base "./", publicDir "public" (Wave 3)
├── remotion.config.ts            # Remotion configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Scripts & dependencies
```

## How It Was Built (Meta-Orchestration)

This repository was planned and executed as a 3-wave Fractalpus campaign under **Mega-Epic `#1`**, split into disjoint Epics `#2`–`#7` so parallel lanes never collided on the same file:

| Wave | Epic | PR | Commit | Scope |
| :--- | :-: | :-: | :--- | :--- |
| **Wave 1A** | `#2` | `#12` | `e1a38ab` | Remotion 4 core, obsidian theme tokens, storyboard contract & kinetic components |
| **Wave 1B** | `#3` | `#20` | `8c1241e` | Programmatic 155s dark-synth soundtrack & frame-synced micro-SFX |
| **Wave 2C** | `#6` | `#21` | `3f0bfad` | Act 5 Smart Gearing & Safety Rails and Act 6 Meta Payoff |
| **Wave 2B** | `#5` | `#22` | `3dfd4bb` | Act 3 DisjointMemory and Act 4 ShiftHandoff scenes |
| **Wave 2A** | `#4` | `#23` | `9d31b49` | Acts 1 & 2 — Single-Chat Bottleneck & 4-Tier Fan-Out |
| **Wave 3** | `#7` | _in progress_ | — | Master Composition Assembly, Web Player, 1080p60 MP4 Render & Visual QA (this PR) |

Every lane followed Fractalpus core laws (see [`AGENTS.md`](AGENTS.md)): one writer per file, small real PRs with command receipts, and lossless handoffs via GitHub issues and `.ops/` state.

## Links

- **Fractalpus Framework:** https://github.com/josh-p-dev/Fractalpus
- **This Repository:** https://github.com/josh-p-dev/fractalpus_demo_vid
