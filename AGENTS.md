# fractalpus_demo_vid — Project Cartridge (`AGENTS.md`)

<!-- FRACTALPUS:MANAGED:START -->
> **Layer 1 Org OS:** Powered by **Fractalpus** (`fractalpus.config.json` + `.ops/fractalpus.json`).
> **Live State:** Read `.ops/CURRENT.md` and `.ops/MISSION.json` at session start before editing or dispatching work.

### Model Tiers & Org Routing
Model tiers and banned models are configured in **one place**: `.ops/fractalpus.json` (overriding the plugin default `fractalpus.config.json`).
Update tiers in one command:
```bash
fractalpus models set --l0 <model> --l1 <model> --l2 <model> --worker <model>
```
- **L0 (`gemini-4-neon-medium`):** Portfolio strategy, ground-truth checks, and cross-shift coordination.
- **L1 (`gemini-helium-high`):** Domain lead owning a coherent workstream and dispatching L2/worker lanes.
- **L2 (`gemini-helium-medium`):** Feature coordinator / reviewer driving scoped branches to merged PRs.
- **Workers (`gemini-helium-medium`):** Disjoint file authors, investigators, and verifiers.
- **Banned (universal):** `flash_lite, flash-lite, claude, anthropic, opus, sonnet, haiku, hydrogen`
- **Topology Caps:** `max_parallel_l1=unlimited`, `max_parallel_l2_per_l1=unlimited`, `max_workers_per_l2=unlimited`

### Core Engineering Laws
- **Honesty Ladder:** Never conflate *Intended*, *Implemented*, *Tested*, *Merged*, and *Verified Live*. Attach command receipts to every claim.
- **Small Real PRs:** Land changes on feature branches -> open PR -> independent review -> merge -> fast-forward `main`. Never force-push or bypass hooks.
- **Disjoint Ownership:** One writer per file. Parallel workers share a workspace only on strictly disjoint file sets.
- **Zero Secrets:** Never commit API keys, tokens, private credentials, or machine-local usernames/paths.
<!-- FRACTALPUS:MANAGED:END -->

## 3. Project-Specific Rules
- **Detected Stack:** Generic
- Attach exact verification command receipts to every PR and keep edits scoped to one writer per file.
