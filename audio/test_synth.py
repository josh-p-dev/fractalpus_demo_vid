"""Stdlib-only test suite for audio/timeline_cues.json and public/audio/soundtrack.mp3.

Run from any working directory with:
    python -m unittest audio/test_synth.py -v
"""

from __future__ import annotations

import json
import math
import os
import shutil
import struct
import subprocess
import tempfile
import unittest
import wave
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CUES_PATH = REPO_ROOT / "audio" / "timeline_cues.json"
MP3_PATH = REPO_ROOT / "public" / "audio" / "soundtrack.mp3"

REQUIRED_TOP_LEVEL_FIELDS = (
    "schema_version",
    "title",
    "fps",
    "duration_sec",
    "total_frames",
    "sample_rate",
    "channels",
    "normalization",
    "mp3",
    "acts",
)

EXPECTED_ACT_TIME_BOUNDARIES = (
    (0.0, 25.0),
    (25.0, 55.0),
    (55.0, 85.0),
    (85.0, 110.0),
    (110.0, 135.0),
    (135.0, 155.0),
)

EXPECTED_ACT_FRAME_BOUNDARIES = (
    (0, 1499),
    (1500, 3299),
    (3300, 5099),
    (5100, 6599),
    (6600, 8099),
    (8100, 9299),
)

REQUIRED_CUE_TIMESTAMPS = frozenset(
    {
        0.0,
        15.0,
        23.0,
        25.0,
        27.0,
        31.0,
        35.0,
        40.0,
        46.0,
        64.0,
        71.0,
        77.0,
        82.0,
        87.0,
        92.0,
        94.0,
        98.0,
        114.0,
        118.0,
        122.0,
        125.0,
        127.5,
        130.0,
        132.5,
        135.0,
        147.0,
        148.0,
        152.0,
    }
)


def _is_non_empty_str(value: object) -> bool:
    return isinstance(value, str) and len(value.strip()) > 0


def _is_real_number(value: object) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
    )


def _rms(sum_sq: float, count: int) -> float:
    if count <= 0:
        return 0.0
    return math.sqrt(sum_sq / count)


class TestTimelineCuesSchema(unittest.TestCase):
    """Validates the frozen schema and timing contract of audio/timeline_cues.json."""

    @classmethod
    def setUpClass(cls) -> None:
        if not CUES_PATH.is_file():
            raise AssertionError(f"Missing timeline cues file: {CUES_PATH}")
        with CUES_PATH.open("r", encoding="utf-8") as fh:
            cls.data = json.load(fh)
        if not isinstance(cls.data, dict):
            raise AssertionError("timeline_cues.json root must be a JSON object")

    def test_required_top_level_fields(self) -> None:
        for field in REQUIRED_TOP_LEVEL_FIELDS:
            self.assertIn(field, self.data, f"Missing top-level field: {field}")
        self.assertTrue(_is_non_empty_str(self.data["schema_version"]))
        self.assertTrue(_is_non_empty_str(self.data["title"]))

    def test_exact_timing_and_format_values(self) -> None:
        self.assertEqual(self.data["fps"], 60)
        self.assertEqual(self.data["duration_sec"], 155.0)
        self.assertEqual(self.data["total_frames"], 9300)
        self.assertEqual(self.data["sample_rate"], 48000)
        self.assertEqual(self.data["channels"], 2)

    def test_normalization_metadata(self) -> None:
        norm = self.data["normalization"]
        self.assertIsInstance(norm, dict)
        self.assertLessEqual(norm["max_amplitude"], 0.85)
        self.assertEqual(norm["target_peak_dbfs"], -1.5)
        self.assertEqual(norm["fade_in_sec"], 0.5)
        self.assertEqual(norm["fade_out_sec"], 3.0)

    def test_mp3_metadata(self) -> None:
        mp3 = self.data["mp3"]
        self.assertIsInstance(mp3, dict)
        self.assertEqual(mp3["output_path"], "public/audio/soundtrack.mp3")
        self.assertEqual(mp3["bitrate_kbps"], 320)

    def test_acts_count_and_boundaries(self) -> None:
        acts = self.data["acts"]
        self.assertIsInstance(acts, list)
        self.assertEqual(len(acts), 6)

        for idx, act in enumerate(acts):
            expected_num = idx + 1
            expected_id = f"act{expected_num}"
            exp_start_s, exp_end_s = EXPECTED_ACT_TIME_BOUNDARIES[idx]
            exp_start_f, exp_end_f = EXPECTED_ACT_FRAME_BOUNDARIES[idx]

            self.assertEqual(act.get("id"), expected_id)
            self.assertEqual(act.get("number"), expected_num)
            self.assertEqual(act.get("start_sec"), exp_start_s)
            self.assertEqual(act.get("end_sec"), exp_end_s)
            self.assertEqual(act.get("start_frame"), exp_start_f)
            self.assertEqual(act.get("end_frame"), exp_end_f)

            if idx > 0:
                prev_act = acts[idx - 1]
                self.assertEqual(prev_act["end_sec"], act["start_sec"])
                self.assertEqual(prev_act["end_frame"] + 1, act["start_frame"])

    def test_act_required_fields(self) -> None:
        for act in self.data["acts"]:
            act_id = act.get("id", "<unknown>")
            self.assertTrue(_is_non_empty_str(act.get("id")), f"{act_id}: empty id")
            self.assertTrue(_is_non_empty_str(act.get("name")), f"{act_id}: empty name")
            self.assertTrue(_is_non_empty_str(act.get("mood")), f"{act_id}: empty mood")
            root_hz = act.get("root_hz")
            self.assertTrue(
                _is_real_number(root_hz) and root_hz > 0,
                f"{act_id}: root_hz must be a finite number > 0, got {root_hz!r}",
            )
            cues = act.get("cues")
            self.assertIsInstance(cues, list, f"{act_id}: cues must be a list")
            self.assertGreater(len(cues), 0, f"{act_id}: cues must be non-empty")

    def test_cues_fields_and_required_timestamps(self) -> None:
        fps = self.data["fps"]
        seen_timestamps: set[float] = set()

        for act in self.data["acts"]:
            act_id = act["id"]
            start_sec = act["start_sec"]
            end_sec = act["end_sec"]

            for cue in act["cues"]:
                self.assertIsInstance(cue, dict, f"{act_id}: cue must be an object")
                t = cue.get("time_sec")
                self.assertTrue(
                    _is_real_number(t),
                    f"{act_id}: invalid cue time_sec {t!r}",
                )
                self.assertGreaterEqual(
                    t,
                    start_sec,
                    f"{act_id}: cue {t}s before act start {start_sec}s",
                )
                self.assertLess(
                    t,
                    end_sec,
                    f"{act_id}: cue {t}s not strictly before act end {end_sec}s",
                )
                expected_frame = int(round(t * fps))
                self.assertEqual(
                    cue.get("frame"),
                    expected_frame,
                    f"{act_id}: cue at {t}s has frame {cue.get('frame')}, expected {expected_frame}",
                )
                self.assertTrue(
                    _is_non_empty_str(cue.get("type")),
                    f"{act_id}: cue at {t}s has empty type",
                )
                self.assertTrue(
                    _is_non_empty_str(cue.get("label")),
                    f"{act_id}: cue at {t}s has empty label",
                )
                seen_timestamps.add(float(t))

        self.assertEqual(
            seen_timestamps,
            REQUIRED_CUE_TIMESTAMPS,
            (
                f"Cue timestamps mismatch. "
                f"Missing: {sorted(REQUIRED_CUE_TIMESTAMPS - seen_timestamps)}; "
                f"Unexpected: {sorted(seen_timestamps - REQUIRED_CUE_TIMESTAMPS)}"
            ),
        )


class TestGeneratedSoundtrackAudio(unittest.TestCase):
    """Validates the generated public/audio/soundtrack.mp3 using ffprobe and ffmpeg."""

    probe_info: dict
    audio_stats: dict

    @classmethod
    def setUpClass(cls) -> None:
        if not MP3_PATH.is_file():
            if os.environ.get("W1B_REQUIRE_AUDIO") == "1":
                raise AssertionError(
                    f"Required audio file missing: {MP3_PATH} (W1B_REQUIRE_AUDIO=1)"
                )
            raise unittest.SkipTest(
                "public/audio/soundtrack.mp3 not yet generated (set W1B_REQUIRE_AUDIO=1 to require)"
            )

        ffprobe = shutil.which("ffprobe")
        if not ffprobe:
            raise AssertionError("ffprobe not found on PATH; required to inspect soundtrack MP3")

        ffmpeg = shutil.which("ffmpeg")
        if not ffmpeg:
            raise AssertionError("ffmpeg not found on PATH; required to decode soundtrack MP3")

        probe_cmd = [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "stream=sample_rate,channels,codec_name,bit_rate",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(MP3_PATH),
        ]
        probe_res = subprocess.run(probe_cmd, capture_output=True, text=True, check=False)
        if probe_res.returncode != 0:
            raise AssertionError(
                f"ffprobe failed (exit {probe_res.returncode}): {probe_res.stderr.strip()}"
            )
        cls.probe_info = json.loads(probe_res.stdout)

        with tempfile.TemporaryDirectory(prefix="w1b_soundtrack_") as tmpdir:
            wav_path = Path(tmpdir) / "decoded.wav"
            decode_cmd = [
                ffmpeg,
                "-y",
                "-v",
                "error",
                "-i",
                str(MP3_PATH),
                "-f",
                "wav",
                "-acodec",
                "pcm_s16le",
                str(wav_path),
            ]
            decode_res = subprocess.run(decode_cmd, capture_output=True, text=True, check=False)
            if decode_res.returncode != 0:
                raise AssertionError(
                    f"ffmpeg decode failed (exit {decode_res.returncode}): {decode_res.stderr.strip()}"
                )
            cls.audio_stats = cls._analyze_wav(wav_path)

    @staticmethod
    def _analyze_wav(wav_path: Path) -> dict:
        scale = 1.0 / 32768.0
        with wave.open(str(wav_path), "rb") as wf:
            channels = wf.getnchannels()
            sampwidth = wf.getsampwidth()
            sample_rate = wf.getframerate()
            n_frames = wf.getnframes()
            if channels != 2:
                raise AssertionError(f"Expected 2 channels in decoded WAV, got {channels}")
            if sampwidth != 2:
                raise AssertionError(f"Expected 16-bit PCM WAV (sampwidth=2), got {sampwidth}")

            raw = wf.readframes(n_frames)

        total_samples = len(raw) // 2
        expected_samples = n_frames * channels
        if total_samples != expected_samples:
            raise AssertionError(
                f"Decoded WAV sample count mismatch: got {total_samples}, expected {expected_samples}"
            )

        samples = struct.unpack(f"<{total_samples}h", raw)

        non_finite = 0
        peak = 0.0
        left_sq = 0.0
        right_sq = 0.0

        # Per-act sample accumulators (interleaved stereo, frame index in [0, n_frames))
        act_bounds = [
            (int(round(start * sample_rate)), min(int(round(end * sample_rate)), n_frames))
            for start, end in EXPECTED_ACT_TIME_BOUNDARIES
        ]
        act_sq = [0.0] * len(act_bounds)
        act_cnt = [0] * len(act_bounds)

        act6_early_start = int(round(135.0 * sample_rate))
        act6_early_end = min(int(round(150.0 * sample_rate)), n_frames)
        act6_early_sq = 0.0
        act6_early_cnt = 0

        final_tail_frames = int(round(0.5 * sample_rate))
        final_tail_start = max(0, n_frames - final_tail_frames)
        final_tail_sq = 0.0
        final_tail_cnt = 0

        def accumulate_range(start_f: int, end_f: int) -> tuple[float, int]:
            if start_f >= end_f:
                return 0.0, 0
            s_idx = start_f * 2
            e_idx = end_f * 2
            sq = 0.0
            for v in samples[s_idx:e_idx]:
                nv = v * scale
                sq += nv * nv
            return sq, (e_idx - s_idx)

        # Single pass for left/right RMS, peak, and finiteness
        for i in range(0, total_samples, 2):
            lv = samples[i] * scale
            rv = samples[i + 1] * scale
            if not (math.isfinite(lv) and math.isfinite(rv)):
                non_finite += 1
                continue
            al = abs(lv)
            ar = abs(rv)
            if al > peak:
                peak = al
            if ar > peak:
                peak = ar
            left_sq += lv * lv
            right_sq += rv * rv

        for idx, (sf, ef) in enumerate(act_bounds):
            act_sq[idx], act_cnt[idx] = accumulate_range(sf, ef)

        act6_early_sq, act6_early_cnt = accumulate_range(act6_early_start, act6_early_end)
        final_tail_sq, final_tail_cnt = accumulate_range(final_tail_start, n_frames)

        return {
            "sample_rate": sample_rate,
            "channels": channels,
            "n_frames": n_frames,
            "non_finite": non_finite,
            "peak": peak,
            "left_rms": _rms(left_sq, n_frames),
            "right_rms": _rms(right_sq, n_frames),
            "act_rms": [_rms(act_sq[i], act_cnt[i]) for i in range(len(act_bounds))],
            "act6_early_rms": _rms(act6_early_sq, act6_early_cnt),
            "final_0_5s_rms": _rms(final_tail_sq, final_tail_cnt),
        }

    def test_mp3_stream_and_duration_metadata(self) -> None:
        streams = self.probe_info.get("streams", [])
        self.assertGreater(len(streams), 0, "ffprobe returned no streams")
        stream = streams[0]

        self.assertEqual(int(stream["channels"]), 2, "MP3 must be stereo (2 channels)")
        self.assertEqual(int(stream["sample_rate"]), 48000, "MP3 sample rate must be 48000 Hz")

        duration = float(self.probe_info["format"]["duration"])
        self.assertAlmostEqual(
            duration,
            155.0,
            delta=0.15,
            msg=f"Expected MP3 duration 155.0s +/- 0.15s, got {duration:.3f}s",
        )

    def test_no_non_finite_samples(self) -> None:
        self.assertEqual(
            self.audio_stats["non_finite"],
            0,
            f"Found {self.audio_stats['non_finite']} NaN/Inf samples",
        )

    def test_stereo_channel_balance(self) -> None:
        self.assertGreater(
            self.audio_stats["left_rms"],
            0.005,
            f"Left channel too quiet/dead: RMS={self.audio_stats['left_rms']:.6f}",
        )
        self.assertGreater(
            self.audio_stats["right_rms"],
            0.005,
            f"Right channel too quiet/dead: RMS={self.audio_stats['right_rms']:.6f}",
        )

    def test_all_acts_non_silent(self) -> None:
        for idx, rms in enumerate(self.audio_stats["act_rms"], start=1):
            self.assertGreater(
                rms,
                0.005,
                f"Act {idx} is silent or too quiet: RMS={rms:.6f}",
            )

    def test_no_clipping(self) -> None:
        self.assertLess(
            self.audio_stats["peak"],
            0.98,
            f"Peak amplitude too high (clipping risk): {self.audio_stats['peak']:.6f}",
        )

    def test_final_fade_to_near_silence(self) -> None:
        tail_rms = self.audio_stats["final_0_5s_rms"]
        act6_early_rms = self.audio_stats["act6_early_rms"]
        self.assertLess(
            tail_rms,
            0.01,
            f"Final 0.5s RMS not near silence: {tail_rms:.6f}",
        )
        self.assertLess(
            tail_rms,
            0.15 * act6_early_rms,
            (
                f"Final 0.5s RMS ({tail_rms:.6f}) is not < 15% of "
                f"Act 6 early RMS ({act6_early_rms:.6f})"
            ),
        )


if __name__ == "__main__":
    unittest.main()
