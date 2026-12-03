"""
Catfish Atlas — Style A Final Pipeline (Full-Color Naturalist Watercolor & Soft Ink)
Features:
  1. Specular wet-skin glare suppression (removes shiny camera-flash mucus highlights)
  2. Restrained healthy fin contour restoration (only heals verified torn wild notches / background gaps)
  3. Full natural biological color preservation in CIELAB watercolor space
  4. Soft, delicate, low-opacity archival ink contour & fin-ray overlay (no harsh thick black outlines)
  5. Unified left-facing orientation & clean RGBA transparent PNG export
"""
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import subprocess
import os

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


def chaikin_smooth(pts, iterations=2):
    p = np.asarray(pts, dtype=np.float64)
    for _ in range(iterations):
        n = len(p)
        if n < 3:
            break
        q = np.empty((2 * n, 2), dtype=np.float64)
        for i in range(n):
            p0, p1 = p[i], p[(i + 1) % n]
            q[2 * i] = 0.75 * p0 + 0.25 * p1
            q[2 * i + 1] = 0.25 * p0 + 0.75 * p1
        p = q
    return p


def pts_to_svg_path(pts, tx, ty, sc):
    coords = [(p[0] * sc + tx, p[1] * sc + ty) for p in pts]
    mx0 = (coords[-1][0] + coords[0][0]) * 0.5
    my0 = (coords[-1][1] + coords[0][1]) * 0.5
    parts = [f'M {mx0:.1f} {my0:.1f}']
    for i in range(len(coords)):
        cx, cy = coords[i]
        nx, ny = coords[(i + 1) % len(coords)]
        parts.append(f'Q {cx:.1f} {cy:.1f} {(cx + nx) * 0.5:.1f} {(cy + ny) * 0.5:.1f}')
    parts.append('Z')
    return ' '.join(parts)


def suppress_wet_glare(bgr_img, mask_bin, is_monochrome=False, strength=0.85):
    """
    Detect and gently remove wet-skin / mucus specular glare highlights on fish bodies
    without touching genuine bright saturated golden/yellow spots or crisp white stripes.
    """
    hsv = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2HSV).astype(np.float32)
    lab = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2LAB).astype(np.float32)
    H_ch, S_ch, V_ch = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    L_ch = lab[:, :, 0]  # 0..255

    fg = mask_bin > 0
    # Local neighborhood luminance & saturation baselines (radius ~15px)
    L_blur = cv2.GaussianBlur(L_ch, (0, 0), 9.0)
    S_blur = cv2.GaussianBlur(S_ch, (0, 0), 9.0)

    # Specular water reflections are sharply brighter than local surroundings AND desaturated (whitish/pale cyan)
    if not is_monochrome:
        # Colored catfish (like Scobinancistrus): real golden spots have high S (>95), whereas wet glare has low S!
        glare_low_sat = fg & (L_ch > 152) & (S_ch < 88) & ((L_ch - L_blur) > 12)
        glare_extreme = fg & (L_ch > 188) & (S_ch < 115) & ((S_blur - S_ch) > 15)
        glare_hard = fg & (V_ch > 215) & (S_ch < 65)
        glare_mask = glare_low_sat | glare_extreme | glare_hard
    else:
        # High-contrast black-and-white fish (like L333): only suppress tiny isolated glassy flash pinpoints
        glare_mask = fg & (V_ch > 228) & ((L_ch - L_blur) > 36)

    glare_u8 = (glare_mask.astype(np.uint8) * 255)
    # Remove giant regions (don't accidentally erase broad real cream patches)
    n_lab, labels, stats, _ = cv2.connectedComponentsWithStats(glare_u8, connectivity=8)
    filtered_glare = np.zeros_like(glare_u8)
    max_glare_area = int(np.sum(fg) * 0.035)
    for i in range(1, n_lab):
        if 3 <= stats[i, cv2.CC_STAT_AREA] <= max_glare_area:
            filtered_glare[labels == i] = 255

    # Softly dilate & inpaint the specular hotspots from surrounding pigmented skin
    if np.any(filtered_glare > 0):
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        glare_dil = cv2.bitwise_and(cv2.dilate(filtered_glare, k), mask_bin)
        inpainted = cv2.inpaint(bgr_img, glare_dil, inpaintRadius=7, flags=cv2.INPAINT_TELEA)
        blend = cv2.GaussianBlur(glare_dil.astype(np.float32) / 255.0, (7, 7), 1.8) * strength
        res = bgr_img.astype(np.float32) * (1.0 - blend[:, :, None]) + inpainted.astype(np.float32) * blend[:, :, None]
    else:
        res = bgr_img.astype(np.float32)

    # Second subtle pass: compress residual wet sheen on dark/mid dorsal armor (roll off harsh highlights)
    res_u8 = np.clip(res, 0, 255).astype(np.uint8)
    if not is_monochrome:
        lab2 = cv2.cvtColor(res_u8, cv2.COLOR_BGR2LAB).astype(np.float32)
        hsv2 = cv2.cvtColor(res_u8, cv2.COLOR_BGR2HSV).astype(np.float32)
        # Where saturation is low (<68) & luminance is high (>165), gently pull down brightness by up to 16%
        sheen = np.clip((lab2[:, :, 0] - 155.0) / 70.0, 0.0, 1.0) * np.clip((75.0 - hsv2[:, :, 1]) / 55.0, 0.0, 1.0)
        sheen = cv2.GaussianBlur(sheen, (5, 5), 1.2) * (mask_bin > 0).astype(np.float32)
        lab2[:, :, 0] = np.clip(lab2[:, :, 0] - sheen * 32.0, 0, 255)
        res_u8 = cv2.cvtColor(lab2.astype(np.uint8), cv2.COLOR_LAB2BGR)

    return res_u8


def naturalist_watercolor_pass(bgr_2x, mask_bin, is_monochrome=False):
    """
    Style A Final: Full-color 19th-century naturalist watercolor & soft archival ink plate.
    Soft delicate edges, glare-free matte gouache/watercolor finish, authentic biological hues.
    """
    # 1. Suppress wet-skin specular reflections first
    deglared = suppress_wet_glare(bgr_2x, mask_bin, is_monochrome=is_monochrome, strength=0.88)

    # 2. Gentle painterly watercolor smoothing (edge-preserving, matte paper-pigment feel)
    ep = cv2.edgePreservingFilter(deglared, flags=1, sigma_s=26, sigma_r=0.23)
    ep = cv2.bilateralFilter(ep, 7, 38, 38)

    lab = cv2.cvtColor(ep, cv2.COLOR_BGR2LAB).astype(np.float32)
    clahe = cv2.createCLAHE(clipLimit=1.7, tileGridSize=(10, 10))
    L_enh = clahe.apply(lab[:, :, 0].astype(np.uint8)).astype(np.float32)
    L_mix = lab[:, :, 0] * 0.52 + L_enh * 0.48

    fg = mask_bin > 0
    lo, hi = np.percentile(L_mix[fg], [3, 97])
    L_norm = np.clip((L_mix - lo) / max(1.0, (hi - lo)), 0.0, 1.0)

    if is_monochrome:
        L_tone = np.clip(1.0 / (1.0 + np.exp(-5.0 * (L_norm - 0.47))), 0.0, 1.0)
        L_mapped = (15.0 + L_tone * 79.0) * 2.55
    else:
        L_tone = np.clip(0.16 + 0.77 * (L_norm ** 0.90), 0.0, 1.0)
        L_mapped = L_tone * 255.0

    lab_out = lab.copy()
    lab_out[:, :, 0] = L_mapped

    # Preserve authentic natural hues (golds, oranges, olive-browns, cream dots), gently harmonize neutrals to archival parchment
    a_c = (lab[:, :, 1] - 128.0) * (1.12 if not is_monochrome else 1.05)
    b_c = (lab[:, :, 2] - 128.0) * (1.14 if not is_monochrome else 1.05)
    chroma = np.sqrt(a_c ** 2 + b_c ** 2)
    warm_w = np.clip(1.0 - chroma / 28.0, 0.0, 1.0)
    lab_out[:, :, 1] = np.clip(128.0 + a_c + warm_w * 1.4, 0, 255)
    lab_out[:, :, 2] = np.clip(128.0 + b_c + warm_w * (7.2 if is_monochrome else 5.5), 0, 255)

    wc_rgb = cv2.cvtColor(lab_out.astype(np.uint8), cv2.COLOR_LAB2RGB).astype(np.float32)

    # 3. VERY SUBTLE internal naturalist nib/stipple detail (much softer than before!)
    g1 = gaussian_filter(L_norm, sigma=1.0)
    g2 = gaussian_filter(L_norm, sigma=2.2)
    dog = g1 - 0.96 * g2
    ink_lines = np.where(dog < -0.020, np.clip((-dog - 0.020) * 14.0, 0.0, 1.0), 0.0)
    ink_lines = cv2.GaussianBlur(ink_lines.astype(np.float32), (3, 3), 0.7)

    # Very light archival hatching in deep shadows only
    hh, ww = mask_bin.shape
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    hatch = 0.5 + 0.5 * np.sin((xx * 0.72 + yy * 0.72) * 0.85)
    hatch_mask = np.clip((0.40 - L_tone) * 1.6, 0.0, 0.34) * np.clip(1.0 - chroma / 50.0, 0.12, 1.0)
    hatch_ink = (hatch > 0.78).astype(np.float32) * hatch_mask * 0.22

    # Soft warm-umber ink tint (never harsh digital black)
    sepia_ink = np.array([58, 42, 28], dtype=np.float32)
    ink_total = np.clip(ink_lines * 0.34 + hatch_ink, 0.0, 0.52)
    out = wc_rgb * (1.0 - ink_total[:, :, None]) + sepia_ink * ink_total[:, :, None]

    # Subtle watercolor paper pigment grain inside fish
    rng = np.random.default_rng(19)
    pigment_grain = rng.normal(0, 2.0, (hh, ww, 1)).astype(np.float32)
    out = np.clip(out + pigment_grain, 0, 255)
    return out


def render_soft_outline_and_export(
    wc_fish_2x,
    mask_bin_2x,
    sil_d,
    extra_ink_paths,
    svg_scale,
    svg_tx,
    svg_ty,
    out_rgba_path,
    out_parchment_path=None,
    scratch_dir='/tmp',
    slug='fish',
    canvas_w=1280,
    canvas_h=720,
    outline_opacity=0.34,
    outline_width=1.15,
):
    """
    Composite watercolor fish into clean Bezier silhouette, apply ULTRA-SOFT delicate
    warm-umber naturalist outline & fin rays, and save both transparent RGBA PNG (cropped tight)
    and optional 1280x720 archival parchment preview PNG.
    """
    os.makedirs(scratch_dir, exist_ok=True)
    sil_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {canvas_w} {canvas_h}" width="{canvas_w}" height="{canvas_h}">
      <rect width="{canvas_w}" height="{canvas_h}" fill="#000000"/>
      <path d="{sil_d}" fill="#FFFFFF"/>
    </svg>'''

    ink_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {canvas_w} {canvas_h}" width="{canvas_w}" height="{canvas_h}">
      <defs><clipPath id="sc_{slug}"><path d="{sil_d}"/></clipPath></defs>
      <rect width="{canvas_w}" height="{canvas_h}" fill="#FFFFFF"/>
      <g clip-path="url(#sc_{slug})" fill="none" stroke="#4D3724" stroke-linecap="round" stroke-linejoin="round">
        {extra_ink_paths}
      </g>
      <path d="{sil_d}" fill="none" stroke="#4D3724" stroke-width="{outline_width}" opacity="{outline_opacity}" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>'''

    sil_svg_p = f'{scratch_dir}/{slug}_sil.svg'
    sil_png_p = f'{scratch_dir}/{slug}_sil.png'
    ink_svg_p = f'{scratch_dir}/{slug}_ink.svg'
    ink_png_p = f'{scratch_dir}/{slug}_ink.png'
    with open(sil_svg_p, 'w') as f:
        f.write(sil_svg)
    with open(ink_svg_p, 'w') as f:
        f.write(ink_svg)

    for s, p in [(sil_svg_p, sil_png_p), (ink_svg_p, ink_png_p)]:
        subprocess.run([
            CHROME, '--headless=new', '--disable-gpu', f'--window-size={canvas_w},{canvas_h}',
            '--hide-scrollbars', f'--screenshot={p}', f'file://{s}'
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    M = np.array([[svg_scale, 0.0, svg_tx], [0.0, svg_scale, svg_ty]], dtype=np.float32)
    wc_canvas = cv2.warpAffine(wc_fish_2x, M, (canvas_w, canvas_h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)

    alpha = np.array(Image.open(sil_png_p).convert('L')).astype(np.float32) / 255.0
    # Subtle 0.7px organic watercolor paper-edge feathering
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.55)
    ink_ov = np.array(Image.open(ink_png_p).convert('RGB')).astype(np.float32) / 255.0

    # Apply delicate ink multiply directly onto fish pixels
    fish_inked = np.clip(wc_canvas * ink_ov, 0, 255)

    # 1. Save tightly cropped transparent RGBA PNG for web app (with 20px breathing margin)
    ys, xs = np.where(alpha > 0.02)
    y0c, y1c = max(0, ys.min() - 16), min(canvas_h, ys.max() + 16)
    x0c, x1c = max(0, xs.min() - 16), min(canvas_w, xs.max() + 16)
    crop_rgb = fish_inked[y0c:y1c, x0c:x1c].astype(np.uint8)
    crop_a = np.clip(alpha[y0c:y1c, x0c:x1c] * 255.0, 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(out_rgba_path), exist_ok=True)
    Image.fromarray(np.dstack([crop_rgb, crop_a])).save(out_rgba_path, optimize=True)

    # 2. Optionally save 1280x720 archival parchment preview PNG
    if out_parchment_path:
        bg = np.zeros((canvas_h, canvas_w, 3), dtype=np.float32)
        bg[:, :, 0], bg[:, :, 1], bg[:, :, 2] = 243, 236, 220
        rng = np.random.default_rng(42)
        grain = (
            rng.normal(0, 1.0, (canvas_h, canvas_w)).astype(np.float32) * 0.5
            + cv2.resize(rng.normal(0, 1.0, (canvas_h // 12, canvas_w // 12)).astype(np.float32),
                         (canvas_w, canvas_h), interpolation=cv2.INTER_CUBIC) * 0.5
        ) * 1.8
        yyc, xxc = np.mgrid[0:canvas_h, 0:canvas_w].astype(np.float32)
        vig = np.clip((((xxc - canvas_w / 2) / (canvas_w * 0.68)) ** 2 + ((yyc - canvas_h / 2) / (canvas_h * 0.68)) ** 2) * 5.8, 0, 8.5)
        bg[:, :, 0] = np.clip(bg[:, :, 0] + grain - vig * 0.4, 0, 255)
        bg[:, :, 1] = np.clip(bg[:, :, 1] + grain * 0.9 - vig * 0.6, 0, 255)
        bg[:, :, 2] = np.clip(bg[:, :, 2] + grain * 0.7 - vig * 0.9, 0, 255)

        comp = fish_inked * alpha[:, :, None] + bg * (1.0 - alpha[:, :, None])
        Image.fromarray(np.clip(comp, 0, 255).astype(np.uint8)).save(out_parchment_path)
