# Current State — fractalpus_demo_vid

> Updated: 2026-12-24T13:51:02Z
> Config: `.ops/fractalpus.json` | Mission: `.ops/MISSION.json`

## Active Objective
Programmatically create a polished 2-3 minute minimal-text, no-narration animated explainer video demonstrating how Fractalpus works and why coding-harness users should use it, built by Fractalpus itself.

## Model Tiers (Single Source of Truth: `.ops/fractalpus.json`)
| Tier | Model |
|------|-------|
| L0 | `gemini-4-neon-medium` |
| L1 | `gemini-helium-high` |
| L2 | `gemini-helium-medium` |
| Worker | `gemini-helium-medium` |

## Active Fronts
- *(None yet — run `/l0` or dispatch your first L1 lead.)*

## Last Verified Receipts
- Repository initialized with `fractalpus init`.

## Blockers & Open Questions
- *(None)*

## Next Step
1. Review and customize `.ops/fractalpus.json` (or run `fractalpus preset <name>`).
2. Add your build/test commands to `AGENTS.md`.
3. Run `fractalpus doctor` to verify git, `gh`, config, and hooks.
