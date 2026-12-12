#!/usr/bin/env python3
"""
Premium pass for the gemstone artwork.

  source (1024 px, flat chroma-key background)
    -> Real-ESRGAN x4 (tiled)  -> 2048 px (supersampled down from 4096)
    -> chroma key (see gem-key.py)
    -> brightness / local contrast / vibrance / unsharp mask
    -> public/images/gems/<id>-master.webp (2048)  +  <id>.webp (768 orbit)

Run with a venv that has torch + spandrel + opencv + pillow + numpy:
  python scripts/gem-enhance.py <source.jpg> <asset-id> <green|magenta> <diamond|colour>
Model weights: RealESRGAN_x4plus.pth (path in MODEL below).
"""
import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image
from spandrel import ImageModelDescriptor, ModelLoader

MODEL = "/tmp/models/RealESRGAN_x4plus.pth"
OUT = Path(__file__).resolve().parent.parent / "public" / "images" / "gems"
MASTER, ORBIT, FILL = 2048, 768, 0.90

# reuse the border-connected chroma key from gem-key.py
_spec = importlib.util.spec_from_file_location("gem_key", Path(__file__).with_name("gem-key.py"))
gk = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gk)

PROFILE = {
    # gamma < 1 brightens; sat/vibrance lifts spectral fire; clahe = local contrast; sharp = unsharp amount
    "diamond": dict(gamma=0.86, clahe=2.2, sat=1.28, sharp=0.9, white=1.04),
    "colour": dict(gamma=0.80, clahe=2.0, sat=1.18, sharp=0.8, white=1.00),
    # deep reds / blues: keep the body colour saturated, only add clarity (heavy gamma/CLAHE washes them out)
    "deep": dict(gamma=0.95, clahe=1.1, sat=1.15, sharp=0.9, white=1.00),
    # yellow: brighter canary, no muddy mustard
    "bright": dict(gamma=0.78, clahe=1.2, sat=1.05, sharp=0.8, white=1.10),
}


def upscale(img: Image.Image) -> Image.Image:
    m = ModelLoader().load_from_file(MODEL)
    assert isinstance(m, ImageModelDescriptor)
    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    m.to(dev).eval()
    x = torch.from_numpy(np.array(img.convert("RGB"))).float().div(255).permute(2, 0, 1)[None].to(dev)
    _, _, H, W = x.shape
    T, P, s = 256, 16, 4
    out = torch.zeros(1, 3, H * s, W * s)
    with torch.no_grad():
        for y in range(0, H, T):
            for xx in range(0, W, T):
                y0, x0 = max(y - P, 0), max(xx - P, 0)
                y1, x1 = min(y + T + P, H), min(xx + T + P, W)
                o = m(x[:, :, y0:y1, x0:x1]).cpu()
                h, w = min(T, H - y) * s, min(T, W - xx) * s
                oy, ox = (y - y0) * s, (xx - x0) * s
                out[:, :, y * s : y * s + h, xx * s : xx * s + w] = o[:, :, oy : oy + h, ox : ox + w]
    a = (out[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255).astype(np.uint8)
    return Image.fromarray(a).resize((MASTER, MASTER), Image.LANCZOS)


def enhance(rgb: np.ndarray, p: dict) -> np.ndarray:
    f = rgb.astype(np.float32) / 255.0
    f = np.clip(f * p["white"], 0, 1) ** p["gamma"]  # lift mids / shadows, keep highlights
    lab = cv2.cvtColor((f * 255).astype(np.uint8), cv2.COLOR_RGB2LAB)
    L = cv2.createCLAHE(clipLimit=p["clahe"], tileGridSize=(8, 8)).apply(lab[..., 0])
    lab[..., 0] = L
    f = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32) / 255.0
    hsv = cv2.cvtColor((f * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * p["sat"], 0, 255)
    f = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32) / 255.0
    blur = cv2.GaussianBlur(f, (0, 0), 1.6)
    f = np.clip(f + p["sharp"] * (f - blur), 0, 1)  # unsharp mask
    return (f * 255).astype(np.uint8)


def main(src: str, asset_id: str, bg: str, kind: str) -> None:
    big = upscale(Image.open(src))
    rgb = np.array(big)
    k = gk.key_strength(rgb, bg)

    cand = (k > 45).astype(np.uint8)
    _, labels = cv2.connectedComponents(cand, connectivity=4)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bgmask = np.isin(labels, [i for i in border if i != 0])

    soft = np.clip(1.0 - (k - 15.0) / 85.0, 0.0, 1.0)
    band = cv2.dilate(bgmask.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0
    alpha = np.where(bgmask, 0.0, np.where(band, soft, 1.0)).astype(np.float32)
    alpha = cv2.erode(alpha, np.ones((5, 5), np.uint8))
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)

    clean = np.where(band[..., None], gk.despill(rgb, bg), rgb.astype(np.float32))
    clean = enhance(np.clip(clean, 0, 255).astype(np.uint8), PROFILE[kind])

    im = Image.fromarray(np.dstack([clean, (alpha * 255).astype(np.uint8)]))
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    crop = im.crop((x0, y0, x1, y1))
    scale = min(1.0, FILL * MASTER / max(crop.size))
    if scale < 1.0:
        crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (MASTER, MASTER), (0, 0, 0, 0))
    canvas.paste(crop, ((MASTER - crop.width) // 2, (MASTER - crop.height) // 2), crop)

    canvas.save(OUT / f"{asset_id}-master.webp", "WEBP", quality=92, method=6, exact=True)
    canvas.resize((ORBIT, ORBIT), Image.LANCZOS).save(OUT / f"{asset_id}.webp", "WEBP", quality=92, method=6, exact=True)
    print(f"{asset_id}: done ({crop.size[0]}x{crop.size[1]} stone on {MASTER}px)", flush=True)


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
