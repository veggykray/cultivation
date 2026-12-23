#!/usr/bin/env python3
"""Turn the filthy 1970s paper textures into UV-blacklight plates.

Light-mode stains (tea rings, blood, fingerprints, grime) become fluorescent
organic residue: pale icy cores, blue-violet bloom, uneven intensity.
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
TEX = ROOT / "assets" / "textures"


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255.0


def save_jpg(arr: np.ndarray, path: Path, quality: int = 90) -> None:
    img = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), "RGB")
    img.save(path, "JPEG", quality=quality, optimize=True, progressive=True)


def save_png(arr: np.ndarray, path: Path) -> None:
    img = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), "RGBA")
    img.save(path, "PNG", optimize=True)


def blur(mask: np.ndarray, radius: float) -> np.ndarray:
    im = Image.fromarray(np.clip(mask * 255.0, 0, 255).astype(np.uint8), "L")
    im = im.filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(im, dtype=np.float32) / 255.0


def luminance(rgb: np.ndarray) -> np.ndarray:
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def stain_mask(rgb: np.ndarray) -> np.ndarray:
    """Detect tea rings, blood, ink, fingerprints and water blotches."""
    lum = luminance(rgb)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = np.where(mx > 1e-5, (mx - mn) / np.maximum(mx, 1e-5), 0.0)
    paper = np.clip((lum - 0.42) / 0.38, 0.0, 1.0)
    dark = np.clip((0.62 - lum) / 0.42, 0.0, 1.0)
    brown = np.clip((r - b) * 1.6, 0.0, 1.0) * np.clip((0.78 - lum) / 0.4, 0.0, 1.0)
    blood = np.clip((r - g) * 2.4, 0.0, 1.0) * np.clip((r - b) * 1.8, 0.0, 1.0)
    grey = sat * 0.35 + (1.0 - sat) * np.clip((0.55 - lum) / 0.4, 0.0, 1.0)
    stain = np.clip(dark * 0.72 + brown * 0.55 + blood * 0.95 + grey * 0.28, 0.0, 1.0)
    stain *= 1.0 - paper * 0.55
    local = blur(lum, 7.0)
    ring = np.clip((local - lum) * 3.4, 0.0, 1.0)
    stain = np.clip(stain + ring * 0.55, 0.0, 1.0)
    return blur(np.clip(stain, 0.0, 1.0), 0.7)


def fibre_noise(h: int, w: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = blur(rng.random((h, w), dtype=np.float32), 0.6)
    coarse = blur(rng.random((h, w), dtype=np.float32), 3.4)
    return np.clip(n * 0.55 + coarse * 0.45, 0.0, 1.0)


def stamp_max(field: np.ndarray, patch: np.ndarray, x0: int, y0: int) -> None:
    h, w = field.shape
    ph, pw = patch.shape
    x1, y1 = x0 + pw, y0 + ph
    sx0 = 0 if x0 >= 0 else -x0
    sy0 = 0 if y0 >= 0 else -y0
    dx0 = max(0, x0)
    dy0 = max(0, y0)
    dx1 = min(w, x1)
    dy1 = min(h, y1)
    if dx0 >= dx1 or dy0 >= dy1:
        return
    dest = field[dy0:dy1, dx0:dx1]
    src = patch[sy0:sy0 + (dy1 - dy0), sx0:sx0 + (dx1 - dx0)]
    np.maximum(dest, src, out=dest)


def droplet_patch(rad: float, stretch: float, ang: float, strength: float) -> np.ndarray:
    pad = int(math.ceil(rad * max(stretch, 1.0 / stretch) * 2.4)) + 2
    yy, xx = np.mgrid[-pad:pad + 1, -pad:pad + 1]
    ca, sa = math.cos(ang), math.sin(ang)
    dx = xx * ca + yy * sa
    dy = -xx * sa + yy * ca
    d = np.sqrt((dx / stretch) ** 2 + (dy * stretch) ** 2)
    core = np.clip(1.0 - d / rad, 0.0, 1.0)
    rim = np.exp(-((d - rad * 0.62) ** 2) / (2 * (max(rad * 0.22, 0.35) ** 2)))
    return np.clip(core ** 1.6 * 0.55 + rim * 0.7, 0.0, 1.0).astype(np.float32) * strength


def droplet_field(h: int, w: int, seed: int, count: int, scale: float = 1.0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    field = np.zeros((h, w), dtype=np.float32)
    for _ in range(count):
        cx = rng.uniform(0, w)
        cy = rng.uniform(0, h)
        rad = rng.uniform(0.7, 4.8) * scale * (0.6 + rng.random() ** 1.8)
        stretch = rng.uniform(0.7, 1.6)
        ang = rng.uniform(0, math.tau)
        patch = droplet_patch(rad, stretch, ang, rng.uniform(0.35, 1.0))
        stamp_max(field, patch, int(round(cx - patch.shape[1] / 2)), int(round(cy - patch.shape[0] / 2)))
        if rng.random() < 0.35:
            sx = cx + rng.normal(0, rad * 3.2)
            sy = cy + rng.normal(0, rad * 3.2)
            sr = max(0.45, rad * rng.uniform(0.18, 0.45))
            sat = droplet_patch(sr, 1.0, 0.0, 0.7)
            stamp_max(field, sat, int(round(sx - sat.shape[1] / 2)), int(round(sy - sat.shape[0] / 2)))
    return field


def smear_streaks(h: int, w: int, seed: int, count: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    field = np.zeros((h, w), dtype=np.float32)
    for _ in range(count):
        length = rng.uniform(0.08, 0.38) * max(h, w)
        width = rng.uniform(3.5, 16.0)
        ang = rng.uniform(-0.9, 0.9) + (0 if rng.random() < 0.5 else math.pi / 2)
        pad_x = int(abs(math.cos(ang)) * length + abs(math.sin(ang)) * width * 3) + 4
        pad_y = int(abs(math.sin(ang)) * length + abs(math.cos(ang)) * width * 3) + 4
        yy, xx = np.mgrid[-pad_y:pad_y + 1, -pad_x:pad_x + 1]
        ca, sa = math.cos(ang), math.sin(ang)
        dx = xx * ca + yy * sa
        dy = -xx * sa + yy * ca
        along = np.clip(1.0 - np.abs(dx) / length, 0.0, 1.0)
        across = np.exp(-(dy ** 2) / (2 * width ** 2))
        taper = np.clip((dx / length + 1.0) * 0.5, 0.0, 1.0)
        wipe = (along ** 1.4 * across * (0.35 + 0.65 * taper) * rng.uniform(0.18, 0.48)).astype(np.float32)
        cx = rng.uniform(-0.1 * w, 1.1 * w)
        cy = rng.uniform(-0.1 * h, 1.1 * h)
        stamp_max(field, wipe, int(round(cx - wipe.shape[1] / 2)), int(round(cy - wipe.shape[0] / 2)))
    return blur(field, 1.1)


def pooled_blobs(h: int, w: int, seed: int, count: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    field = np.zeros((h, w), dtype=np.float32)
    mottling = 0.55 + 0.45 * blur(rng.random((h, w), dtype=np.float32), 2.2)
    for _ in range(count):
        rx = rng.uniform(18, 70)
        ry = rng.uniform(12, 48)
        ang = rng.uniform(0, math.pi)
        pad = int(max(rx, ry) * 1.4) + 3
        yy, xx = np.mgrid[-pad:pad + 1, -pad:pad + 1]
        ca, sa = math.cos(ang), math.sin(ang)
        dx = xx * ca + yy * sa
        dy = -xx * sa + yy * ca
        d = np.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
        blob = np.clip(1.0 - d, 0.0, 1.0)
        rim = np.exp(-((d - 0.78) ** 2) / 0.018)
        patch = ((blob ** 1.8 * 0.35 + rim * 0.8) * rng.uniform(0.4, 0.85)).astype(np.float32)
        cx = rng.uniform(0.08 * w, 0.92 * w)
        cy = rng.uniform(0.08 * h, 0.92 * h)
        x0 = int(round(cx - patch.shape[1] / 2))
        y0 = int(round(cy - patch.shape[0] / 2))
        stamp_max(field, patch, x0, y0)
    return field * mottling


def fluorescence_rgb(intensity: np.ndarray) -> np.ndarray:
    i = np.clip(intensity, 0.0, 1.0)
    core = i ** 0.72
    bloom = blur(i, 4.8) ** 0.9
    haze = blur(i, 11.0)
    rgb = np.zeros(intensity.shape + (3,), dtype=np.float32)
    rgb[..., 0] = 0.78 * core + 0.22 * bloom + 0.08 * haze
    rgb[..., 1] = 0.88 * core + 0.28 * bloom + 0.10 * haze
    rgb[..., 2] = 0.98 * core + 0.55 * bloom + 0.28 * haze
    return np.clip(rgb, 0.0, 1.0)


def uv_paper_from_source(rgb: np.ndarray, seed: int, extra_spray: bool = True) -> np.ndarray:
    h, w = rgb.shape[:2]
    lum = luminance(rgb)
    stain = stain_mask(rgb)
    fibre = fibre_noise(h, w, seed)
    paper = np.zeros_like(rgb)
    paper[..., 0] = 0.038 + lum * 0.045 + fibre * 0.014
    paper[..., 1] = 0.034 + lum * 0.036 + fibre * 0.011
    paper[..., 2] = 0.068 + lum * 0.058 + fibre * 0.022
    paper[..., 0] *= 0.92
    paper[..., 2] = np.clip(paper[..., 2] * 1.08, 0, 1)

    spray = np.zeros((h, w), dtype=np.float32)
    if extra_spray:
        spray = np.clip(
            droplet_field(h, w, seed + 11, 420, 1.0) * 0.85
            + droplet_field(h, w, seed + 29, 180, 1.8) * 0.55
            + smear_streaks(h, w, seed + 47, 9)
            + pooled_blobs(h, w, seed + 61, 5) * 0.7,
            0.0,
            1.0,
        )
        spray *= 0.35 + 0.65 * np.clip(stain * 1.4 + 0.15, 0, 1)

    intensity = np.clip(stain * 0.78 + spray * 0.52, 0.0, 0.86)
    sparkle = droplet_field(h, w, seed + 83, 260, 0.7) * stain
    intensity = np.clip(intensity + sparkle * 0.28, 0.0, 0.88)
    glow = fluorescence_rgb(intensity)
    out = paper * (1.0 - intensity[..., None] * 0.30) + glow * (0.10 + 0.52 * intensity[..., None])
    out = np.minimum(out, 0.78)
    edge = np.minimum.reduce(
        [
            np.linspace(0, 1, w, dtype=np.float32)[None, :].repeat(h, 0),
            np.linspace(1, 0, w, dtype=np.float32)[None, :].repeat(h, 0),
            np.linspace(0, 1, h, dtype=np.float32)[:, None].repeat(w, 1),
            np.linspace(1, 0, h, dtype=np.float32)[:, None].repeat(w, 1),
        ]
    )
    vignette = np.clip(edge * 8.0, 0.35, 1.0)
    out *= vignette[..., None]
    return np.clip(out, 0.0, 1.0)


def uv_desk(rgb: np.ndarray) -> np.ndarray:
    h, w = rgb.shape[:2]
    lum = luminance(rgb)
    stain = stain_mask(rgb)
    fibre = fibre_noise(h, w, 404)
    paper = np.zeros_like(rgb)
    paper[..., 0] = 0.018 + lum * 0.03 + fibre * 0.01
    paper[..., 1] = 0.016 + lum * 0.024 + fibre * 0.008
    paper[..., 2] = 0.038 + lum * 0.042 + fibre * 0.016
    spray = np.clip(
        droplet_field(h, w, 91, 280, 1.2) * 0.55
        + smear_streaks(h, w, 17, 7) * 0.8
        + stain * 0.7,
        0,
        1,
    )
    glow = fluorescence_rgb(spray * 0.55)
    out = paper * (1.0 - spray[..., None] * 0.22) + glow * spray[..., None] * 0.42
    out = np.minimum(out, 0.62)
    return np.clip(out, 0, 1)


def uv_card(rgb: np.ndarray, oxblood: bool = False) -> np.ndarray:
    h, w = rgb.shape[:2]
    lum = luminance(rgb)
    fibre = fibre_noise(h, w, 77 if oxblood else 55)
    out = np.zeros_like(rgb)
    if oxblood:
        out[..., 0] = 0.34 + lum * 0.20 + fibre * 0.02
        out[..., 1] = 0.08 + lum * 0.05
        out[..., 2] = 0.10 + lum * 0.06 + fibre * 0.015
    else:
        out[..., 0] = 0.12 + lum * 0.07 + fibre * 0.02
        out[..., 1] = 0.11 + lum * 0.06 + fibre * 0.016
        out[..., 2] = 0.16 + lum * 0.09 + fibre * 0.03
    spray = droplet_field(h, w, 12 if oxblood else 8, 90, 0.8) * 0.35
    glow = fluorescence_rgb(spray)
    out = out * (1.0 - spray[..., None] * 0.2) + glow * spray[..., None] * 0.45
    return np.clip(out, 0, 1)


def overlay_png(h: int, w: int, seed: int) -> np.ndarray:
    spray = np.clip(
        droplet_field(h, w, seed, 520, 1.05)
        + droplet_field(h, w, seed + 3, 160, 2.1) * 0.7
        + smear_streaks(h, w, seed + 9, 8)
        + pooled_blobs(h, w, seed + 15, 4) * 0.75,
        0,
        1,
    )
    glow = fluorescence_rgb(spray)
    bloom = blur(spray, 6.5)
    alpha = np.clip(spray * 0.62 + bloom * 0.28, 0, 0.78)
    rgba = np.zeros((h, w, 4), dtype=np.float32)
    rgba[..., :3] = glow
    rgba[..., 3] = alpha
    return rgba


def main() -> None:
    TEX.mkdir(parents=True, exist_ok=True)
    n1 = load_rgb(TEX / "newsprint-filthy-1.jpg")
    n2 = load_rgb(TEX / "newsprint-filthy-2.jpg")
    desk = load_rgb(TEX / "desk-filthy-kraft.jpg")
    manila = load_rgb(TEX / "card-manila.jpg")
    oxblood = load_rgb(TEX / "card-oxblood.jpg")

    print("newsprint 1")
    save_jpg(uv_paper_from_source(n1, 101), TEX / "newsprint-uv-1.jpg")
    print("newsprint 2")
    save_jpg(uv_paper_from_source(n2, 202), TEX / "newsprint-uv-2.jpg")
    print("desk")
    save_jpg(uv_desk(desk), TEX / "desk-uv.jpg", quality=88)
    print("cards")
    save_jpg(uv_card(manila, False), TEX / "card-manila-uv.jpg")
    save_jpg(uv_card(oxblood, True), TEX / "card-oxblood-uv.jpg")
    print("overlays")
    save_png(overlay_png(1024, 1024, 301), TEX / "uv-spatter-1.png")
    save_png(overlay_png(1024, 1024, 409), TEX / "uv-spatter-2.png")
    save_png(overlay_png(768, 1024, 517), TEX / "uv-spatter-3.png")
    print("wrote UV textures to", TEX)


if __name__ == "__main__":
    main()
