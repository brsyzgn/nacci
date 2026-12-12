#!/usr/bin/env python3
"""
Turn a stone photographed on a flat chroma-key background into the two
transparent WebP assets the site uses:

  public/images/gems/<id>-master.webp   detail card  (1024 x 1024)
  public/images/gems/<id>.webp          orbit        (768 x 768)

Usage:  python3 scripts/gem-key.py <source.jpg> <asset-id> <green|magenta>

Only background pixels that are CONNECTED to the image border are removed, so
colour inside the stone (spectral fire, a green emerald, ...) is never touched.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "images" / "gems"
MASTER, ORBIT, FILL = 1024, 768, 0.90  # stone occupies at most 90 % of the canvas


def key_strength(rgb: np.ndarray, bg: str) -> np.ndarray:
    r, g, b = (rgb[..., i].astype(np.float32) for i in range(3))
    if bg == "green":
        return g - np.maximum(r, b)
    return np.minimum(r, b) - g  # magenta


def despill(rgb: np.ndarray, bg: str) -> np.ndarray:
    out = rgb.astype(np.float32)
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    if bg == "green":
        out[..., 1] = np.minimum(g, np.maximum(r, b))
    else:
        out[..., 0] = np.minimum(r, g)
        out[..., 2] = np.minimum(b, g)
    return out


def main(src: str, asset_id: str, bg: str) -> None:
    rgb = np.array(Image.open(src).convert("RGB"))
    k = key_strength(rgb, bg)

    # 1. background = strongly keyed pixels connected to the border.
    cand = (k > 45).astype(np.uint8)
    n, labels = cv2.connectedComponents(cand, connectivity=4)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bgmask = np.isin(labels, [i for i in border if i != 0])

    # 2. soft alpha only in a thin band around the stone's edge.
    soft = np.clip(1.0 - (k - 15.0) / 85.0, 0.0, 1.0)
    band = cv2.dilate(bgmask.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    alpha = np.where(bgmask, 0.0, np.where(band, soft, 1.0)).astype(np.float32)
    # tighten by ~1 px to drop the light halo left by anti-aliasing against the key colour
    alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8))
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.7)

    # 3. despill green/magenta contamination, edge zone only.
    clean = np.where(band[..., None], despill(rgb, bg), rgb.astype(np.float32))

    rgba = np.dstack([np.clip(clean, 0, 255), alpha * 255.0]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")

    # 4. centre on a square canvas, scale down only if the stone is too large.
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    crop = im.crop((x0, y0, x1, y1))
    scale = min(1.0, FILL * MASTER / max(crop.size))
    if scale < 1.0:
        crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (MASTER, MASTER), (0, 0, 0, 0))
    canvas.paste(crop, ((MASTER - crop.width) // 2, (MASTER - crop.height) // 2), crop)

    canvas.save(OUT / f"{asset_id}-master.webp", "WEBP", quality=95, method=6, exact=True)
    canvas.resize((ORBIT, ORBIT), Image.LANCZOS).save(OUT / f"{asset_id}.webp", "WEBP", quality=92, method=6, exact=True)
    print(f"{asset_id}: stone {crop.size[0]}x{crop.size[1]} -> {MASTER}px master + {ORBIT}px orbit")


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[3] not in ("green", "magenta"):
        sys.exit(__doc__)
    main(*sys.argv[1:])
