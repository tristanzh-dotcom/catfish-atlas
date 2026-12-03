import sys, os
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


def chain_curve(orig_pts, map_fn):
    pts = [map_fn(px, py) for px, py in orig_pts]
    d = [f'M {pts[0][0]:.1f} {pts[0][1]:.1f}']
    for i in range(1, len(pts) - 1):
        mx = (pts[i][0] + pts[i + 1][0]) * 0.5
        my = (pts[i][1] + pts[i + 1][1]) * 0.5
        d.append(f'Q {pts[i][0]:.1f} {pts[i][1]:.1f} {mx:.1f} {my:.1f}')
    d.append(f'L {pts[-1][0]:.1f} {pts[-1][1]:.1f}')
    return ' '.join(d)


def process_species(
    slug, img_bgr, poly_pts, flip_left=False, is_monochrome=False,
    inpaint_fn=None, rays_orig=None, divs_orig=None,
    outline_opacity=0.30, outline_width=1.05, upscale=3
):
    H, W = img_bgr.shape[:2]
    xs_p, ys_p = poly_pts[:, 0], poly_pts[:, 1]
    pad = 16
    x0 = max(0, int(xs_p.min()) - pad)
    y0 = max(0, int(ys_p.min()) - pad)
    x1 = min(W, int(xs_p.max()) + pad)
    y1 = min(H, int(ys_p.max()) + pad)

    roi = img_bgr[y0:y1, x0:x1].copy()
    fh, fw = roi.shape[:2]
    poly_roi = poly_pts - np.array([x0, y0])
    roi_h = np.zeros((fh, fw), dtype=np.uint8)
    cv2.fillPoly(roi_h, [poly_roi], 255)

    if inpaint_fn is not None:
        roi = inpaint_fn(roi, roi_h, x0, y0)

    if flip_left:
        roi = cv2.flip(roi, 1)
        roi_h = cv2.flip(roi_h, 1)

    S = upscale
    fish_2x = cv2.resize(roi, (fw * S, fh * S), interpolation=cv2.INTER_LANCZOS4)
    mask_2x = (cv2.GaussianBlur(cv2.resize(roi_h, (fw * S, fh * S), interpolation=cv2.INTER_LINEAR), (9, 9), 2.0) > 127).astype(np.uint8) * 255

    ys, xs = np.where(mask_2x > 0)
    vx0, vx1, vy0, vy1 = xs.min(), xs.max(), ys.min(), ys.max()
    sc = min(1040.0 / (vx1 - vx0), 560.0 / (vy1 - vy0))
    tx = (1280.0 - (vx1 - vx0) * sc) * 0.5 - vx0 * sc
    ty = (720.0 - (vy1 - vy0) * sc) * 0.5 - vy0 * sc

    cnts, _ = cv2.findContours(mask_2x, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    sil_d = pts_to_svg_path(chaikin_smooth(cv2.approxPolyDP(max(cnts, key=cv2.contourArea), 3.6, True).reshape(-1, 2), 2), tx, ty, sc)

    wc = naturalist_watercolor_pass(fish_2x, mask_2x, is_monochrome=is_monochrome)

    def map_pt(ox, oy):
        rx = (fw - (ox - x0)) if flip_left else (ox - x0)
        ry = oy - y0
        return (rx * S * sc + tx, ry * S * sc + ty)

    extra_ink = ''
    if rays_orig:
        extra_ink += '<g stroke-width="0.9" opacity="0.22">' + ''.join(f'<path d="{chain_curve(r, map_pt)}"/>' for r in rays_orig) + '</g>'
    if divs_orig:
        extra_ink += '<g stroke-width="1.15" opacity="0.30">' + ''.join(f'<path d="{chain_curve(d, map_pt)}"/>' for d in divs_orig) + '</g>'

    render_soft_outline_and_export(
        wc, mask_2x, sil_d, extra_ink, sc, tx, ty,
        out_rgba_path=f'{OUT_FISH}/{slug}.png',
        out_parchment_path=f'{SCRATCH}/preview_{slug}.png',
        scratch_dir=SCRATCH, slug=slug,
        outline_opacity=outline_opacity, outline_width=outline_width
    )
    print(f'Built {slug}.png successfully')


# ======================================================================
# 1. L048 — Scobinancistrus cf. pariolispos "L048" (already facing LEFT!)
# ======================================================================
im48 = cv2.imread(f'{REFS}/L048_2.jpg')  # 500x333
poly48 = np.array([
    # Snout tip left -> arched head -> nape
    [18, 210], [20, 194], [32, 178], [52, 160], [76, 144],
    [102, 134], [130, 128], [154, 126],
    # Giant erect spotted dorsal sail!
    [164, 102], [180, 74], [200, 50], [220, 38], [238, 39],
    [258, 49], [282, 68], [306, 90], [322, 108], [312, 118], [294, 125],
    # Back behind dorsal -> small adipose fin -> caudal peduncle
    [318, 125], [344, 124], [358, 119], [364, 124], [362, 134],
    [378, 134], [398, 128],
    # Deeply forked spotted caudal fin
    [418, 118], [438, 115], [456, 122], [476, 133], [472, 139],
    [454, 147], [456, 160], [464, 176], [466, 192], [456, 200],
    [432, 196], [404, 190], [376, 180], [352, 174],
    # Ventral peduncle -> pelvic fin -> pectoral fin -> suckermouth underside
    [322, 174], [294, 184], [278, 192], [244, 198], [212, 200],
    [220, 212], [218, 220], [198, 224], [172, 222], [142, 212], [116, 200],
    [96, 202], [80, 210], [64, 216], [46, 218], [30, 222]
], dtype=np.int32)
process_species(
    'l048', im48, poly48, flip_left=False, is_monochrome=False,
    rays_orig=[
        [(172, 126), (194, 80), (222, 44)],
        [(194, 126), (220, 84), (252, 52)],
        [(220, 126), (248, 92), (282, 72)],
        [(248, 126), (276, 102), (308, 96)],
    ],
    divs_orig=[
        [(154, 126), (220, 126), (294, 125)],
        [(116, 196), (160, 186), (206, 198)],
    ],
    upscale=3
)

# ======================================================================
# 2. L082 — Scobinancistrus raonii (already facing LEFT!)
# ======================================================================
im82 = cv2.imread(f'{REFS}/L082_4.jpg')  # 500x333
poly82 = np.array([
    # Snout tip left -> arched head -> eye/nape
    [42, 208], [46, 194], [62, 180], [82, 166], [104, 156],
    [134, 152], [168, 150], [194, 146],
    # Erect spotted dorsal fin
    [206, 126], [220, 104], [234, 91], [244, 90], [258, 102],
    [276, 120], [296, 134], [312, 144], [302, 152],
    # Back -> small adipose -> caudal peduncle
    [328, 152], [352, 146], [362, 145], [366, 152],
    [382, 144],
    # Forked spotted caudal fin (clean upper & lower lobes)
    [400, 122], [422, 100], [444, 90], [448, 96], [444, 120],
    [446, 144], [456, 164], [472, 182], [468, 191],
    [442, 192], [412, 191], [376, 193], [344, 196],
    # Belly -> pelvic & pectoral fins (cleanly excluding water reflection below y=214!)
    [318, 208], [284, 214], [250, 214], [220, 210],
    [244, 218], [224, 224], [192, 220], [156, 214],
    [122, 214], [92, 212], [68, 214], [46, 216]
], dtype=np.int32)
process_species(
    'l082', im82, poly82, flip_left=False, is_monochrome=False,
    rays_orig=[
        [(204, 146), (224, 114), (242, 94)],
        [(228, 148), (248, 120), (266, 110)],
        [(256, 149), (276, 132), (294, 130)],
    ],
    divs_orig=[
        [(194, 146), (252, 149), (304, 151)],
        [(142, 200), (192, 202), (236, 212)],
    ],
    upscale=3
)

# ======================================================================
# 3. L133 — Scobinancistrus pariolispos (adult male, already facing LEFT!)
#    Smoothly restores tiny wild dorsal trailing notches & caudal fork!
# ======================================================================
im133_raw = cv2.imread(f'{REFS}/L133_wiki.jpg')
im133 = cv2.resize(im133_raw, (1000, 750), interpolation=cv2.INTER_AREA)
poly133 = np.array([
    # Snout tip left -> rounded adult male head -> nape
    [10, 460], [12, 434], [26, 398], [50, 358], [84, 322],
    [126, 300], [174, 290], [224, 286], [264, 282],
    # Giant bronze-orange striped dorsal fin (smoothly healing tiny trailing notches!)
    [280, 232], [306, 178], [340, 132], [376, 106], [408, 102],
    [440, 122], [476, 160], [514, 206], [546, 256], [576, 304], [592, 332],
    [562, 344], [520, 344],
    # Back -> adipose fin -> caudal peduncle
    [564, 360], [608, 374], [634, 376], [652, 378], [648, 390],
    [684, 390], [724, 378],
    # Healthy restored forked bronze-orange caudal fin
    [774, 352], [824, 330], [868, 326], [906, 338], [898, 344],
    [864, 358], [834, 380], [828, 402], [854, 428], [890, 452], [922, 472], [916, 478],
    [852, 480], [774, 478], [704, 476], [628, 472], [544, 468], [462, 464], [412, 464],
    # Broad pelvic fin
    [444, 482], [468, 514], [466, 554], [450, 588], [434, 606],
    [402, 598], [368, 574], [340, 540],
    # Massive adult male pectoral fin with spiky odontodes along lower tip!
    [354, 594], [358, 628], [344, 646], [318, 644], [282, 620],
    [244, 576], [214, 526], [192, 492],
    # Lower jaw & head underside
    [144, 502], [96, 502], [50, 498], [22, 486]
], dtype=np.int32)

def inpaint_l133(roi, roi_h, x0, y0):
    # Cool blue-gray tabletop background peeking into tiny dorsal/caudal wild notches (B > R + 5)
    b, g, r = cv2.split(roi)
    bg_gap = (roi_h > 0) & (b.astype(np.int16) > r.astype(np.int16) + 4)
    # Restrict to dorsal trailing & caudal fork zones
    fh, fw = roi.shape[:2]
    zone = np.zeros((fh, fw), dtype=bool)
    zone[0:(360 - y0), (380 - x0):(610 - x0)] = True
    zone[(315 - y0):(490 - y0), (780 - x0):(935 - x0)] = True
    m = cv2.bitwise_and(cv2.dilate(np.where(bg_gap & zone, 255, 0).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), roi_h)
    inp = roi.copy()
    inp[roi_h == 0] = (42, 92, 152)  # warm bronze-orange fin membrane
    out = cv2.inpaint(inp, m, inpaintRadius=10, flags=cv2.INPAINT_TELEA)
    return out

process_species(
    'l133', im133, poly133, flip_left=False, is_monochrome=False,
    inpaint_fn=inpaint_l133,
    rays_orig=[
        [(286, 286), (330, 198), (388, 114)],
        [(324, 294), (376, 214), (434, 134)],
        [(366, 304), (424, 232), (484, 180)],
        [(412, 316), (470, 256), (528, 228)],
        [(718, 396), (804, 360), (882, 338)],
        [(714, 424), (786, 412), (836, 416)],
        [(718, 452), (808, 460), (898, 470)],
    ],
    divs_orig=[
        [(264, 282), (400, 314), (526, 344)],
        [(192, 480), (242, 454), (298, 460), (336, 514)],
        [(334, 466), (388, 464), (442, 480)],
    ],
    upscale=2
)

# ======================================================================
# 4. L368 — Scobinancistrus sp. "L368" Moon Pleco (already facing LEFT!)
#    Completely removes hands & suppresses flash glare on mid-flank!
# ======================================================================
im368 = cv2.imread(f'{REFS}/L368_1.jpg')  # 500x375
poly368 = np.array([
    # Snout tip left -> head -> nape
    [43, 194], [46, 178], [62, 162], [86, 148], [116, 138],
    [146, 136], [166, 134],
    # Tall moon-spotted dorsal sail!
    [174, 108], [186, 78], [199, 60], [210, 60], [230, 74],
    [254, 96], [274, 118], [288, 138], [278, 148], [262, 152],
    # Back -> adipose fin -> caudal peduncle
    [292, 156], [306, 154], [314, 162], [326, 166],
    # Forked moon-spotted caudal fin
    [354, 148], [382, 136], [404, 136], [398, 146], [392, 162],
    [406, 184], [430, 206], [466, 226], [462, 232],
    [420, 228], [374, 214], [332, 202], [294, 196], [250, 196],
    # Broad moon-spotted pelvic fin
    [252, 224], [250, 250], [238, 266], [220, 258], [198, 234], [182, 206],
    # Broad moon-spotted pectoral fin
    [176, 240], [176, 272], [166, 286], [148, 276], [130, 248], [116, 218],
    # Lower jaw & mouth underside
    [92, 212], [68, 210], [48, 208]
], dtype=np.int32)
process_species(
    'l368', im368, poly368, flip_left=False, is_monochrome=False,
    rays_orig=[
        [(176, 136), (192, 92), (204, 64)],
        [(200, 140), (218, 100), (236, 82)],
        [(226, 144), (246, 114), (266, 108)],
        [(334, 174), (368, 152), (396, 140)],
        [(334, 192), (390, 208), (452, 224)],
    ],
    divs_orig=[
        [(166, 134), (216, 144), (264, 152)],
        [(118, 212), (144, 202), (168, 214)],
        [(182, 204), (216, 198), (246, 202)],
    ],
    upscale=3
)
