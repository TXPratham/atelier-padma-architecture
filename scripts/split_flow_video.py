#!/usr/bin/env python3
"""Split any external Google Gemini Flow (or custom) .mp4 video into scroll-scrub WebP frames.

Usage:
  python scripts/split_flow_video.py path/to/flow-video.mp4
  python scripts/split_flow_video.py path/to/flow-video.mp4 --frames 96 --quality 82 --copy-video
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT_DIR = ROOT / "public" / "frames" / "construction"
DEFAULT_VIDEO_DEST = ROOT / "public" / "videos" / "construction-flow.mp4"
DEFAULT_MANIFEST = ROOT / "public" / "assets" / "manifest.json"


def probe_duration(video_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(video_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0 or not proc.stdout.strip():
        raise RuntimeError(f"ffprobe could not read duration of {video_path}: {proc.stderr}")
    return float(proc.stdout.strip())


def split_video(
    video_path: Path,
    out_dir: Path,
    target_frames: int | None,
    fps: float | None,
    width: int,
    height: int,
    quality: int,
) -> int:
    if not video_path.exists():
        raise FileNotFoundError(f"Input video not found: {video_path}")
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg is not installed or not on PATH")

    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("frame_*.webp"):
        stale.unlink()

    if fps is None:
        duration = probe_duration(video_path)
        n_frames = target_frames or 96
        fps = max(1.0, n_frames / max(duration, 0.1))

    vf = (
        f"fps={fps:.6f},"
        f"scale={width}:{height}:force_original_aspect_ratio=increase,"
        f"crop={width}:{height}"
    )

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vf",
        vf,
    ]
    if target_frames:
        cmd.extend(["-frames:v", str(target_frames)])
    cmd.extend(
        [
            "-c:v",
            "libwebp",
            "-quality",
            str(quality),
            "-compression_level",
            "4",
            "-start_number",
            "1",
            str(out_dir / "frame_%03d.webp"),
        ]
    )

    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr or proc.stdout)
        raise RuntimeError(f"ffmpeg exited with code {proc.returncode}")

    return len(sorted(out_dir.glob("frame_*.webp")))


def update_manifest(manifest_path: Path, frame_count: int) -> None:
    if not manifest_path.exists():
        return
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    data["constructionFrameCount"] = frame_count
    if isinstance(data.get("construction"), dict):
        data["construction"]["frameCount"] = frame_count
    manifest_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Split an external Flow .mp4 video into public/frames/construction/frame_###.webp"
    )
    parser.add_argument("video", type=Path, help="Path to source .mp4 video (e.g. from Google Gemini Flow)")
    parser.add_argument("--frames", type=int, default=96, help="Target total frames (default: 96; set 0 with --fps)")
    parser.add_argument("--fps", type=float, default=None, help="Explicit FPS override instead of auto-fitting --frames")
    parser.add_argument("--width", type=int, default=1280, help="Output frame width (default: 1280)")
    parser.add_argument("--height", type=int, default=720, help="Output frame height (default: 720)")
    parser.add_argument("--quality", type=int, default=82, help="WebP quality 0-100 (default: 82)")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output frame directory")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST, help="Manifest JSON to update")
    parser.add_argument(
        "--copy-video",
        action="store_true",
        help="Also copy the source video to public/videos/construction-flow.mp4",
    )
    args = parser.parse_args()

    target_frames = args.frames if args.frames and args.frames > 0 else None
    count = split_video(
        video_path=args.video.resolve(),
        out_dir=args.out_dir.resolve(),
        target_frames=target_frames,
        fps=args.fps,
        width=args.width,
        height=args.height,
        quality=args.quality,
    )

    if args.copy_video:
        DEFAULT_VIDEO_DEST.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(args.video.resolve(), DEFAULT_VIDEO_DEST)

    update_manifest(args.manifest.resolve(), count)
    print(f"Extracted {count} WebP frames into {args.out_dir} and updated {args.manifest}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
