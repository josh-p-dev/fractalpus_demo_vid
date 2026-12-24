#!/usr/bin/env python3
"""Procedural cinematic dark-synth soundtrack generator for Fractalpus demo video.

Reads a JSON cue sheet (default: <repo_root>/audio/timeline_cues.json) and renders
a 48 kHz stereo soundtrack covering Acts 1-6 using either a fast vectorized
NumPy/SciPy engine or a pure-stdlib fallback engine.

CLI:
    python audio/synth_soundtrack.py [--cues PATH] [--output PATH] [--wav [PATH]]
                                     [--no-mp3] [--engine {auto,numpy,stdlib}] [--keep-wav]
"""

from __future__ import annotations

import argparse
import array
import json
import math
import random
import shutil
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


DEFAULT_SAMPLE_RATE = 48000
DEFAULT_CHANNELS = 2
DEFAULT_BITRATE_KBPS = 320
DEFAULT_OUTPUT_REL = "public/audio/soundtrack.mp3"
DEFAULT_WAV_REL = "public/audio/soundtrack.wav"
DEFAULT_TARGET_PEAK_DBFS = -1.5
DEFAULT_MAX_AMPLITUDE = 0.85
DEFAULT_FADE_IN_SEC = 0.5
DEFAULT_FADE_OUT_SEC = 3.0
RNG_SEED = 42


def _repo_root() -> Path:
    return Path(__file__).resolve().parent.parent


def _load_cue_sheet(path: Path) -> Dict[str, Any]:
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError(f"Cue sheet must be a JSON object: {path}")
    return data


def _db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def _cents_ratio(cents: float) -> float:
    return 2.0 ** (cents / 1200.0)


def _extract_norm(cue_sheet: Dict[str, Any]) -> Dict[str, float]:
    norm = cue_sheet.get("normalization") or {}
    return {
        "target_peak_dbfs": float(norm.get("target_peak_dbfs", DEFAULT_TARGET_PEAK_DBFS)),
        "max_amplitude": float(norm.get("max_amplitude", DEFAULT_MAX_AMPLITUDE)),
        "fade_in_sec": max(0.0, float(norm.get("fade_in_sec", DEFAULT_FADE_IN_SEC))),
        "fade_out_sec": max(0.0, float(norm.get("fade_out_sec", DEFAULT_FADE_OUT_SEC))),
    }


def _find_cues(act: Dict[str, Any], cue_type: str) -> List[Dict[str, Any]]:
    cues = act.get("cues") or []
    return [c for c in cues if isinstance(c, dict) and c.get("type") == cue_type]


def _cue_time(cue: Dict[str, Any], default: float) -> float:
    val = cue.get("time_sec", default)
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _cue_pitch(cue: Dict[str, Any], default: float) -> float:
    val = cue.get("pitch_hz", default)
    try:
        f = float(val)
        return f if f > 0.0 and math.isfinite(f) else default
    except (TypeError, ValueError):
        return default


def _act_bounds(act: Dict[str, Any], n_samples: int, sr: int) -> Tuple[int, int, float, float]:
    try:
        start_sec = float(act.get("start_sec", 0.0))
    except (TypeError, ValueError):
        start_sec = 0.0
    try:
        end_sec = float(act.get("end_sec", n_samples / sr))
    except (TypeError, ValueError):
        end_sec = n_samples / sr
    i0 = max(0, min(n_samples, int(round(start_sec * sr))))
    i1 = max(i0, min(n_samples, int(round(end_sec * sr))))
    return i0, i1, start_sec, end_sec


def _act_number(act: Dict[str, Any], fallback_idx: int) -> int:
    num = act.get("number")
    if isinstance(num, int):
        return num
    act_id = str(act.get("id", "")).lower()
    if act_id.startswith("act"):
        digits = "".join(ch for ch in act_id[3:] if ch.isdigit())
        if digits:
            return int(digits)
    return fallback_idx + 1


def _act_root(act: Dict[str, Any], default: float) -> float:
    try:
        val = float(act.get("root_hz", default))
        return val if val > 10.0 and math.isfinite(val) else default
    except (TypeError, ValueError):
        return default


# =============================================================================
# Vectorized NumPy / SciPy Engine (lazy-imported only when selected)
# =============================================================================


def _render_numpy(cue_sheet: Dict[str, Any]) -> Tuple[array.array, Dict[str, Any]]:
    import numpy as np
    from scipy import signal

    sr = int(cue_sheet.get("sample_rate", DEFAULT_SAMPLE_RATE))
    duration_sec = max(0.0, float(cue_sheet.get("duration_sec", 0.0)))
    n_samples = int(round(duration_sec * sr))
    norm = _extract_norm(cue_sheet)

    if n_samples <= 0:
        return array.array("h"), {"engine": "numpy", "peak": 0.0, "samples": 0, "sr": sr}

    rng = np.random.default_rng(RNG_SEED)
    left = np.zeros(n_samples, dtype=np.float64)
    right = np.zeros(n_samples, dtype=np.float64)

    def _lowpass(buf: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
        nyq = 0.5 * sr
        fc = max(20.0, min(cutoff_hz, nyq * 0.92))
        sos = signal.butter(order, fc / nyq, btype="lowpass", output="sos")
        return signal.sosfilt(sos, buf)

    def _bandpass(buf: np.ndarray, lo_hz: float, hi_hz: float, order: int = 2) -> np.ndarray:
        nyq = 0.5 * sr
        lo = max(20.0, min(lo_hz, nyq * 0.85))
        hi = max(lo + 20.0, min(hi_hz, nyq * 0.92))
        sos = signal.butter(order, [lo / nyq, hi / nyq], btype="bandpass", output="sos")
        return signal.sosfilt(sos, buf)

    def _raised_cos_env(n: int, att_sec: float, rel_sec: float) -> np.ndarray:
        env = np.ones(n, dtype=np.float64)
        na = min(n, max(0, int(round(att_sec * sr))))
        nr = min(n, max(0, int(round(rel_sec * sr))))
        if na > 0:
            env[:na] = 0.5 * (1.0 - np.cos(np.pi * np.arange(na) / na))
        if nr > 0:
            env[-nr:] *= 0.5 * (1.0 + np.cos(np.pi * np.arange(nr) / nr))
        return env

    def _add_stereo(i0: int, sl: np.ndarray, sr_ch: np.ndarray) -> None:
        if i0 >= n_samples:
            return
        length = min(len(sl), n_samples - i0)
        if length <= 0:
            return
        if i0 < 0:
            skip = -i0
            if skip >= len(sl):
                return
            sl = sl[skip:]
            sr_ch = sr_ch[skip:]
            length = min(len(sl), n_samples)
            i0 = 0
        left[i0 : i0 + length] += sl[:length]
        right[i0 : i0 + length] += sr_ch[:length]

    def _pad_chord(
        n: int,
        freqs: List[float],
        amps: List[float],
        detune_cents: float = 5.5,
        lfo_hz: float = 0.14,
        lp_hz: float = 1600.0,
        att_sec: float = 1.6,
        rel_sec: float = 1.8,
        drift_hz: float = 0.09,
    ) -> Tuple[np.ndarray, np.ndarray]:
        t = np.arange(n, dtype=np.float64) / sr
        pl = np.zeros(n, dtype=np.float64)
        pr = np.zeros(n, dtype=np.float64)
        lfo = 1.0 + 0.08 * np.sin(2.0 * np.pi * lfo_hz * t)
        for idx, (f, a) in enumerate(zip(freqs, amps)):
            det = _cents_ratio(detune_cents * (1.0 if idx % 2 == 0 else -1.0))
            ph0 = float(rng.uniform(0.0, 2.0 * np.pi))
            ph1 = float(rng.uniform(0.0, 2.0 * np.pi))
            # Soft additive pair: fundamental + warm 2nd + whisper of 3rd
            w_l = (
                np.sin(2.0 * np.pi * f * det * t + ph0)
                + 0.30 * np.sin(2.0 * np.pi * f * 2.0 * det * t + ph0 * 0.7)
                + 0.08 * np.sin(2.0 * np.pi * f * 3.0 * det * t + ph1)
            )
            w_r = (
                np.sin(2.0 * np.pi * (f / det) * t + ph1)
                + 0.30 * np.sin(2.0 * np.pi * (f * 2.0 / det) * t + ph1 * 0.7)
                + 0.08 * np.sin(2.0 * np.pi * (f * 3.0 / det) * t + ph0)
            )
            pan = 0.5 + 0.28 * np.sin(2.0 * np.pi * drift_hz * t + idx * 1.1)
            pl += a * w_l * (1.0 - 0.35 * pan)
            pr += a * w_r * (0.65 + 0.35 * pan)
        pl = _lowpass(pl * lfo, lp_hz, order=2)
        pr = _lowpass(pr * lfo, lp_hz, order=2)
        env = _raised_cos_env(n, att_sec, rel_sec)
        return pl * env, pr * env

    def _add_bell(
        t_sec: float,
        freq: float,
        dur_sec: float,
        amp: float,
        pan: float = 0.5,
        shimmer: float = 0.35,
    ) -> None:
        i0 = int(round(t_sec * sr))
        if i0 >= n_samples or i0 + int(dur_sec * sr) <= 0:
            return
        n = max(1, int(round(dur_sec * sr)))
        t = np.arange(n, dtype=np.float64) / sr
        att = np.minimum(1.0, t / 0.008)
        body = (
            1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t / max(0.18, dur_sec * 0.42))
            + 0.38 * np.sin(2.0 * np.pi * freq * 2.002 * t) * np.exp(-t / max(0.10, dur_sec * 0.22))
            + shimmer * np.sin(2.0 * np.pi * freq * 3.0 * t) * np.exp(-t / max(0.06, dur_sec * 0.14))
            + (shimmer * 0.45)
            * np.sin(2.0 * np.pi * freq * 4.01 * t)
            * np.exp(-t / max(0.04, dur_sec * 0.09))
        )
        # Gentle tail fade so no step discontinuity
        fade_len = min(n, int(0.08 * sr))
        tail = np.ones(n, dtype=np.float64)
        if fade_len > 0:
            tail[-fade_len:] = np.linspace(1.0, 0.0, fade_len)
        sig = body * att * tail * amp
        gl = math.cos(pan * math.pi * 0.5)
        gr = math.sin(pan * math.pi * 0.5)
        _add_stereo(i0, sig * gl, sig * gr)

        # Shimmering stereo echo taps
        for tap_idx, (delay_s, gain, flip) in enumerate(((0.24, 0.30, True), (0.48, 0.16, False))):
            d_i0 = i0 + int(round(delay_s * sr))
            eg = gain * (0.85 ** tap_idx)
            if flip:
                _add_stereo(d_i0, sig * gr * eg, sig * gl * eg)
            else:
                _add_stereo(d_i0, sig * gl * eg, sig * gr * eg)

    def _add_click(t_sec: float, amp: float, pan: float = 0.5) -> None:
        i0 = int(round(t_sec * sr))
        n = int(0.065 * sr)
        if i0 >= n_samples or i0 + n <= 0:
            return
        t = np.arange(n, dtype=np.float64) / sr
        noise = rng.standard_normal(n)
        woody = np.sin(2.0 * np.pi * 920.0 * t * np.exp(-t * 14.0)) * np.exp(-t / 0.008)
        crisp = _bandpass(noise, 1800.0, 5200.0, order=2) * np.exp(-t / 0.005)
        body = _lowpass(np.sin(2.0 * np.pi * 240.0 * t) * np.exp(-t / 0.015), 1400.0, order=2)
        sig = (0.48 * woody + 0.36 * crisp + 0.28 * body) * amp
        gl = math.cos(pan * math.pi * 0.5)
        gr = math.sin(pan * math.pi * 0.5)
        _add_stereo(i0, sig * gl, sig * gr)

    acts = cue_sheet.get("acts") or []
    for idx, act in enumerate(acts):
        if not isinstance(act, dict):
            continue
        i0, i1, s0, s1 = _act_bounds(act, n_samples, sr)
        n = i1 - i0
        if n <= 0:
            continue
        num = _act_number(act, idx)
        t = np.arange(n, dtype=np.float64) / sr
        t_abs = s0 + t

        if num == 1:
            root = _act_root(act, 55.0)
            # Minimal pulsing sub-bass with soft octave & fifth
            pulse = 0.62 + 0.38 * np.power(0.5 * (1.0 - np.cos(2.0 * np.pi * 0.5 * t)), 1.5)
            breath = 0.85 + 0.15 * np.sin(2.0 * np.pi * 0.12 * t)
            sub_l = (
                0.70 * np.sin(2.0 * np.pi * root * t)
                + 0.24 * np.sin(2.0 * np.pi * (root * 2.0) * _cents_ratio(3.0) * t)
                + 0.09 * np.sin(2.0 * np.pi * (root * 1.5) * _cents_ratio(2.0) * t)
            ) * pulse * breath
            sub_r = (
                0.70 * np.sin(2.0 * np.pi * root * t + 0.06)
                + 0.24 * np.sin(2.0 * np.pi * (root * 2.0) * _cents_ratio(-3.0) * t)
                + 0.09 * np.sin(2.0 * np.pi * (root * 1.5) * _cents_ratio(-2.0) * t)
            ) * pulse * breath
            env = _raised_cos_env(n, min(1.2, (s1 - s0) * 0.2), min(2.0, (s1 - s0) * 0.2))
            _add_stereo(i0, _lowpass(sub_l, 260.0) * env * 0.48, _lowpass(sub_r, 260.0) * env * 0.48)

            # Dark airy atmospheric bed
            air_l, air_r = _pad_chord(
                n,
                [root * 2.0, root * 3.0, root * 4.0],
                [0.14, 0.08, 0.04],
                detune_cents=6.0,
                lfo_hz=0.08,
                lp_hz=620.0,
                att_sec=min(2.0, (s1 - s0) * 0.3),
                rel_sec=min(2.0, (s1 - s0) * 0.3),
            )
            _add_stereo(i0, air_l * 0.55, air_r * 0.55)

            # Warm muted clock-like tick every 1.0s
            tick_sec = math.ceil(s0)
            while tick_sec < s1 - 0.05:
                ti = int(round(tick_sec * sr))
                tn = int(0.055 * sr)
                tt = np.arange(tn, dtype=np.float64) / sr
                tick_freq = 440.0 if int(tick_sec) % 2 == 0 else 360.0
                tick = (
                    0.55 * np.sin(2.0 * np.pi * tick_freq * tt) * np.exp(-tt / 0.011)
                    + 0.28 * np.sin(2.0 * np.pi * (tick_freq * 2.0) * tt) * np.exp(-tt / 0.006)
                )
                tick = _lowpass(tick, 1800.0) * 0.14
                pan = 0.42 if int(tick_sec) % 2 == 0 else 0.58
                _add_stereo(ti, tick * math.cos(pan * math.pi * 0.5), tick * math.sin(pan * math.pi * 0.5))
                tick_sec += 1.0

            # Musical filtered glitch crackles between glitch_window_start and glitch_window_end
            gs_cues = _find_cues(act, "glitch_window_start")
            ge_cues = _find_cues(act, "glitch_window_end")
            if gs_cues and ge_cues:
                gs = max(s0, _cue_time(gs_cues[0], s0))
                ge = min(s1, _cue_time(ge_cues[0], s1))
                cur = gs + 0.12
                while cur < ge - 0.1:
                    gdur = float(rng.uniform(0.025, 0.11))
                    gn = max(16, int(round(gdur * sr)))
                    gt = np.arange(gn, dtype=np.float64) / sr
                    grain_freq = root * float(rng.choice([4.0, 5.0, 6.0, 8.0, 10.0, 12.0]))
                    raw = (
                        0.45 * np.sin(2.0 * np.pi * grain_freq * gt)
                        + 0.55 * rng.standard_normal(gn)
                    )
                    # Soft bit-reduction texture for digital feel without harsh clipping
                    quant = np.round(raw * 6.0) / 6.0
                    fc_lo = float(rng.uniform(900.0, 2200.0))
                    fc_hi = fc_lo + float(rng.uniform(1100.0, 2600.0))
                    g_sig = _bandpass(quant, fc_lo, fc_hi, order=2)
                    g_env = np.hanning(gn)
                    g_amp = float(rng.uniform(0.05, 0.13))
                    pan = float(rng.uniform(0.18, 0.82))
                    gi = int(round(cur * sr))
                    _add_stereo(
                        gi,
                        g_sig * g_env * g_amp * math.cos(pan * math.pi * 0.5),
                        g_sig * g_env * g_amp * math.sin(pan * math.pi * 0.5),
                    )
                    cur += float(rng.uniform(0.22, 0.68))

        elif num == 2:
            root = _act_root(act, 110.0)
            # Warm bioluminescent fifths/ninths pad (A2-E3-B3-C#4-E4)
            ratios = [1.0, 1.4983, 2.2449, 2.5198, 2.9966]
            amps = [0.24, 0.20, 0.15, 0.11, 0.08]
            pad_l, pad_r = _pad_chord(
                n,
                [root * r for r in ratios],
                amps,
                detune_cents=6.0,
                lfo_hz=0.11,
                lp_hz=1550.0,
                att_sec=min(2.8, (s1 - s0) * 0.25),
                rel_sec=min(2.4, (s1 - s0) * 0.2),
            )
            # Rising filter/harmonic swell opening the act
            swell_env = np.clip((t_abs - s0) / max(1.0, min(8.0, (s1 - s0) * 0.35)), 0.0, 1.0)
            swell_env = 0.25 + 0.75 * (0.5 - 0.5 * np.cos(np.pi * swell_env))
            _add_stereo(i0, pad_l * swell_env * 0.72, pad_r * swell_env * 0.72)

            # Warm anchor sub
            sub = _lowpass(
                np.sin(2.0 * np.pi * (root * 0.5) * t) * 0.22 * _raised_cos_env(n, 2.0, 2.0),
                180.0,
            )
            _add_stereo(i0, sub * swell_env, sub * swell_env)

            # Rising swell cue sparkle
            for sc in _find_cues(act, "rising_swell"):
                st = _cue_time(sc, s0)
                si0 = int(round(st * sr))
                sn = int(min(6.0, max(1.0, (s1 - st) * 0.4)) * sr)
                if sn > 10:
                    st_arr = np.arange(sn, dtype=np.float64) / sr
                    f_sw = root * (1.0 + 1.5 * (st_arr / (sn / sr)) ** 1.4)
                    ph = 2.0 * np.pi * np.cumsum(f_sw) / sr
                    sw = (np.sin(ph) + 0.3 * np.sin(2.0 * ph)) * _raised_cos_env(sn, sn / sr * 0.65, sn / sr * 0.35)
                    sw = _lowpass(sw, 2200.0) * 0.14
                    _add_stereo(si0, sw * 0.9, sw * 1.0)

            # Glassy ascending node_ping bell-tones
            pings = _find_cues(act, "node_ping")
            for p_idx, pc in enumerate(pings):
                pt = _cue_time(pc, s0 + 2.0 + p_idx * 4.0)
                pf = _cue_pitch(pc, root * (3.0 + p_idx))
                pan = 0.25 + 0.5 * (p_idx / max(1, len(pings) - 1)) if len(pings) > 1 else 0.5
                _add_bell(pt, pf, 2.6, 0.20, pan=pan, shimmer=0.38)

        elif num == 3:
            root = _act_root(act, 146.83)
            # Warm rolling bass + lush pad bed (Dmaj9)
            pad_l, pad_r = _pad_chord(
                n,
                [root * 0.5, root, root * 1.4983, root * 2.2449, root * 2.5198],
                [0.20, 0.22, 0.18, 0.13, 0.10],
                detune_cents=5.5,
                lfo_hz=0.13,
                lp_hz=1750.0,
                att_sec=min(1.8, (s1 - s0) * 0.15),
                rel_sec=min(2.2, (s1 - s0) * 0.18),
            )
            _add_stereo(i0, pad_l * 0.62, pad_r * 0.62)

            # Rolling bass groove (120 BPM eighth-ish pulse)
            beat_hz = 2.0
            bass_env = 0.45 + 0.55 * np.exp(-((t * beat_hz) % 1.0) * 5.2)
            bass = (
                0.75 * np.sin(2.0 * np.pi * (root * 0.5) * t)
                + 0.25 * np.sin(2.0 * np.pi * root * t)
            ) * bass_env * 0.26 * _raised_cos_env(n, 1.2, 1.8)
            bass = _lowpass(bass, 280.0)
            _add_stereo(i0, bass, bass)

            # Parallel interlocking stereo arpeggio groove (D-major / B-minor luminous)
            arp_ratios = [1.0, 1.2599, 1.4983, 1.8877, 2.0, 2.2449, 1.8877, 1.4983]
            step_sec = 0.25  # 16th/8th feel at 120 BPM
            step_n = max(16, int(round(step_sec * sr)))
            cur = s0
            k = 0
            while cur < s1 - 0.1:
                if cur + step_sec > s1:
                    break
                r_l = arp_ratios[k % len(arp_ratios)]
                r_r = arp_ratios[(k + 2) % len(arp_ratios)]
                st = np.arange(step_n, dtype=np.float64) / sr
                env_p = np.minimum(1.0, st / 0.01) * np.exp(-st / 0.14)
                pl = (
                    np.sin(2.0 * np.pi * (root * r_l * 2.0) * st)
                    + 0.24 * np.sin(2.0 * np.pi * (root * r_l * 4.0) * st)
                ) * env_p * 0.105
                pr = (
                    np.sin(2.0 * np.pi * (root * r_r * 2.0) * st)
                    + 0.24 * np.sin(2.0 * np.pi * (root * r_r * 4.0) * st)
                ) * env_p * 0.105
                ai = int(round(cur * sr))
                _add_stereo(ai, pl, pr)
                cur += step_sec
                k += 1

            # Glassy pr_merge_chime harmonic chords
            for c_idx, cc in enumerate(_find_cues(act, "pr_merge_chime")):
                ct = _cue_time(cc, s0 + 5.0 + c_idx * 5.0)
                base = root * 2.0
                _add_bell(ct, base, 2.2, 0.15, pan=0.36, shimmer=0.30)
                _add_bell(ct + 0.07, base * 1.2599, 2.2, 0.13, pan=0.64, shimmer=0.32)
                _add_bell(ct + 0.14, base * 1.4983, 2.5, 0.14, pan=0.50, shimmer=0.36)

        elif num == 4:
            root = _act_root(act, 123.47)
            # Tension dip window (must remain warmly audible, never silent)
            ds_cues = _find_cues(act, "tension_dip_start")
            de_cues = _find_cues(act, "tension_dip_end")
            ds = _cue_time(ds_cues[0], s0 + 2.0) if ds_cues else s0 + (s1 - s0) * 0.15
            de = _cue_time(de_cues[0], s0 + 7.0) if de_cues else s0 + (s1 - s0) * 0.40

            # Smooth dip envelope: 1.0 -> 0.26 -> 1.0
            dip_env = np.ones(n, dtype=np.float64)
            in_ramp = np.clip((t_abs - (ds - 1.2)) / 1.4, 0.0, 1.0)
            out_ramp = np.clip((t_abs - de) / 2.2, 0.0, 1.0)
            dip_depth = 0.72 * (0.5 - 0.5 * np.cos(np.pi * in_ramp)) * (0.5 + 0.5 * np.cos(np.pi * out_ramp))
            dip_env = 1.0 - dip_depth

            # Renewed warm suspended/minor pad
            pad_l, pad_r = _pad_chord(
                n,
                [root * 0.5, root, root * 1.4983, root * 1.7818, root * 2.2449],
                [0.24, 0.22, 0.18, 0.13, 0.10],
                detune_cents=6.5,
                lfo_hz=0.10,
                lp_hz=1380.0,
                att_sec=min(1.8, (s1 - s0) * 0.15),
                rel_sec=min(2.0, (s1 - s0) * 0.15),
            )
            # Soft warm low floor during dip so it stays genuinely musical
            warm_l = _lowpass(pad_l, 420.0)
            warm_r = _lowpass(pad_r, 420.0)
            blended_l = dip_env * pad_l + (1.0 - dip_env) * warm_l * 0.65
            blended_r = dip_env * pad_r + (1.0 - dip_env) * warm_r * 0.65
            _add_stereo(i0, blended_l * 0.68, blended_r * 0.68)

            # Subtle breathy hush air during tension dip
            air_n = rng.standard_normal(n)
            air_l = _bandpass(air_n, 420.0, 1400.0, order=2)
            air_r = _bandpass(rng.standard_normal(n), 460.0, 1500.0, order=2)
            hush_mask = (1.0 - dip_env) * _raised_cos_env(n, 0.8, 0.8)
            _add_stereo(i0, air_l * hush_mask * 0.045, air_r * hush_mask * 0.045)

            # Sparkling crystalline shimmer_sweep
            ss_cues = _find_cues(act, "shimmer_sweep_start")
            se_cues = _find_cues(act, "shimmer_sweep_end")
            ss = _cue_time(ss_cues[0], s0 + 9.0) if ss_cues else s0 + (s1 - s0) * 0.45
            se = _cue_time(se_cues[0], s0 + 13.0) if se_cues else min(s1, ss + 4.0)
            if se > ss:
                sweep_dur = max(0.5, se - ss)
                shimmer_notes = [root * 2.0, root * 2.5198, root * 2.9966, root * 4.0, root * 4.4898, root * 5.9932]
                for idx_s, sf in enumerate(shimmer_notes):
                    st = ss + (idx_s / len(shimmer_notes)) * sweep_dur * 0.82
                    pan = 0.2 + 0.6 * (idx_s / max(1, len(shimmer_notes) - 1))
                    _add_bell(st, sf, 2.8, 0.105, pan=pan, shimmer=0.55)

        elif num == 5:
            root = _act_root(act, 110.0)
            # Grounded tight rhythmic bed
            pad_l, pad_r = _pad_chord(
                n,
                [root, root * 1.4983, root * 2.0, root * 2.5198],
                [0.20, 0.17, 0.14, 0.09],
                detune_cents=4.5,
                lfo_hz=0.12,
                lp_hz=1500.0,
                att_sec=min(1.5, (s1 - s0) * 0.15),
                rel_sec=min(2.0, (s1 - s0) * 0.18),
            )
            _add_stereo(i0, pad_l * 0.52, pad_r * 0.52)

            # Soft muted sub-kick + precision pluck groove at 120 BPM (0.5s beat)
            beat_sec = 0.5
            cur = s0
            b_idx = 0
            while cur < s1 - 0.12:
                bi = int(round(cur * sr))
                kn = int(0.18 * sr)
                kt = np.arange(kn, dtype=np.float64) / sr
                f_kick = 50.0 + 78.0 * np.exp(-kt * 26.0)
                k_ph = 2.0 * np.pi * np.cumsum(f_kick) / sr
                kick = np.sin(k_ph) * np.exp(-kt / 0.065) * (0.28 if b_idx % 2 == 0 else 0.18)
                _add_stereo(bi, kick, kick)

                # Crisp subtle muted offbeat pluck
                pi = int(round((cur + 0.25) * sr))
                pn = int(0.09 * sr)
                pt = np.arange(pn, dtype=np.float64) / sr
                pluck_f = root * (3.0 if b_idx % 4 < 2 else 4.0)
                pluck = np.sin(2.0 * np.pi * pluck_f * pt) * np.exp(-pt / 0.032) * 0.075
                pan = 0.38 if b_idx % 2 == 0 else 0.62
                _add_stereo(pi, pluck * math.cos(pan * math.pi * 0.5), pluck * math.sin(pan * math.pi * 0.5))
                cur += beat_sec
                b_idx += 1

            # Mechanical click_shift transients
            for c_idx, cc in enumerate(_find_cues(act, "click_shift")):
                ct = _cue_time(cc, s0 + 4.0 + c_idx * 4.0)
                _add_click(ct, 0.28, pan=0.35 + 0.15 * (c_idx % 3))

            # Ascending emerald verify_chime tones
            v_cues = _find_cues(act, "verify_chime")
            for v_idx, vc in enumerate(v_cues):
                vt = _cue_time(vc, s0 + 15.0 + v_idx * 2.5)
                vf = _cue_pitch(vc, 523.25 * (1.25 ** v_idx))
                pan = 0.32 + 0.36 * (v_idx / max(1, len(v_cues) - 1)) if len(v_cues) > 1 else 0.5
                _add_bell(vt, vf, 2.8, 0.20, pan=pan, shimmer=0.45)

        else:
            # Act 6 (or any trailing act): expansive triumphant swell + warm final chord
            root = _act_root(act, 110.0)
            peak_cues = _find_cues(act, "chord_swell_peak")
            final_cues = _find_cues(act, "final_chord")
            peak_t = _cue_time(peak_cues[0], s0 + (s1 - s0) * 0.6) if peak_cues else s0 + (s1 - s0) * 0.6
            final_t = _cue_time(final_cues[0], s0 + (s1 - s0) * 0.65) if final_cues else s0 + (s1 - s0) * 0.65

            # Sweeping harmonic crescendo
            swell_pos = np.clip((t_abs - s0) / max(1.0, peak_t - s0), 0.0, 1.0)
            swell_curve = 0.28 + 0.72 * (0.5 - 0.5 * np.cos(np.pi * swell_pos))
            wide_l, wide_r = _pad_chord(
                n,
                [root * 0.5, root, root * 1.4983, root * 2.0, root * 2.2449, root * 2.5198, root * 2.9966],
                [0.24, 0.22, 0.20, 0.16, 0.13, 0.11, 0.09],
                detune_cents=7.0,
                lfo_hz=0.09,
                lp_hz=2100.0,
                att_sec=min(3.0, (s1 - s0) * 0.25),
                rel_sec=min(2.0, (s1 - s0) * 0.15),
            )
            _add_stereo(i0, wide_l * swell_curve * 0.78, wide_r * swell_curve * 0.78)

            # Deep triumphant final chord hit & shimmering bell overtones
            fi0 = max(i0, min(i1, int(round(final_t * sr))))
            fn = max(0, i1 - fi0)
            if fn > 16:
                fl, fr = _pad_chord(
                    fn,
                    [root * 0.5, root, root * 1.4983, root * 2.0, root * 2.5198, root * 3.0],
                    [0.28, 0.24, 0.22, 0.18, 0.12, 0.10],
                    detune_cents=5.0,
                    lfo_hz=0.06,
                    lp_hz=1850.0,
                    att_sec=0.35,
                    rel_sec=min(1.5, fn / sr * 0.35),
                )
                _add_stereo(fi0, fl * 0.62, fr * 0.62)
                _add_bell(final_t, root * 2.0, min(5.5, fn / sr), 0.16, pan=0.45, shimmer=0.35)
                _add_bell(final_t + 0.06, root * 2.9966, min(5.5, fn / sr), 0.14, pan=0.55, shimmer=0.38)
                _add_bell(final_t + 0.12, root * 4.0, min(5.0, fn / sr), 0.11, pan=0.50, shimmer=0.42)

    # Global DSP: gentle stereo ping-pong delay + diffused Schroeder comb reverb
    def _comb(sig: np.ndarray, delay_ms: float, fb: float) -> np.ndarray:
        """Fast block-vectorized feedback comb filter: y[n] = x[n-d] + fb * y[n-d]."""
        d = max(1, int(round(delay_ms * 0.001 * sr)))
        total = len(sig)
        if d >= total:
            return np.zeros_like(sig)
        out = np.zeros(total, dtype=np.float64)
        for pos in range(d, total, d):
            end = min(total, pos + d)
            span = end - pos
            out[pos:end] = sig[pos - d : pos - d + span] + fb * out[pos - d : pos - d + span]
        return out

    # Ping-pong delay (light wet)
    dl = _comb(left, 375.0, 0.28)
    dr = _comb(right, 500.0, 0.26)
    dl = _lowpass(dl, 3400.0, order=1)
    dr = _lowpass(dr, 3400.0, order=1)
    left = left + 0.14 * dr
    right = right + 0.14 * dl

    # Subtle diffused stereo reverb bed
    mono = 0.5 * (left + right)
    rev_l = (
        0.34 * _comb(mono, 29.7, 0.72)
        + 0.30 * _comb(mono, 37.1, 0.69)
        + 0.22 * _comb(mono, 41.3, 0.67)
    )
    rev_r = (
        0.34 * _comb(mono, 31.3, 0.72)
        + 0.30 * _comb(mono, 39.7, 0.69)
        + 0.22 * _comb(mono, 43.9, 0.67)
    )
    rev_l = _lowpass(rev_l, 3200.0, order=1)
    rev_r = _lowpass(rev_r, 3200.0, order=1)
    left = left + 0.15 * rev_l
    right = right + 0.15 * rev_r

    # Sanitize NaN/Inf
    left = np.nan_to_num(left, nan=0.0, posinf=0.0, neginf=0.0)
    right = np.nan_to_num(right, nan=0.0, posinf=0.0, neginf=0.0)

    # Subtle analog tanh soft saturation before normalization
    left = np.tanh(left * 1.12) / math.tanh(1.12)
    right = np.tanh(right * 1.12) / math.tanh(1.12)

    # Master fade-in (smooth raised cosine)
    fi_n = min(n_samples, max(0, int(round(norm["fade_in_sec"] * sr))))
    if fi_n > 0:
        fi = 0.5 * (1.0 - np.cos(np.pi * np.arange(fi_n, dtype=np.float64) / fi_n))
        left[:fi_n] *= fi
        right[:fi_n] *= fi

    # Master fade-out (smooth cosine * exponential reaching strictly 0 at end)
    fo_n = min(n_samples, max(0, int(round(norm["fade_out_sec"] * sr))))
    if fo_n > 0:
        x = np.linspace(0.0, 1.0, fo_n, dtype=np.float64)
        fo = (0.5 * (1.0 + np.cos(np.pi * x))) * np.exp(-3.2 * x)
        fo[-1] = 0.0
        left[-fo_n:] *= fo
        right[-fo_n:] *= fo

    # Peak normalization strictly <= max_amplitude
    target_amp = min(_db_to_lin(norm["target_peak_dbfs"]), norm["max_amplitude"])
    peak = float(max(np.max(np.abs(left)), np.max(np.abs(right))))
    if peak > 1e-12:
        gain = target_amp / peak
        left *= gain
        right *= gain
        peak = float(max(np.max(np.abs(left)), np.max(np.abs(right))))

    # Hard safety clamp before int16 conversion (zero clipping)
    left = np.clip(left, -norm["max_amplitude"], norm["max_amplitude"])
    right = np.clip(right, -norm["max_amplitude"], norm["max_amplitude"])

    interleaved = np.empty(n_samples * 2, dtype=np.int16)
    interleaved[0::2] = np.round(left * 32767.0).astype(np.int16)
    interleaved[1::2] = np.round(right * 32767.0).astype(np.int16)

    pcm = array.array("h")
    pcm.frombytes(interleaved.tobytes())
    return pcm, {"engine": "numpy", "peak": round(peak, 5), "samples": n_samples, "sr": sr}


# =============================================================================
# Pure-Stdlib Fallback Engine (zero third-party imports)
# =============================================================================


def _render_stdlib(cue_sheet: Dict[str, Any]) -> Tuple[array.array, Dict[str, Any]]:
    sr = int(cue_sheet.get("sample_rate", DEFAULT_SAMPLE_RATE))
    duration_sec = max(0.0, float(cue_sheet.get("duration_sec", 0.0)))
    n_samples = int(round(duration_sec * sr))
    norm = _extract_norm(cue_sheet)

    if n_samples <= 0:
        return array.array("h"), {"engine": "stdlib", "peak": 0.0, "samples": 0, "sr": sr}

    rng = random.Random(RNG_SEED)
    left = [0.0] * n_samples
    right = [0.0] * n_samples
    two_pi_over_sr = (2.0 * math.pi) / sr

    def _add_bell(t_sec: float, freq: float, dur_sec: float, amp: float, pan: float = 0.5) -> None:
        i0 = int(round(t_sec * sr))
        n = max(1, int(round(dur_sec * sr)))
        if i0 >= n_samples or i0 + n <= 0:
            return
        gl = math.cos(pan * math.pi * 0.5) * amp
        gr = math.sin(pan * math.pi * 0.5) * amp
        w1 = two_pi_over_sr * freq
        w2 = two_pi_over_sr * freq * 2.002
        w3 = two_pi_over_sr * freq * 3.0
        d1 = 1.0 / (sr * max(0.18, dur_sec * 0.42))
        d2 = 1.0 / (sr * max(0.10, dur_sec * 0.22))
        d3 = 1.0 / (sr * max(0.06, dur_sec * 0.14))
        att_n = max(1, int(0.008 * sr))
        tail_n = max(1, int(0.08 * sr))
        k_start = max(0, -i0)
        k_end = min(n, n_samples - i0)
        for k in range(k_start, k_end):
            env = 1.0
            if k < att_n:
                env = k / att_n
            if k > n - tail_n:
                env *= (n - k) / tail_n
            v = (
                math.sin(w1 * k) * math.exp(-k * d1)
                + 0.36 * math.sin(w2 * k) * math.exp(-k * d2)
                + 0.22 * math.sin(w3 * k) * math.exp(-k * d3)
            ) * env
            idx = i0 + k
            left[idx] += v * gl
            right[idx] += v * gr

    def _add_pad(
        i0: int,
        i1: int,
        freqs: List[float],
        amps: List[float],
        att_sec: float,
        rel_sec: float,
        gain_fn=None,
    ) -> None:
        n = i1 - i0
        if n <= 0:
            return
        na = max(1, min(n, int(round(att_sec * sr))))
        nr = max(1, min(n, int(round(rel_sec * sr))))
        det = _cents_ratio(5.0)
        ws_l = [two_pi_over_sr * f * det for f in freqs]
        ws_r = [two_pi_over_sr * f / det for f in freqs]
        for k in range(n):
            env = 1.0
            if k < na:
                env = 0.5 * (1.0 - math.cos(math.pi * k / na))
            if k >= n - nr:
                env *= 0.5 * (1.0 + math.cos(math.pi * (k - (n - nr)) / nr))
            if gain_fn is not None:
                env *= gain_fn(i0 + k, k)
            sl = 0.0
            sr_v = 0.0
            for wl, wr, a in zip(ws_l, ws_r, amps):
                sl += a * math.sin(wl * k)
                sr_v += a * math.sin(wr * k)
            idx = i0 + k
            left[idx] += sl * env
            right[idx] += sr_v * env

    acts = cue_sheet.get("acts") or []
    for idx, act in enumerate(acts):
        if not isinstance(act, dict):
            continue
        i0, i1, s0, s1 = _act_bounds(act, n_samples, sr)
        n = i1 - i0
        if n <= 0:
            continue
        num = _act_number(act, idx)

        if num == 1:
            root = _act_root(act, 55.0)
            w_sub = two_pi_over_sr * root
            w_oct = two_pi_over_sr * root * 2.0
            na = max(1, min(n, int(min(1.2, (s1 - s0) * 0.2) * sr)))
            nr = max(1, min(n, int(min(1.8, (s1 - s0) * 0.2) * sr)))
            for k in range(n):
                t_s = k / sr
                pulse = 0.62 + 0.38 * (0.5 * (1.0 - math.cos(math.pi * t_s)))
                env = pulse
                if k < na:
                    env *= 0.5 * (1.0 - math.cos(math.pi * k / na))
                if k >= n - nr:
                    env *= 0.5 * (1.0 + math.cos(math.pi * (k - (n - nr)) / nr))
                v = (0.72 * math.sin(w_sub * k) + 0.24 * math.sin(w_oct * k)) * env * 0.44
                left[i0 + k] += v
                right[i0 + k] += v

            # Subtle clock tick every 1.0s
            tick_sec = math.ceil(s0)
            while tick_sec < s1 - 0.05:
                _add_bell(tick_sec, 440.0 if int(tick_sec) % 2 == 0 else 360.0, 0.09, 0.09, 0.45)
                tick_sec += 1.0

            # Subtle glitch texture inside window
            gs_cues = _find_cues(act, "glitch_window_start")
            ge_cues = _find_cues(act, "glitch_window_end")
            if gs_cues and ge_cues:
                cur = max(s0, _cue_time(gs_cues[0], s0)) + 0.15
                ge = min(s1, _cue_time(ge_cues[0], s1))
                while cur < ge - 0.1:
                    gi = int(round(cur * sr))
                    gn = max(16, int(round(rng.uniform(0.025, 0.09) * sr)))
                    wf = two_pi_over_sr * root * rng.choice((4.0, 6.0, 8.0, 10.0))
                    pan = rng.uniform(0.2, 0.8)
                    gl = math.cos(pan * math.pi * 0.5) * 0.09
                    gr = math.sin(pan * math.pi * 0.5) * 0.09
                    for k in range(max(0, -gi), min(gn, n_samples - gi)):
                        env = math.sin(math.pi * k / gn)
                        v = (0.5 * math.sin(wf * k) + 0.5 * rng.uniform(-1.0, 1.0)) * env
                        left[gi + k] += v * gl
                        right[gi + k] += v * gr
                    cur += rng.uniform(0.28, 0.72)

        elif num == 2:
            root = _act_root(act, 110.0)
            _add_pad(
                i0,
                i1,
                [root * 0.5, root, root * 1.4983, root * 2.2449, root * 2.5198],
                [0.18, 0.16, 0.14, 0.10, 0.08],
                min(2.5, (s1 - s0) * 0.25),
                min(2.0, (s1 - s0) * 0.20),
            )
            for p_idx, pc in enumerate(_find_cues(act, "node_ping")):
                _add_bell(
                    _cue_time(pc, s0 + 2.0 + p_idx * 4.0),
                    _cue_pitch(pc, root * (3.0 + p_idx)),
                    2.4,
                    0.20,
                    0.3 + 0.4 * (p_idx % 2),
                )

        elif num == 3:
            root = _act_root(act, 146.83)
            _add_pad(
                i0,
                i1,
                [root * 0.5, root, root * 1.4983, root * 2.2449],
                [0.18, 0.15, 0.12, 0.09],
                min(1.6, (s1 - s0) * 0.15),
                min(1.8, (s1 - s0) * 0.18),
            )
            arp_ratios = [1.0, 1.2599, 1.4983, 1.8877, 2.0, 2.2449, 1.8877, 1.4983]
            cur = s0
            k = 0
            while cur < s1 - 0.12:
                _add_bell(cur, root * 2.0 * arp_ratios[k % len(arp_ratios)], 0.26, 0.095, 0.35 if k % 2 == 0 else 0.65)
                cur += 0.25
                k += 1
            for cc in _find_cues(act, "pr_merge_chime"):
                ct = _cue_time(cc, s0 + 5.0)
                _add_bell(ct, root * 2.0, 2.0, 0.14, 0.38)
                _add_bell(ct + 0.07, root * 2.9966, 2.2, 0.14, 0.62)

        elif num == 4:
            root = _act_root(act, 123.47)
            ds_cues = _find_cues(act, "tension_dip_start")
            de_cues = _find_cues(act, "tension_dip_end")
            ds = _cue_time(ds_cues[0], s0 + 2.0) if ds_cues else s0 + (s1 - s0) * 0.15
            de = _cue_time(de_cues[0], s0 + 7.0) if de_cues else s0 + (s1 - s0) * 0.40

            def _dip(abs_idx: int, _rel: int) -> float:
                t_abs = abs_idx / sr
                if t_abs < ds - 1.0 or t_abs > de + 2.0:
                    return 1.0
                if t_abs <= ds:
                    u = (t_abs - (ds - 1.0)) / 1.0
                    return 1.0 - 0.65 * (0.5 - 0.5 * math.cos(math.pi * u))
                if t_abs <= de:
                    return 0.35
                u = (t_abs - de) / 2.0
                return 0.35 + 0.65 * (0.5 - 0.5 * math.cos(math.pi * u))

            _add_pad(
                i0,
                i1,
                [root * 0.5, root, root * 1.4983, root * 1.7818],
                [0.20, 0.16, 0.13, 0.09],
                min(1.6, (s1 - s0) * 0.15),
                min(1.8, (s1 - s0) * 0.15),
                gain_fn=_dip,
            )
            ss_cues = _find_cues(act, "shimmer_sweep_start")
            se_cues = _find_cues(act, "shimmer_sweep_end")
            ss = _cue_time(ss_cues[0], s0 + 9.0) if ss_cues else s0 + (s1 - s0) * 0.45
            se = _cue_time(se_cues[0], s0 + 13.0) if se_cues else min(s1, ss + 4.0)
            dur = max(0.4, se - ss)
            for s_idx, mult in enumerate((2.0, 2.5198, 2.9966, 4.0, 4.4898)):
                _add_bell(ss + (s_idx / 5.0) * dur * 0.8, root * mult, 2.4, 0.11, 0.25 + 0.12 * s_idx)

        elif num == 5:
            root = _act_root(act, 110.0)
            _add_pad(
                i0,
                i1,
                [root, root * 1.4983, root * 2.0],
                [0.16, 0.13, 0.10],
                min(1.4, (s1 - s0) * 0.15),
                min(1.6, (s1 - s0) * 0.18),
            )
            cur = s0
            while cur < s1 - 0.1:
                _add_bell(cur, 58.0, 0.14, 0.22, 0.5)
                cur += 0.5
            for c_idx, cc in enumerate(_find_cues(act, "click_shift")):
                _add_bell(_cue_time(cc, s0 + 4.0 + c_idx * 4.0), 920.0, 0.06, 0.18, 0.42)
            for v_idx, vc in enumerate(_find_cues(act, "verify_chime")):
                _add_bell(
                    _cue_time(vc, s0 + 15.0 + v_idx * 2.5),
                    _cue_pitch(vc, 523.25 * (1.25 ** v_idx)),
                    2.6,
                    0.20,
                    0.35 + 0.1 * v_idx,
                )

        else:
            root = _act_root(act, 110.0)
            _add_pad(
                i0,
                i1,
                [root * 0.5, root, root * 1.4983, root * 2.0, root * 2.5198],
                [0.20, 0.18, 0.16, 0.13, 0.10],
                min(3.0, (s1 - s0) * 0.28),
                min(2.0, (s1 - s0) * 0.20),
            )
            final_cues = _find_cues(act, "final_chord")
            final_t = _cue_time(final_cues[0], s0 + (s1 - s0) * 0.65) if final_cues else s0 + (s1 - s0) * 0.65
            _add_bell(final_t, root * 2.0, min(5.0, max(0.5, s1 - final_t)), 0.16, 0.45)
            _add_bell(final_t + 0.06, root * 2.9966, min(5.0, max(0.5, s1 - final_t)), 0.14, 0.55)

    # One-pole low-pass + subtle tanh saturation + sanitize
    alpha = 1.0 - math.exp(-2.0 * math.pi * 4200.0 / sr)
    yl = 0.0
    yr = 0.0
    tanh_norm = math.tanh(1.10)
    fi_n = min(n_samples, max(0, int(round(norm["fade_in_sec"] * sr))))
    fo_n = min(n_samples, max(0, int(round(norm["fade_out_sec"] * sr))))

    peak = 0.0
    for i in range(n_samples):
        xl = left[i] if math.isfinite(left[i]) else 0.0
        xr = right[i] if math.isfinite(right[i]) else 0.0
        yl += alpha * (xl - yl)
        yr += alpha * (xr - yr)
        sl = math.tanh(yl * 1.10) / tanh_norm
        sr_v = math.tanh(yr * 1.10) / tanh_norm

        if fi_n > 0 and i < fi_n:
            g = 0.5 * (1.0 - math.cos(math.pi * i / fi_n))
            sl *= g
            sr_v *= g
        if fo_n > 0 and i >= n_samples - fo_n:
            x = (i - (n_samples - fo_n)) / max(1, fo_n - 1)
            g = 0.0 if i == n_samples - 1 else (0.5 * (1.0 + math.cos(math.pi * x))) * math.exp(-3.2 * x)
            sl *= g
            sr_v *= g

        left[i] = sl
        right[i] = sr_v
        a = abs(sl) if abs(sl) >= abs(sr_v) else abs(sr_v)
        if a > peak:
            peak = a

    target_amp = min(_db_to_lin(norm["target_peak_dbfs"]), norm["max_amplitude"])
    gain = (target_amp / peak) if peak > 1e-12 else 0.0
    max_amp = norm["max_amplitude"]
    out_peak = 0.0

    pcm = array.array("h", [0] * (n_samples * 2))
    for i in range(n_samples):
        sl = max(-max_amp, min(max_amp, left[i] * gain))
        sr_v = max(-max_amp, min(max_amp, right[i] * gain))
        a = abs(sl) if abs(sl) >= abs(sr_v) else abs(sr_v)
        if a > out_peak:
            out_peak = a
        pcm[i * 2] = int(round(sl * 32767.0))
        pcm[i * 2 + 1] = int(round(sr_v * 32767.0))

    return pcm, {"engine": "stdlib", "peak": round(out_peak, 5), "samples": n_samples, "sr": sr}


def _select_and_render(cue_sheet: Dict[str, Any], engine: str) -> Tuple[array.array, Dict[str, Any]]:
    if engine == "stdlib":
        return _render_stdlib(cue_sheet)
    if engine == "numpy":
        return _render_numpy(cue_sheet)
    # auto: prefer numpy/scipy when importable, otherwise fall back cleanly
    try:
        import numpy  # noqa: F401
        import scipy  # noqa: F401
    except ImportError:
        return _render_stdlib(cue_sheet)
    return _render_numpy(cue_sheet)


def _write_wav(path: Path, pcm: array.array, sr: int, channels: int = 2) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)  # 16-bit signed PCM
        wf.setframerate(sr)
        if sys.byteorder != "little":
            swapped = array.array("h", pcm)
            swapped.byteswap()
            wf.writeframes(swapped.tobytes())
        else:
            wf.writeframes(pcm.tobytes())


def _encode_mp3(wav_path: Path, mp3_path: Path, bitrate_kbps: int, sr: int, channels: int) -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg not found on PATH; cannot encode MP3 (use --no-mp3 --wav PATH).")
    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(wav_path),
        "-c:a",
        "libmp3lame",
        "-b:a",
        f"{int(bitrate_kbps)}k",
        "-ar",
        str(int(sr)),
        "-ac",
        str(int(channels)),
        str(mp3_path),
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed (exit {proc.returncode}): {proc.stderr.strip()}")


def _parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Synthesize Fractalpus demo soundtrack from cue sheet.")
    parser.add_argument(
        "--cues",
        type=str,
        default=None,
        help="Path to cue sheet JSON (default: <repo_root>/audio/timeline_cues.json).",
    )
    parser.add_argument(
        "--output",
        type=str,
        default=None,
        help="Output MP3 path (default: cue sheet mp3.output_path or public/audio/soundtrack.mp3).",
    )
    parser.add_argument(
        "--wav",
        nargs="?",
        const="__DEFAULT_WAV__",
        default=None,
        help="Save lossless 16-bit PCM stereo WAV (optional explicit path).",
    )
    parser.add_argument(
        "--no-mp3",
        action="store_true",
        help="Skip MP3 encoding via ffmpeg (requires --wav).",
    )
    parser.add_argument(
        "--engine",
        choices=("auto", "numpy", "stdlib"),
        default="auto",
        help="Synthesis engine (default: auto).",
    )
    parser.add_argument(
        "--keep-wav",
        action="store_true",
        help="Keep intermediate WAV alongside MP3 output.",
    )
    return parser.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> int:
    t0 = time.perf_counter()
    args = _parse_args(argv)
    repo_root = _repo_root()

    cues_path = Path(args.cues) if args.cues else (repo_root / "audio" / "timeline_cues.json")
    if not cues_path.is_file():
        print(f"Error: cue sheet not found: {cues_path}", file=sys.stderr)
        return 1

    want_mp3 = not args.no_mp3
    want_wav = args.wav is not None or args.keep_wav
    if not want_mp3 and args.wav is None:
        print("Error: --no-mp3 requires --wav [PATH] so an output file is produced.", file=sys.stderr)
        return 2

    cue_sheet = _load_cue_sheet(cues_path)
    mp3_cfg = cue_sheet.get("mp3") or {}
    bitrate_kbps = int(mp3_cfg.get("bitrate_kbps", DEFAULT_BITRATE_KBPS))
    channels = int(cue_sheet.get("channels", DEFAULT_CHANNELS))

    # Resolve output MP3 path
    if args.output:
        mp3_path = Path(args.output)
    else:
        rel_out = str(mp3_cfg.get("output_path", DEFAULT_OUTPUT_REL))
        p = Path(rel_out)
        mp3_path = p if p.is_absolute() else (repo_root / p)

    # Resolve WAV path (if requested or kept)
    explicit_wav_path: Optional[Path] = None
    if args.wav == "__DEFAULT_WAV__":
        explicit_wav_path = repo_root / DEFAULT_WAV_REL
    elif args.wav is not None:
        explicit_wav_path = Path(args.wav)
    elif args.keep_wav:
        explicit_wav_path = mp3_path.with_suffix(".wav")

    pcm, meta = _select_and_render(cue_sheet, args.engine)
    sr = int(meta["sr"])

    temp_wav: Optional[Path] = None
    outputs: Dict[str, str] = {}
    try:
        if explicit_wav_path is not None:
            _write_wav(explicit_wav_path, pcm, sr, channels)
            outputs["wav"] = str(explicit_wav_path)
            wav_for_ffmpeg = explicit_wav_path
        elif want_mp3:
            mp3_path.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp_name = tempfile.mkstemp(prefix="fractalpus_synth_", suffix=".wav")
            import os

            os.close(fd)
            temp_wav = Path(tmp_name)
            _write_wav(temp_wav, pcm, sr, channels)
            wav_for_ffmpeg = temp_wav
        else:
            wav_for_ffmpeg = None

        if want_mp3 and wav_for_ffmpeg is not None:
            _encode_mp3(wav_for_ffmpeg, mp3_path, bitrate_kbps, sr, channels)
            outputs["mp3"] = str(mp3_path)
    finally:
        if temp_wav is not None and temp_wav.exists():
            try:
                temp_wav.unlink()
            except OSError:
                pass

    elapsed = time.perf_counter() - t0
    summary = {
        "engine": meta["engine"],
        "duration_sec": float(cue_sheet.get("duration_sec", 0.0)),
        "sample_rate": sr,
        "channels": channels,
        "peak": meta["peak"],
        "runtime_sec": round(elapsed, 3),
        "outputs": outputs,
    }
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
