#!/usr/bin/env python3
"""Build construction-flow.mp4 and 96 WebP scroll-scrub frames from the 4 stage images.

Normalizes public/assets/stage-01..stage-04 to 1280x720 cover-fit, synthesizes a
silky 6-second 16fps transition video via ffmpeg xfade + continuous zoompan,
and extracts public/frames/construction/frame_001.webp .. frame_096.webp.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "public" / "assets"
VIDEO_PATH = ROOT / "public" / "videos" / "construction-flow.mp4"
FRAMES_DIR = ROOT / "public" / "frames" / "construction"
MANIFEST_PATH = ASSETS_DIR / "manifest.json"

STAGE_FILES = [
    "stage-01-foundation.jpg",
    "stage-02-rebar-frame.jpg",
    "stage-03-concrete-shell.jpg",
    "stage-04-finished-lotus.jpg",
]

WIDTH = 1280
HEIGHT = 720
FPS = 16
CLIP_FRAMES = 33       # 2.0625s per stage
XFADE_FRAMES = 12      # 0.75s dissolve between consecutive stages
EXPECTED_FRAMES = 96   # 4 * 33 - 3 * 12 = 96 frames (6.00s @ 16fps)


def run_ffmpeg(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr or proc.stdout)
        raise RuntimeError(f"ffmpeg failed with exit code {proc.returncode}")


def normalize_stages(temp_dir: Path) -> list[Path]:
    normalized: list[Path] = []
    for idx, filename in enumerate(STAGE_FILES, start=1):
        src = ASSETS_DIR / filename
        if not src.exists():
            raise FileNotFoundError(f"Missing required stage image: {src}")
        out = temp_dir / f"norm_{idx:02d}.png"
        with Image.open(src) as img:
            rgb = ImageOps.exif_transpose(img).convert("RGB")
            fitted = ImageOps.fit(
                rgb,
                (WIDTH * 2, HEIGHT * 2),  # 2x supersample for jitter-free zoompan
                method=Image.Resampling.LANCZOS,
                centering=(0.5, 0.5),
            )
            fitted.save(out, format="PNG")
        normalized.append(out)
    return normalized


def build_video(normalized_imgs: list[Path], out_video: Path) -> None:
    out_video.parent.mkdir(parents=True, exist_ok=True)

    # Continuous gentle dolly-in zoom across the 4 clips so crossfades feel unbroken
    step_frames = CLIP_FRAMES - XFADE_FRAMES  # 21 frames between clip starts
    zoom_rate = 0.00075  # ~7.2% total smooth zoom over 96 frames

    inputs: list[str] = []
    filter_parts: list[str] = []

    for i, img_path in enumerate(normalized_imgs):
        inputs.extend(["-loop", "1", "-t", f"{CLIP_FRAMES / FPS:.6f}", "-i", str(img_path)])
        z0 = 1.0 + i * step_frames * zoom_rate
        filter_parts.append(
            f"[{i}:v]"
            f"zoompan=z='{z0:.6f}+{zoom_rate:.6f}*on'"
            f":x='iw/2-(iw/zoom/2)'"
            f":y='ih/2-(ih/zoom/2)'"
            f":d={CLIP_FRAMES}:s={WIDTH}x{HEIGHT}:fps={FPS},"
            f"format=yuv420p,setsar=1[v{i}]"
        )

    fade_dur = XFADE_FRAMES / FPS
    off1 = (CLIP_FRAMES - XFADE_FRAMES) / FPS
    off2 = (2 * CLIP_FRAMES - 2 * XFADE_FRAMES) / FPS
    off3 = (3 * CLIP_FRAMES - 3 * XFADE_FRAMES) / FPS

    filter_parts.append(
        f"[v0][v1]xfade=transition=fade:duration={fade_dur:.6f}:offset={off1:.6f}[x1]"
    )
    filter_parts.append(
        f"[x1][v2]xfade=transition=fade:duration={fade_dur:.6f}:offset={off2:.6f}[x2]"
    )
    filter_parts.append(
        f"[x2][v3]xfade=transition=fade:duration={fade_dur:.6f}:offset={off3:.6f},"
        f"trim=end_frame={EXPECTED_FRAMES},setpts=PTS-STARTPTS[vout]"
    )

    filter_complex = ";".join(filter_parts)

    cmd = [
        "ffmpeg",
        "-y",
        *inputs,
        "-filter_complex",
        filter_complex,
        "-map",
        "[vout]",
        "-r",
        str(FPS),
        "-frames:v",
        str(EXPECTED_FRAMES),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(out_video),
    ]
    run_ffmpeg(cmd)


def extract_webp_frames(video_path: Path, frames_dir: Path, quality: int = 82) -> int:
    frames_dir.mkdir(parents=True, exist_ok=True)
    for stale in frames_dir.glob("frame_*.webp"):
        stale.unlink()

    pattern = str(frames_dir / "frame_%03d.webp")
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vf",
        f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,crop={WIDTH}:{HEIGHT}",
        "-c:v",
        "libwebp",
        "-quality",
        str(quality),
        "-compression_level",
        "4",
        "-start_number",
        "1",
        pattern,
    ]
    run_ffmpeg(cmd)
    frames = sorted(frames_dir.glob("frame_*.webp"))
    return len(frames)


def sync_manifest(frame_count: int) -> None:
    if not MANIFEST_PATH.exists():
        return
    data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    data["constructionFrameCount"] = frame_count
    if isinstance(data.get("construction"), dict):
        data["construction"]["frameCount"] = frame_count
    MANIFEST_PATH.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build construction transition video & WebP frames.")
    parser.add_argument("--quality", type=int, default=82, help="WebP quality (default: 82)")
    args = parser.parse_args()

    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg not found on PATH")

    with tempfile.TemporaryDirectory(prefix="atelier_padma_frames_") as tmp:
        tmp_path = Path(tmp)
        print("1/3 Normalizing 4 construction stages to 1280x720 (2x supersampled)...")
        norm_imgs = normalize_stages(tmp_path)

        print(f"2/3 Synthesizing {VIDEO_PATH.relative_to(ROOT)} (6.0s @ {FPS}fps)...")
        build_video(norm_imgs, VIDEO_PATH)

        print(f"3/3 Extracting WebP frames (quality={args.quality}) to {FRAMES_DIR.relative_to(ROOT)}...")
        count = extract_webp_frames(VIDEO_PATH, FRAMES_DIR, quality=args.quality)

    sync_manifest(count)
    print(f"Done: {VIDEO_PATH} ({VIDEO_PATH.stat().st_size:,} bytes), {count} WebP frames extracted.")
    if count != EXPECTED_FRAMES:
        print(f"Warning: expected {EXPECTED_FRAMES} frames, got {count}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
