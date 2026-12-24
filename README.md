# Fractalpus — Animated Explainer Video & Meta-Report

A 100% code-generated **2m 35s (`155.0s`) 1080p 60fps** animated explainer for **[Fractalpus](https://github.com/josh-p-dev/Fractalpus)** — built *by Fractalpus itself* using strict 4-tier `L0 -> L1 -> L2 -> L3 -> /swarm` parallelism, disjoint file ownership, GitHub Epics/Sub-Issues shared memory, and pure-Python programmatic synth audio.

**Live Links:**
- **Live Video Player & Interactive Parallel Timeline (GitHub Pages):** https://josh-p-dev.github.io/fractalpus_demo_vid/
- **Fractalpus Framework:** https://github.com/josh-p-dev/Fractalpus
- **YouTube:** _Link coming soon — upload `out/fractalpus-explainer.mp4` (`73.4 MB`) and replace this placeholder._

![Fractalpus Explainer — 6-Act Preview Strip](docs/preview-strip.png)

---

## Campaign 1 Telemetry Summary

Every figure below is sourced directly from `git log`, `gh pr list --state merged`, and the `40` `DONE.json` completion receipts persisted under `.ops/campaign1/`.

| Metric | Value |
| :--- | :--- |
| **Campaign Window (UTC)** | `2026-12-24T13:51:58Z` (`f252475`) → `2026-12-24T15:01:26Z` (PR `#27` merged) |
| **Wall-Clock Duration** | **~69.5 minutes** (from repo init to final merged PR) |
| **Merged PRs** | **6 PRs** (`#12`, `#20`, `#21`, `#22`, `#23`, `#27`) |
| **Total Lines Added / Deleted** | **+17,675 / -153** (net `+17,522`) |
| **Recorded Agent Receipts** | **40 `DONE.json` files** across `L1`, `L2`, `L3`, and sniper lanes under `.ops/campaign1/` |
| **Merge Conflicts Across Parallel Lanes** | **0** (Wave 2A, 2B, and 2C ran simultaneously in isolated worktrees) |
| **Final Master Render** | `out/fractalpus-explainer.mp4` — `1920x1080`, `60fps`, `155.0s`, **`73.4 MB`** |

### Merged PRs & Wave Overlaps

| Wave | Epic | PR | Merge Commit | Opened (UTC) | Merged (UTC) | `+Lines / -Lines` | Scope |
| :--- | :-: | :-: | :--- | :--- | :--- | :--- | :--- |
| **Wave 1A** | `#2` | `#12` | `e1a38ab` | `14:06:18Z` | `14:07:33Z` | `+5,636 / -0` | Remotion 4 core, obsidian theme tokens, storyboard contract & kinetic components |
| **Wave 1B** | `#3` | `#20` | `8c1241e` | `14:12:14Z` | `14:15:41Z` | `+2,030 / -0` | Programmatic 155s dark-synth soundtrack & frame-synced micro-SFX |
| **Wave 2C** | `#6` | `#21` | `3f0bfad` | `14:19:31Z` | `14:21:56Z` | `+3,257 / -0` | Act 5 Smart Gearing & Safety Rails and Act 6 Meta Payoff |
| **Wave 2B** | `#5` | `#22` | `3dfd4bb` | `14:20:32Z` | `14:22:09Z` | `+2,857 / -0` | Act 3 DisjointMemory and Act 4 ShiftHandoff scenes |
| **Wave 2A** | `#4` | `#23` | `9d31b49` | `14:24:23Z` | `14:26:50Z` | `+2,005 / -0` | Acts 1 & 2 — Single-Chat Bottleneck & 4-Tier Fan-Out |
| **Wave 3** | `#7` | `#27` | `9346f70` | `14:59:51Z` | `15:01:26Z` | `+1,890 / -153` | Master composition assembly, interactive browser player, README & 1080p60 render |

Notice the concurrency: **Wave 2A, Wave 2B, and Wave 2C all ran concurrently** while Wave 1B finalized audio synthesis, and PRs `#21` and `#22` merged **13 seconds apart** (`14:21:56Z` and `14:22:09Z`) with zero merge conflicts.

### Honest Note on Model Routing & Token Counts

- **Initial Preset:** `budget-fast` — `L0` on `gemini-4-neon-medium`, `L1` on `gemini-helium-high`, `L2`/`L3`/workers on `gemini-helium-medium`.
- **Mid-Run Override:** Switched to **`gemini-helium-low` across all levels** after the user requested token-saving mode.
- **Token Counts:** Raw API token counts are **not** persisted locally in this repository, so no token numbers are fabricated here.

---

## Beat-by-Beat Build Log

1. **Repo Initialization (`13:51Z`):** Baseline commit `b337c8d` and Fractalpus v2.15.0 cartridge `f252475` (`budget-fast` preset).
2. **User Prompt — `"sounds good to me"`:** Approved the 6-act storyboard and kicked off Mega-Epic `#1` (Waves 1A & 1B).
3. **Wave 1A Merged (`14:07:33Z`, PR `#12` / `e1a38ab`):** Shipped Remotion 4 scaffold, Obsidian tokens, storyboard contract (`src/types/storyboard.ts`), and 7 kinetic components. Captured an RSI warning about `interpolateColors()` rgba handling and passed it forward to Wave 2.
4. **Parallel Fan-Out (Waves 2A, 2B, 2C):** Launched all three scene lanes concurrently while Wave 1B finished the Python synth engine.
5. **Wave 1B Merged (`14:15:41Z`, PR `#20` / `8c1241e`):** Shipped pure-Python/optional-NumPy `155.0s` dark-synth soundtrack and frame-accurate cues (`audio/timeline_cues.json`).
6. **User Prompt — README + browser player request:** Requested a standalone interactive browser player and transparent README.
7. **Waves 2C, 2B, 2A Merged (`14:21:56Z`, `14:22:09Z`, `14:26:50Z`):** PRs `#21` (`3f0bfad`), `#22` (`3dfd4bb`), and `#23` (`9d31b49`) landed cleanly with zero conflicts.
8. **User Prompt — `"continue."`:** Resumed Wave 3 master assembly, browser player, and render verification.
9. **User Prompt — `"use helium low for all levels I'm running low on tokens!"`:** Immediately rotated model routing mandate to `gemini-helium-low` across all levels.
10. **Wave 3 Merged (`15:01:26Z`, PR `#27` / `9346f70`):** Master 6-act composition, `@remotion/player` web app, `docs/preview-strip.png`, and final **`73.4 MB` 1080p60 MP4** render (`out/fractalpus-explainer.mp4`).

---

## Fractalpus Features Used in the Wild

- **Strict 4-Tier Topology (`L0 -> L1 -> L2 -> L3 -> /swarm`):** Every level operated inside an isolated context window with dedicated `/swarm` boards, eliminating cross-talk and context rot.
- **Disjoint File Globs & Isolated Git Worktrees:** Enforced one writer per file across `.ops/worktrees/`, yielding **0 merge conflicts** across three simultaneous scene lanes.
- **Live `L0-OPS GUARD`:** Blocked direct `gh pr merge` at L0 and forced delegation to `L1-Chief-of-Staff` to keep orchestration razor-thin.
- **Supervisor `STALL_IDLE` Detection & Reactive `fractalpus bus watch`:** Avoided LLM polling loops and surfaced idle lanes automatically.
- **Jev System-1 Gating Readiness + `oss-shield` + Independent Read-Only Verifiers:** Automated readiness checks and read-only verification before merge.
- **Real-Time RSI Notes Across Waves:** Wave 1A's `interpolateColors()` rgba warning prevented repeated bugs in Waves 2A, 2B, and 2C.
- **Recursive `--archive` Pin Hygiene:** Completed and retired lanes recursively unpinned and archived descendant `L2`/`L3` conversations to keep the sidebar spotless.

### Normal Single-Chat Harness vs. Fractalpus

| Dimension | Normal Single-Chat Harness | Fractalpus (Observed in Campaign 1) |
| :--- | :--- | :--- |
| **Context Window** | Single growing thread; degrades over long builds | Isolated contexts across `L0 -> L1 -> L2 -> L3 -> /swarm` |
| **Parallelism** | Serial edits in one working tree | 3 concurrent scene lanes + audio lane finalizing simultaneously |
| **File Collisions** | Common when juggling multiple edits | **0 merge conflicts** via disjoint file globs + git worktrees |
| **Governance** | Relies on prompt discipline alone | Live `L0-OPS GUARD` blocked direct L0 `gh pr merge` |
| **Stall Handling** | Manual checking / blind polling | Supervisor `STALL_IDLE` + reactive `fractalpus bus watch` |
| **Cross-Wave Learning** | Lost when context compacts or resets | RSI warnings (e.g., `interpolateColors()` rgba) propagated to Wave 2 |
| **Workspace Hygiene** | Cluttered tabs / stale threads | Recursive `--archive` unpins & archives retired `L2`/`L3` chats |

---

## The 6-Act Storyboard

| Act | Timestamp | Frames (`60fps`) | Scene File | On-Screen Concept |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `0:00–0:25` | `0–1499` (`25.0s`) | `src/scenes/Act1_SingleChat.tsx` | `1 CHAT · SERIAL · CONTEXT ROT` |
| **2** | `0:25–0:55` | `1500–3299` (`30.0s`) | `src/scenes/Act2_Topology.tsx` | `4-TIER PARALLEL FAN-OUT` |
| **3** | `0:55–1:25` | `3300–5099` (`30.0s`) | `src/scenes/Act3_DisjointMemory.tsx` | `1 WRITER / FILE · 0 COLLISIONS` |
| **4** | `1:25–1:50` | `5100–6599` (`25.0s`) | `src/scenes/Act4_ShiftHandoff.tsx` | `LOSSLESS SHIFT HANDOFF` |
| **5** | `1:50–2:15` | `6600–8099` (`25.0s`) | `src/scenes/Act5_GearingRails.tsx` | `SMART GEARING · SAFETY RAILS` |
| **6** | `2:15–2:35` | `8100–9299` (`20.0s`) | `src/scenes/Act6_MetaPayoff.tsx` | `BUILT BY FRACTALPUS` |

---

## How to Run Locally

```bash
# Install dependencies
npm ci

# Live browser player (@remotion/player + Act 1–6 chapter jumps)
npm run web:dev

# Build static site into dist/ (deployed via .github/workflows/deploy-pages.yml)
npm run web:build

# Open Remotion Studio
npm run studio

# Regenerate the 155s dark-synth soundtrack
python audio/synth_soundtrack.py

# Render 1080p60 master MP4 (outputs out/fractalpus-explainer.mp4)
npm run render:master
```
