import sys
sys.path.insert(0, '/Users/tristanzh/agent/igapo_Gemini/catfish-atlas/tools')
import cv2
import numpy as np
from stylize_fish import (
    chaikin_smooth, pts_to_svg_path, naturalist_watercolor_pass, render_soft_outline_and_export
)

ART_DIR = '/Users/tristanzh/.gemini/antigravity/brain/a8e5eb2e-1a76-4f09-bb39-c581e7f0a9e4'
SCRATCH = f'{ART_DIR}/scratch'
REFS = f'{SCRATCH}/refs'
OUT_FISH = '/Users/tristanzh/agent/igapo_Gemini/catfish-atlas/assets/fish'

# Start from L253_extra_8.jpg (500x333) — pure horizontal lateral adult male L253!
im = cv2.imread(f'{REFS}/L253_extra_8.jpg')
H, W = im.shape[:2]

# Extend left canvas by 68px so the gracefully forked caudal lobe tips have full uncropped room
PAD_L = 68
ext = np.full((H, W + PAD_L, 3), (38, 42, 44), dtype=np.uint8)
ext[:, PAD_L:] = im

# Sample real spotted caudal base texture from x=0..46 of im (y=152..246) cleanly
caudal_patch = im[156:246, 0:54].copy()
caudal_flip = cv2.flip(caudal_patch, 1)
ext[150:240, 14:68] = caudal_flip
ext[154:244, 0:54] = caudal_flip
seam_m = np.zeros((H, W + PAD_L), dtype=np.uint8)
seam_m[150:246, PAD_L - 5:PAD_L + 5] = 255
ext = cv2.inpaint(ext, seam_m, inpaintRadius=4, flags=cv2.INPAINT_TELEA)

# Pure horizontal lateral anatomical silhouette (tight along dorsal crest & snout, zero olive tank rim!)
P = lambda x, y: [x + PAD_L, y]
poly253 = np.array([
    P(476, 224), P(474, 207), P(460, 190), P(440, 174), P(423, 155), P(416, 160),
    P(398, 151), P(374, 146), P(344, 150), P(314, 150), P(292, 150),
    # Tight along golden-spotted dorsal fin crest
    P(268, 138), P(238, 132), P(202, 132), P(172, 140), P(148, 157),
    P(130, 176), P(118, 192),
    P(102, 192), P(86, 183), P(74, 185), P(72, 194),
    P(58, 196), P(44, 189),
    # Clean forked golden-spotted caudal fin
    P(18, 170), P(-12, 156), P(-38, 148), P(-40, 154),
    P(-18, 174), P(-6, 196), P(-12, 214), P(-32, 232), P(-46, 244), P(-42, 249),
    P(-8, 247), P(30, 245), P(66, 243), P(104, 242), P(134, 242),
    # Pelvic fin
    P(122, 258), P(118, 267), P(134, 267), P(162, 260), P(194, 254), P(226, 252),
    # Broad golden-rimmed pectoral fin!
    P(210, 272), P(210, 283), P(228, 283), P(264, 274), P(302, 258), P(332, 244),
    # Lower jaw & golden-spotted snout underside
    P(366, 242), P(398, 240), P(424, 246), P(446, 246), P(464, 240), P(474, 233)
], dtype=np.int32)

xs_p, ys_p = poly253[:, 0], poly253[:, 1]
pad = 16
x0, y0 = max(0, int(xs_p.min()) - pad), max(0, int(ys_p.min()) - pad)
x1, y1 = min(ext.shape[1], int(xs_p.max()) + pad), min(ext.shape[0], int(ys_p.max()) + pad)

roi = ext[y0:y1, x0:x1].copy()
fh, fw = roi.shape[:2]
roi_h = np.zeros((fh, fw), dtype=np.uint8)
cv2.fillPoly(roi_h, [poly253 - np.array([x0, y0])], 255)

# Flip horizontally so head faces LEFT!
roi = cv2.flip(roi, 1)
roi_h = cv2.flip(roi_h, 1)

S = 3
fish_2x = cv2.resize(roi, (fw * S, fh * S), interpolation=cv2.INTER_LANCZOS4)
mask_2x = (cv2.GaussianBlur(cv2.resize(roi_h, (fw * S, fh * S), interpolation=cv2.INTER_LINEAR), (9, 9), 2.0) > 127).astype(np.uint8) * 255

ys, xs = np.where(mask_2x > 0)
vx0, vx1, vy0, vy1 = xs.min(), xs.max(), ys.min(), ys.max()
sc = min(1040.0 / (vx1 - vx0), 560.0 / (vy1 - vy0))
tx = (1280.0 - (vx1 - vx0) * sc) * 0.5 - vx0 * sc
ty = (720.0 - (vy1 - vy0) * sc) * 0.5 - vy0 * sc

cnts, _ = cv2.findContours(mask_2x, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
sil_d = pts_to_svg_path(chaikin_smooth(cv2.approxPolyDP(max(cnts, key=cv2.contourArea), 3.6, True).reshape(-1, 2), 2), tx, ty, sc)
# Use is_monochrome=True glare mode so fine pale-gold thousand-spots are NEVER treated as glare!
wc = naturalist_watercolor_pass(fish_2x, mask_2x, is_monochrome=True)

def map_pt(ox, oy):
    rx = fw - ((ox + PAD_L) - x0)
    ry = oy - y0
    return (rx * S * sc + tx, ry * S * sc + ty)

def cc(pts_list):
    pts = [map_pt(px, py) for px, py in pts_list]
    d = [f'M {pts[0][0]:.1f} {pts[0][1]:.1f}']
    for i in range(1, len(pts) - 1):
        d.append(f'Q {pts[i][0]:.1f} {pts[i][1]:.1f} {(pts[i][0]+pts[i+1][0])*0.5:.1f} {(pts[i][1]+pts[i+1][1])*0.5:.1f}')
    d.append(f'L {pts[-1][0]:.1f} {pts[-1][1]:.1f}')
    return ' '.join(d)

rays = [
    cc([(270, 152), (234, 138), (196, 134)]),
    cc([(238, 162), (202, 150), (168, 148)]),
    cc([(204, 174), (172, 166), (144, 168)]),
    cc([(48, 200), (6, 176), (-36, 146)]),
    cc([(46, 218), (6, 212), (-22, 212)]),
    cc([(48, 236), (4, 244), (-44, 250)]),
]
divs = [
    cc([(292, 146), (208, 172), (120, 192)]),
    cc([(332, 240), (284, 242), (236, 256)]),
    cc([(222, 248), (174, 246), (130, 252)]),
]
extra_ink = (
    '<g stroke-width="0.9" opacity="0.22">' + ''.join(f'<path d="{d}"/>' for d in rays) + '</g>'
    + '<g stroke-width="1.15" opacity="0.30">' + ''.join(f'<path d="{d}"/>' for d in divs) + '</g>'
)
render_soft_outline_and_export(
    wc, mask_2x, sil_d, extra_ink, sc, tx, ty,
    out_rgba_path=f'{OUT_FISH}/l253.png',
    out_parchment_path=f'{SCRATCH}/preview_l253.png',
    scratch_dir=SCRATCH, slug='l253_v2', outline_opacity=0.30, outline_width=1.05
)
print('Saved pure horizontal lateral l253.png!')
