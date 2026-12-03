import sys, os
sys.path.insert(0, '/Users/tristanzh/agent/igapo_Gemini/catfish-atlas/tools')
import cv2
import numpy as np
from build_scobinancistrus_batch import process_species

REFS = '/Users/tristanzh/.gemini/antigravity/brain/a8e5eb2e-1a76-4f09-bb39-c581e7f0a9e4/scratch/refs'

# ======================================================================
# 1. L082 — Scobinancistrus raonii (FIXED: tight polygon + zero teal tank halo!)
# ======================================================================
im82 = cv2.imread(f'{REFS}/L082_4.jpg')  # 500x333
poly82 = np.array([
    [43, 208], [48, 195], [64, 182], [84, 169], [106, 159],
    [136, 156], [170, 155], [196, 151],
    # Tight along dorsal spine & trailing edge (zero teal water bleed!)
    [208, 132], [223, 110], [238, 95], [244, 96], [257, 108],
    [274, 126], [294, 139], [308, 148], [300, 155],
    [328, 156], [350, 149], [360, 148], [365, 155],
    [382, 148],
    # Forked spotted caudal fin
    [400, 126], [422, 104], [442, 95], [445, 101], [442, 122],
    [444, 145], [454, 165], [468, 182], [465, 190],
    [440, 191], [410, 190], [374, 192], [344, 195],
    [318, 206], [284, 212], [250, 212], [220, 209],
    [240, 217], [222, 222], [190, 219], [156, 213],
    [122, 213], [92, 211], [68, 213], [47, 214]
], dtype=np.int32)

def clean_l082_teal(roi, roi_h, x0, y0):
    # Neutralize any remaining 1-2px bright turquoise/cyan aquarium water fringe along dorsal edge
    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    teal = (roi_h > 0) & (hsv[:, :, 0] >= 70) & (hsv[:, :, 0] <= 108) & (hsv[:, :, 1] > 55) & (hsv[:, :, 2] > 80)
    m = cv2.bitwise_and(cv2.dilate(np.where(teal, 255, 0).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))), roi_h)
    if np.any(m > 0):
        inp = roi.copy()
        inp[roi_h == 0] = (28, 32, 34)
        return cv2.inpaint(inp, m, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
    return roi

process_species(
    'l082', im82, poly82, flip_left=False, is_monochrome=False,
    inpaint_fn=clean_l082_teal,
    rays_orig=[
        [(204, 151), (224, 118), (240, 99)],
        [(228, 152), (248, 124), (265, 114)],
        [(256, 153), (276, 136), (292, 134)],
    ],
    divs_orig=[
        [(196, 151), (252, 153), (302, 154)],
        [(142, 200), (192, 202), (234, 212)],
    ],
    upscale=3
)

# ======================================================================
# 2. L253 — Scobinancistrus sp. "L253" Royal Sunshine (from L253_1.jpg, flipped LEFT!)
#    Cleanly removes orange driftwood twig overlapping the snout edge!
# ======================================================================
im253 = cv2.imread(f'{REFS}/L253_1.jpg')  # 500x346
poly253 = np.array([
    # Snout right -> head -> nape
    [422, 266], [420, 246], [410, 224], [396, 198], [376, 174],
    [354, 154], [326, 146], [292, 144], [262, 134],
    # Tall golden-edged spotted dorsal sail!
    [244, 112], [226, 94], [206, 86], [194, 88], [182, 108],
    [172, 126], [160, 136],
    # Adipose -> caudal peduncle -> forked spotted tail
    [152, 134], [146, 142],
    [138, 116], [130, 102], [126, 104], [132, 128], [128, 140],
    [112, 130], [104, 122], [104, 130], [118, 154], [132, 182],
    [152, 206], [176, 216],
    # Pelvic & broad golden-rimmed pectoral fins
    [154, 222], [132, 224], [128, 232], [146, 244], [122, 238],
    [120, 246], [142, 260], [174, 270], [212, 274], [250, 268], [274, 266],
    # Lower head & golden-rimmed mouth underside
    [306, 276], [334, 286], [362, 294], [392, 294], [412, 286], [420, 276]
], dtype=np.int32)

def clean_l253_twig(roi, roi_h, x0, y0):
    # Remove the orange-brown driftwood twig tip overlapping the right snout edge (orig x: 382..424, y: 218..272)
    fh, fw = roi.shape[:2]
    twig_box = np.zeros((fh, fw), dtype=bool)
    twig_box[(218 - y0):(272 - y0), (382 - x0):(424 - x0)] = True
    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    # Driftwood is smooth mid-orange-brown (H in [6..19], S in [80..190], V in [115..220]) without crisp dark charcoal background
    twig = twig_box & (roi_h > 0) & (hsv[:, :, 0] >= 5) & (hsv[:, :, 0] <= 20) & (hsv[:, :, 1] > 75) & (hsv[:, :, 2] > 105)
    m = cv2.bitwise_and(cv2.dilate(np.where(twig, 255, 0).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), roi_h)
    if np.any(m > 0):
        inp = roi.copy()
        inp[roi_h == 0] = (32, 36, 40)
        return cv2.inpaint(inp, m, inpaintRadius=10, flags=cv2.INPAINT_TELEA)
    return roi

process_species(
    'l253', im253, poly253, flip_left=True, is_monochrome=False,
    inpaint_fn=clean_l253_twig,
    rays_orig=[
        [(252, 140), (228, 108), (206, 90)],
        [(228, 146), (206, 114), (192, 98)],
        [(202, 152), (186, 126), (174, 118)],
    ],
    divs_orig=[
        [(262, 134), (210, 148), (160, 146)],
        [(268, 240), (218, 244), (166, 246)],
    ],
    upscale=3
)

# ======================================================================
# 3. L368 — Scobinancistrus sp. "L368" Moon Pleco (from L368_2.jpg, flipped LEFT!)
#    is_monochrome=True preserves ALL iconic pure snow-white moon spots razor-crisp!
# ======================================================================
im368 = cv2.imread(f'{REFS}/L368_2.jpg')  # 500x332
poly368 = np.array([
    # Snout right -> head -> nostril -> nape
    [468, 232], [466, 218], [452, 206], [434, 198], [426, 190], [420, 196],
    [406, 192], [386, 190], [362, 194], [332, 196],
    # Erect moon-spotted dorsal fin
    [314, 184], [292, 172], [268, 162], [244, 160], [230, 166],
    [214, 182], [198, 200], [190, 214], [196, 222],
    # Back -> small adipose fin -> caudal peduncle
    [186, 224], [176, 222], [170, 226], [164, 234], [150, 234],
    # Deeply forked moon-spotted caudal fin!
    [132, 214], [108, 194], [82, 180], [60, 174], [54, 178],
    [66, 194], [64, 212], [50, 228], [32, 244], [14, 256], [14, 263],
    [46, 270], [88, 272], [134, 270], [178, 266],
    # Anal fin -> pelvic fin -> pectoral fin -> ventral snout
    [194, 274], [218, 272], [236, 266],
    [244, 286], [260, 296], [282, 294], [302, 280], [312, 266],
    [322, 282], [312, 296], [332, 294], [358, 284], [382, 266], [394, 256],
    [418, 254], [436, 256], [454, 256], [464, 244]
], dtype=np.int32)

process_species(
    'l368', im368, poly368, flip_left=True, is_monochrome=True,
    rays_orig=[
        [(312, 196), (282, 178), (248, 165)],
        [(288, 202), (258, 186), (226, 180)],
        [(264, 208), (234, 198), (206, 198)],
        [(142, 238), (104, 208), (64, 182)],
        [(142, 254), (90, 256), (28, 258)],
    ],
    divs_orig=[
        [(332, 196), (266, 212), (202, 222)],
        [(388, 248), (354, 254), (324, 272)],
        [(308, 260), (274, 262), (244, 268)],
    ],
    upscale=3
)
