# Fractalpus Demo Video — Programmatic Audio Pipeline

## Purpose

This directory contains the **100% programmatic dark-synth soundtrack and frame-synced micro-SFX** generator for the **2m 35s (155.0s, 9,300 frames @ 60fps)** Fractalpus Demo Video.

- **Zero voice narration**
- **Zero external audio samples**
- **Frame-accurate cues** driven directly from `audio/timeline_cues.json`

## 6-Act 60fps Cue Table

All timestamps, frame numbers, roots, and cue labels match `audio/timeline_cues.json` (`fps = 60`, total duration `155.0s`, frames `0–9299`).

| Act ID | # | Title | Time Range | Frame Range | Mood / Profile | Root | Cues (`time_sec` / `frame` — label) |
| :--- | :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| `act1` | 1 | *The Single-Chat Bottleneck* | `0.0–25.0s` | `0–1499` | `tense_minimal_sub_clock` | `55.0 Hz` | `0.0s` (`0`) `sub_pulse_start`; `15.0s` (`900`) `glitch_window_start`; `23.0s` (`1380`) `glitch_window_end` |
| `act2` | 2 | *Fractalpus Awakens (4-Tier Fan-Out)* | `25.0–55.0s` | `1500–3299` | `luminous_bioluminescent_fanout` | `110.0 Hz` | `25.0s` (`1500`) `rising_swell`; `27.0s` (`1620`) `node_ping` L0 (`329.63 Hz`); `31.0s` (`1860`) `node_ping` L1 (`440.0 Hz`); `35.0s` (`2100`) `node_ping` L2 (`493.88 Hz`); `40.0s` (`2400`) `node_ping` L3 (`659.25 Hz`); `46.0s` (`2760`) `node_ping` worker (`880.0 Hz`) |
| `act3` | 3 | *Disjoint Ownership & GitHub Memory* | `55.0–85.0s` | `3300–5099` | `buoyant_parallel_arpeggio` | `146.83 Hz` | `64.0s` (`3840`) `pr_merge_chime` (step 1); `71.0s` (`4260`) `pr_merge_chime` (step 2); `77.0s` (`4620`) `pr_merge_chime` (step 3); `82.0s` (`4920`) `pr_merge_chime` (step 4) |
| `act4` | 4 | *Lossless Shift Handoff* | `85.0–110.0s` | `5100–6599` | `tension_dip_shimmer_renew` | `123.47 Hz` | `87.0s` (`5220`) `tension_dip_start`; `92.0s` (`5520`) `tension_dip_end`; `94.0s` (`5640`) `shimmer_sweep_start`; `98.0s` (`5880`) `shimmer_sweep_end` |
| `act5` | 5 | *Smart Gearing & Safety Rails* | `110.0–135.0s` | `6600–8099` | `tight_rhythmic_precision` | `110.0 Hz` | `114.0s` (`6840`) `click_shift` (step 1); `118.0s` (`7080`) `click_shift` (step 2); `122.0s` (`7320`) `click_shift` (step 3); `125.0s` (`7500`) `verify_chime` step 1 (`523.25 Hz`); `127.5s` (`7650`) `verify_chime` step 2 (`659.25 Hz`); `130.0s` (`7800`) `verify_chime` step 3 (`783.99 Hz`); `132.5s` (`7950`) `verify_chime` step 4 (`1046.5 Hz`) |
| `act6` | 6 | *The Meta Payoff* | `135.0–155.0s` | `8100–9299` | `expansive_triumphant_resolve` | `110.0 Hz` | `135.0s` (`8100`) `chord_swell_start`; `147.0s` (`8820`) `chord_swell_peak`; `148.0s` (`8880`) `final_chord`; `152.0s` (`9120`) `fade_out_start` |

## Prerequisites

- **Python 3.10+**
- **FFmpeg 6+** (`ffmpeg` and `ffprobe` available on `PATH`)
- **Optional:** `numpy` / `scipy` for accelerated synthesis (the engine automatically supports a pure Python `stdlib` fallback)

## Usage & Commands

### Regenerate Soundtrack

```bash
python audio/synth_soundtrack.py
```

Common flags:

| Flag | Description |
| :--- | :--- |
| `--wav` | Export a lossless WAV artifact |
| `--engine auto\|numpy\|stdlib` | Select the synthesis backend (default: `auto`) |
| `--keep-wav` | Retain the intermediate WAV file after MP3 encoding |
| `--cues <path>` | Override the input cue JSON path (default: `audio/timeline_cues.json`) |
| `--output <path>` | Override the output audio path |
| `--no-mp3` | Skip MP3 encoding (e.g., when exporting WAV only) |

### Run Verification Tests

```bash
python -m unittest audio/test_synth.py -v
```

To require that the generated MP3 already exists (fail instead of skipping when missing):

- **PowerShell:**
  ```powershell
  $env:W1B_REQUIRE_AUDIO="1"; python -m unittest audio/test_synth.py -v
  ```
- **POSIX:**
  ```bash
  W1B_REQUIRE_AUDIO=1 python -m unittest audio/test_synth.py -v
  ```

## Customization

Edit `audio/timeline_cues.json` to tune the soundtrack without touching synthesizer code:

- **Cue timestamps & labels:** Adjust each act's cue entries (`time_sec`, `frame`, `label`, and any per-cue pitch/step metadata). Keep every frame aligned using `frame == round(time_sec * fps)`.
- **Harmonic root (`root_hz`):** Shift an act's fundamental frequency to raise or lower its tonal center.
- **Normalization (`normalization`):** Tune `target_peak_dbfs`, `max_amplitude`, `fade_in_sec`, and `fade_out_sec`.
- **MP3 encoding (`mp3`):** Adjust bitrate, sample rate, or channel settings passed to FFmpeg.

> **Invariant:** `audio/test_synth.py` enforces contiguous act boundaries across `0.0–155.0s` (`0–9299` frames @ 60fps) and verifies `frame == round(time_sec * fps)` for every cue. Re-run the test suite after any edit to `audio/timeline_cues.json`.
