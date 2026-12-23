"""Shared tools for the pictures: the ivory paper, the planets cut from their plates, the still lifes with their shadows, the night scenes.
tools/patrika.py uses these to set every picture in its carved window.
Planets are cut from their original plates (img/planets), still lifes from the cut-outs in ../lifebook-art/cut (see render.py there)."""
import os
import numpy as np
from PIL import Image, ImageFile

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..')); CUT = os.path.normpath(os.path.join(ROOT, '..', 'lifebook-art', 'cut'))
PW, PH = 595.5, 842.25; K = 2480 / PW                                                  # page points; pixels per point in the artwork (300 to the inch)
PS = 2540 / 535.9                                                                      # pixels per point in the original planet plates
DISC = {**{k: (1946, 703, 490, 474) for k in ('ju', 'ke', 'ma')}, **{k: (594, 703, 490, 474) for k in ('me', 'mo', 've')}, 'ra': (597, 703, 489, 469), 'su': (1939, 702.5, 427, 414), 'sa': (1934, 702.5, 319, 307.5)}
ImageFile.MAXBLOCK = 1 << 24  # room for small pictures at high quality
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


# ------------------------------------------------------------------ papers
def noise(w, h, cell, seed, stretch=(1, 1)):
    r = np.random.default_rng(seed); g = r.normal(size=(max(2, int(h / cell / stretch[1]) + 2), max(2, int(w / cell / stretch[0]) + 2))).astype('float32')
    return np.asarray(Image.fromarray(g, 'F').resize((w, h), Image.BICUBIC))


def field(w, h, stops, axis_h=None):  # a vertical wash through (y in points, colour) stops
    y = np.arange(h) / (h - 1) * (axis_h or PH); xs = [s[0] for s in stops]; cs = np.array([hexc(s[1]) for s in stops])
    return np.repeat(np.stack([np.interp(y, xs, cs[:, i]) for i in range(3)], 1)[:, None, :], w, 1).astype('float32')


def fibres(w, h, seed, a):  # handmade paper: soft mottling, fine tooth, a few long fibres
    n = noise(w, h, 90, seed) * .5 + noise(w, h, 22, seed + 1) * .3 + noise(w, h, 2.2, seed + 2) * .45 + noise(w, h, 5, seed + 3, (6, 1)) * .3 + noise(w, h, 5, seed + 4, (1, 6)) * .25
    return (n * a)[..., None]


def paper(w=1240, h=1754):
    yy, xx = np.mgrid[0:h, 0:w].astype('float32'); u, v = xx / w - .5, yy / h - .5; d = np.sqrt((u / .5) ** 2 + (v / .5) ** 2); a = field(w, h, [(0, '#FBF3E1'), (PH, '#F8EDD6')])
    return np.clip(a * (1 - .035 * sm(.7, 1.45, d))[..., None] * (1 + fibres(w, h, 3, .0065) * np.array([1, 1.1, 1.5])), 0, 1).astype('float32')


def upto(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32'), 'F').resize((w, h), Image.BICUBIC)) for i in range(3)], -1)


# ------------------------------------------------------------------ laying things in
def warp(img, w, h, cx, cy, k, ax, ay):  # sample img so that its point (ax, ay) lands on (cx, cy); k = page pixels per image pixel
    H, W = img.shape[:2]; im = [Image.fromarray(img[..., i].astype('float32'), 'F') for i in range(img.shape[2])]; f = 1 / k
    if k < .75: im = [m.resize((round(W * k), round(H * k)), Image.LANCZOS) for m in im]; ax, ay, f = ax * im[0].width / W, ay * im[0].height / H, 1.0
    return np.stack([np.asarray(m.transform((w, h), Image.AFFINE, (f, 0, ax - cx * f, 0, f, ay - cy * f), Image.BICUBIC)) for m in im], -1)


def blur(a, r): return np.asarray(Image.fromarray(a.astype('float32'), 'F').resize((max(2, int(a.shape[1] / r)), max(2, int(a.shape[0] / r))), Image.BOX).resize((a.shape[1], a.shape[0]), Image.BICUBIC))


def saturn(rgb):  # its rings: an ellipse round the globe, seen at a slant; solid where there is ring, open where there is none
    H, W = rgb.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; cx, cy, *_ = DISC['sa']; t = np.radians(15.6); X, Y = xx - cx, yy - cy; a, b = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t)
    rho = np.sqrt((a / 735) ** 2 + (b / 262) ** 2); return sm(1.03, 1.01, rho) * sm(.40, .47, rho), rho


def planet(bg, key, cx, cy, r, look):  # cx, cy, r in page points
    h, w = bg.shape[:2]; src = np.asarray(Image.open(f'{ROOT}/img/planets/{key}.jpg').convert('RGB')).astype('float32') / 255; H, W = src.shape[:2]
    ax, ay, rx, ry = DISC[key]; k = r * K / (490 if key != 'su' and key != 'sa' else {'su': 490, 'sa': 490}[key])
    yy, xx = np.mgrid[0:H, 0:W].astype('float32'); rho = np.sqrt(((xx - ax) / rx) ** 2 + ((yy - ay) / ry) ** 2); body = sm(1.0, 1 - 3.5 / rx, rho)
    if key == 'sa': rings, rr = saturn(src); lum = src.max(2); body = np.maximum(body, rings * np.maximum(sm(.035, .16, lum), .72 * sm(1.01, .99, rr) * sm(.45, .5, rr) * (lum < .1) * look.get('ringfill', 0)))
    edge = np.minimum.reduce([sm(0, 90, yy + 60), sm(0, 260, H - yy), sm(0, 30, xx + 25), sm(0, 30, W - xx + 25)]); glow = src * (1 - body)[..., None] * edge[..., None]
    if key != 'ke': glow = glow * sm(2.5, 1.9, rho)[..., None]
    lum = glow.max(2, keepdims=True); stars = (lum[..., 0] > .05) & (rho > 2.0) if look['stars'] else np.zeros_like(rho, bool)
    pack = np.concatenate([1 - (1 - src) * (1 - look['night']), body[..., None], glow], 2); X = np.clip(warp(pack, w, h, cx * K, cy * K, k, ax, ay), 0, 1); B, M, G = X[..., :3], X[..., 3:4], X[..., 4:]
    out = bg
    shines = key in ('su', 'ra')
    if look['shadow'] and not shines:  # it hangs just above the paper, lit from its bright side
        side = 1 if ax > 1000 else -1; m = M[..., 0]; s = np.zeros_like(m); dx, dy = int(side * 13 * K), int(17 * K); s[dy:, max(0, dx):w + min(0, dx)] = m[:-dy, max(0, -dx):w - max(0, dx)]
        out = out * (1 - np.clip(blur(blur(s, 13 * K), 7 * K), 0, 1)[..., None] * look['shadow'] * (1 - np.array(look['cast'])))
    if look['glow'] == 'veil' and shines:  # light as a tint of its own colour: shows on a pale page
        a = np.clip(G.max(2, keepdims=True) * 1.25, 0, 1) ** .8; col = np.clip(G / np.maximum(G.max(2, keepdims=True), 1e-3), 0, 1); col = col * (1 - look['warm']) + look['warm'] * hexc('#F7931E' if key == 'su' else '#FFFFFF'); out = out * (1 - a) + col * a
        if key == 'su': core = np.clip(1 - (np.hypot((np.arange(w)[None] - cx * K), (np.arange(h)[:, None] - cy * K)) / (r * 1.75 * K)), 0, 1)[..., None] ** 1.6; out = 1 - (1 - out) * (1 - core * .5 * np.array([1, .82, .45]))
    elif look['glow'] == 'screen': out = 1 - (1 - out) * (1 - G * (1.0 if shines else look.get('halo', .8)))
    return np.clip(out * (1 - M) + B * M, 0, 1)


def settle(a, bg, y0, y1):  # let the foot of a picture go back to bare paper before it ends
    y = np.arange(a.shape[0])[:, None, None] / K; return bg + (a - bg) * sm(y1, y0, y)


def cutout(bg, name, cx, cy, wide, fade=None, dark=1.0, gain=(1, 1, 1), side=.02):  # a still life with its own shadow; cx, cy = where its centre goes, wide = its width in points
    h, w = bg.shape[:2]; im = np.asarray(Image.open(f'{CUT}/{name}.png').convert('RGBA')).astype('float32') / 255; H, W = im.shape[:2]
    if fade: yy = np.arange(H)[:, None] / H; im = im.copy(); im[..., 3] *= sm(fade[1], fade[0], yy)
    xx = np.arange(W)[None] / W; im = im.copy(); im[..., 3] *= sm(0, side, xx) * sm(0, side, 1 - xx)
    im = np.concatenate([im[..., :3] * im[..., 3:4], im[..., 3:4]], 2); X = np.clip(warp(im, w, h, cx * K, cy * K, wide * K / W, W / 2, H / 2), 0, 1); a = X[..., 3:4]
    return np.clip(bg * (1 - a * dark) + X[..., :3] * np.array(gain), 0, 1)


def night(bg, path, x, y, wide, shade, fades=(0, 0, .16, 0)):  # a night scene whose darkness becomes the page's own colour
    h, w = bg.shape[:2]; im = np.asarray(Image.open(f'{ROOT}/{path}').convert('RGB')).astype('float32') / 255; H, W = im.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype('float32'); t, r_, b, l = fades
    m = np.ones((H, W), 'float32')
    if b: m *= sm(0, b * H, H - yy)
    if t: m *= sm(0, t * H, yy)
    if l: m *= sm(0, l * W, xx)
    if r_: m *= sm(0, r_ * W, W - xx)
    X = np.clip(warp(im * m[..., None], w, h, (x + wide / 2) * K, (y + wide * H / W / 2) * K, wide * K / W, W / 2, H / 2), 0, 1); return np.clip(1 - (1 - bg) * (1 - X * shade), 0, 1)


def light(bg, cx, cy, r, col, a):  # a pool of light on the paper
    h, w = bg.shape[:2]; d = np.hypot(np.arange(w)[None] - cx * K, np.arange(h)[:, None] - cy * K) / (r * K); return np.clip(bg + (hexc(col) - bg) * (np.clip(1 - d, 0, 1) ** 1.5)[..., None] * a, 0, 1)


def save(a, path, q=93, foot=True):
    if foot and a.shape[1] == 2480: end = a.shape[0] / K; a = settle(a, upto(paper(), 2480, round(2480 * 1754 / 1240))[:a.shape[0]], end - 62, end - 4)
    os.makedirs(os.path.dirname(path), exist_ok=True); r = np.random.default_rng(5); a = a + r.uniform(-.5, .5, a.shape) / 255
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).save(path, quality=q, subsampling=0, optimize=True); print(os.path.relpath(path, ROOT), a.shape[1], a.shape[0], os.path.getsize(path) // 1024, 'KB')


PLANETS = ['su', 'mo', 'ma', 'me', 'ju', 've', 'sa', 'ra', 'ke']; RIGHT = ('su', 'ma', 'ju', 'sa', 'ke')  # these stand at the right of their window
