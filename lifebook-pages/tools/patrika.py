"""Make the paper, frames and pictures of the ivory-and-crimson book.

    python tools/patrika.py               everything
    python tools/patrika.py page su love  only these

Parts     page (the leaf with its border), head (panel over a chapter title), tail (tailpiece for a page that ends early), initial (ground of a first letter)
Pictures  the nine planets, the life-chapter scenes, numbers (the beads) and chart (the ground for Section One), each set in its carved window"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from ornament import *
import plates as P

K, PW, PH = P.K, P.PW, P.PH; OUT = os.path.join(P.ROOT, 'img', 'patrika'); Q = 1.5                                    # the relief is modelled 1.5 times finer than print
CRIMSON = '#8C1018'
down = lambda a, w, h: np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32'), 'F').resize((w, h), Image.LANCZOS)) for i in range(a.shape[-1])], -1)


def flat(R, c, seed=3, a=.03): n = P.noise(R.W, R.H, 3.2 * Q, seed) * .6 + P.noise(R.W, R.H, 40, seed + 1) * .7; return (hexc(c) * (1 + a * n[..., None])).astype('float32')
def goldleaf(R, seed=9): n = P.noise(R.W, R.H, 2.6 * Q, seed) * .5 + P.noise(R.W, R.H, 46, seed + 1); return np.clip(hexc('#CF9C40') * (1 + .055 * n[..., None]), 0, 1).astype('float32')
def lay(img, x, y, col, al): h, w = al.shape; Y, X = int(round(y * K)), int(round(x * K)); s = img[Y:Y + h, X:X + w]; a = al[:s.shape[0], :s.shape[1], None]; img[Y:Y + h, X:X + w] = s * (1 - a) + col[:s.shape[0], :s.shape[1]] * a


# ------------------------------------------------------------------ the leaf
def page():
    img = P.upto(P.paper(), 2480, round(2480 * 1754 / 1240)); B = 22.6; c = 12.0
    for x, y, w, h in ((0, 0, PW, 24), (0, PH - 24, PW, 24), (0, 24, 24, PH - 48), (PW - 24, 24, 24, PH - 48)):
        R = Relief(x, y, w, h, K * Q); top = w > h; g = flat(R, CRIMSON)
        R.frame(2.6, 2.6, PW - 2.6, PH - 2.6, .9, .6); R.frame(20.2, 20.2, PW - 20.2, PH - 20.2, 2.4, 1.5)
        if top:
            yc = c if y == 0 else PH - c; vine(R, [(24.5, yc), (PW - 24.5, yc)], 21, 6.7, start=1 if y == 0 else -1)
            for X in (c, PW - c): R.rosette(X, yc, 7.9, 8, mat=RUBY); [R.dome(X + sx * 7.2, yc + sy * 7.2, .75, .7) for sx in (-1, 1) for sy in (-1, 1)]
            for X in (22.2, PW - 22.2): pearls(R, [(X, yc - 6.4), (X, yc + 6.4)], 1.9, .55, GOLD)
        else: xc = c if x == 0 else PW - c; vine(R, [(xc, 24.5), (xc, PH - 24.5)], 21, 6.7, start=-1 if x == 0 else 1)
        col, _ = R.shade(g); W, H = round(w * K), round(h * K); col = down(col, W, H); yy = (np.arange(H) + .5) / K + y; xx = (np.arange(W) + .5) / K + x; e = np.minimum(np.minimum(xx[None], PW - xx[None]), np.minimum(yy[:, None], PH - yy[:, None])); lay(img, x, y, col, sm(B + .12, B - .12, e))
    yy, xx = (np.arange(img.shape[0]) + .5) / K, (np.arange(img.shape[1]) + .5) / K
    for y0 in range(0, img.shape[0], 512):  # the mount throws a soft shadow on the leaf; then two fine lines
        s = slice(y0, y0 + 512); e = np.minimum(np.minimum(xx[None], PW - xx[None]), np.minimum(yy[s, None], PH - yy[s, None])); inn = e > B; a = np.exp(-np.clip(e - B, 0, 99) / 2.6) * .34 * inn; t = img[s]; t = t * (1 - a[..., None] * np.array([.55, .85, 1], 'float32'))
        for at, w, c0 in ((25.6, .55, CRIMSON), (27.2, .3, '#B07A22')): m = np.clip((w / 2 - np.abs(e - at)) * K + .5, 0, 1)[..., None]; t = t * (1 - m) + hexc(c0) * m
        img[s] = t
    for fx in (0, 1):  # a spray in each inner corner
        for fy in (0, 1):
            x0, y0 = (PW - 52 if fx else 26), (PH - 52 if fy else 26); R = Relief(x0, y0, 26, 26, K * Q); X = lambda v: PW - v if fx else v; Y = lambda v: PH - v if fy else v; A = lambda a: np.arctan2(np.sin(a) * (-1 if fy else 1), np.cos(a) * (-1 if fx else 1)); tn = (-1 if fx else 1) * (-1 if fy else 1)
            R.lotus(X(30.6), Y(30.6), A(np.pi / 4), 7.6, RUBY)
            for a, b, t in ((40.5, 30.2, 1), (30.2, 40.5, -1)): R.stem([(X(32.5 if t > 0 else 30), Y(30 if t > 0 else 32.5)), (X(a), Y(b))], .42, .3); R.leaf(X(a - (2.6 if t > 0 else -.4)), Y(b + (.4 if t > 0 else -2.6)), A(.5 if t > 0 else 1.07), 5.4); R.curl(X(a - .2), Y(b - .1), A(0 if t > 0 else np.pi / 2), 1.7, t * tn, .3)
            n = round(26 * K); g = P.upto(img[round(y0 * K):round(y0 * K) + n, round(x0 * K):round(x0 * K) + n], R.W, R.H); col, cov = R.shade(g, drop=.3); lay(img, x0, y0, down(col, n, n), np.ones((n, n)))
    x0, y0 = PW / 2 - 62, PH - 48; R = Relief(x0, y0, 124, 20, K * Q); yc = PH - 36.2  # and one either side of the page number
    for d in (-1, 1): a = 0 if d > 0 else np.pi; x = PW / 2 + d * 16; R.lotus(x, yc, a, 6.2, RUBY); R.stem([(x + d * 5, yc), (x + d * 38, yc)], .42, .16); R.leaf(x + d * 9.5, yc, a - d * .55, 6); R.leaf(x + d * 9.5, yc, a + d * .55, 6); R.curl(x + d * 17, yc, a - d * .3, 1.7, -d, .28); R.curl(x + d * 17, yc, a + d * .3, 1.7, d, .28); R.dome(x + d * 27, yc, .9, .8); R.dome(x - d * 1.5, yc, .9, .8, PEARL)
    w, h = round(124 * K), round(20 * K); g = P.upto(img[round(y0 * K):round(y0 * K) + h, round(x0 * K):round(x0 * K) + w], R.W, R.H); col, _ = R.shade(g, drop=.3); lay(img, x0, y0, down(col, w, h), np.ones((h, w)))
    P.save(img, f'{OUT}/page.jpg', 91, foot=False)


# ------------------------------------------------------------------ carved windows
_frames = {}
def away(m, R, n):  # where the ground lies more than n points clear of a shape
    d, st = dist((m < .5).astype('float32'), R, n + 1.5); D = np.kron(d, np.ones((st, st), 'float32')); return np.pad(D, ((0, max(0, R.H - D.shape[0])), (0, max(0, R.W - D.shape[1]))), mode='edge')[:R.H, :R.W] > n


def frame(w, h, drop, foils, rmax):  # colour, cover and the outline of the opening, at print size
    if (w, h) in _frames: return _frames[w, h]
    R = Relief(0, 0, w, h, K * Q); CW, sill, top = 11.5, 11, 12.5; ax, aw = CW + 4.6, w - 2 * CW - 9.2; line = arch_line(aw, h - top - 3.4 - sill, drop - top, foils, ax, top); hole = mask_of(np.vstack([line, line[:1]]), R)
    yy, xx = ((np.arange(R.H) + .5) / R.k)[:, None], ((np.arange(R.W) + .5) / R.k)[None]; spring = drop - 1.5
    scrolls(R, ((hole < .5) & away(hole, R, 2.7) & (yy > 5.6) & (yy < spring - 1.8) & (xx > 5.6) & (xx < w - 5.6)).astype('float32'), rmax, half=w / 2)
    g = np.where((yy > spring)[..., None], flat(R, '#7A0C15'), goldleaf(R))
    R.frame(0, 0, w, h, 3.4, 2.0, base=.2); R.frame(3.7, 3.7, w - 3.7, h - 3.7, .9, .6)
    for x in (4.4, w - 4.4 - CW): column(R, x, CW, spring + 1, h - sill - 4); R.bar(x - .4, spring - 1.6, x + CW + .8, spring + 1.4, 1.8, base=.4)
    y1 = h - 3.4; y0 = y1 - sill; R.bar(3.4, y0 - .4, w - 3.4, y0 + 1.4, 1.); n = int((w - 9) / 7.4) | 1; u = (w - 9) / n  # the sill: a row of lotus petals
    for i in range(n): x = 4.5 + (i + .5) * u; R.petal(x, y0 + .8, np.pi / 2, sill - 2, u * .62, 1.6, GOLD, 0, 2.6); R.petal(x, y0 + 1.6, np.pi / 2, sill - 4.4, u * .4, 1.1, RUBY if i % 2 == 0 else LEAF, .8, 2.6)
    for i in range(n + 1): R.dome(4.5 + i * u, y1 - 1.6, .95, .9, PEARL)
    curve = line[1:-1]; R.stem(curve, 1.8, h=1.9, base=.3); pearls(R, curve, 2.75, 1.0, PEARL, 1.4, .9)
    c = w / 2; R.lotus(c, top + .5, -np.pi / 2, 9.5, RUBY, 1.2)
    col, cov = R.shade(g); al = np.maximum(1 - hole, cov); W, H = round(w * K), round(h * K); _frames[w, h] = (down(col, W, H), np.clip(down(al[..., None], W, H)[..., 0], 0, 1)); return _frames[w, h]


def window(art, w, h, drop=92, foils=5, rmax=17., depth=.62):  # art behind the frame, in the shade of the arch
    col, al = frame(w, h, drop, foils, rmax); H, W = al.shape; art = art[:H, :W]; sh = np.zeros_like(al); dx, dy = int(2.4 * K), int(4.2 * K); sh[dy:, dx:] = al[:-dy, :-dx]; sh = np.maximum(sh, al); s = np.clip(blur(sh, 2.6 * K) * .55 + blur(sh, 8 * K) * .6, 0, 1)[..., None] * depth
    return np.clip(art * (1 - s * (1 - art * .25)) * (1 - al[..., None]) + col * al[..., None], 0, 1)


# ------------------------------------------------------------------ panel, tailpiece, initial
def cartouche(cx, cy, w, h, e=30, foils=3):  # a long label with scalloped ends that come to a point
    a = np.linspace(-np.pi / 2, 0, foils + 1)[:-1]; pts = [np.array([w / 2 - e + (e - 7) * np.cos(q) ** .8 if q > -np.pi / 2 else w / 2 - e, h / 2 * np.sin(q)]) for q in a] + [np.array([w / 2 - 6, -4.2])]; arcs = []
    for p, q in zip(pts, pts[1:]): ch = np.hypot(*(q - p)); r = ch * .56; mid = (p + q) / 2; d = (q - p) / ch; nn = np.array([d[1], -d[0]]); o = mid - nn * np.sqrt(r * r - ch * ch / 4); a0, a1 = np.arctan2(*(p - o)[::-1]), np.arctan2(*(q - o)[::-1]); a1 += TAU if a1 < a0 else 0; arcs += [o + r * np.array([np.cos(t), np.sin(t)]) for t in np.linspace(a0, a1, 30)]
    A = np.array(arcs + [np.array([w / 2, 0])]); B = A[::-1] * [1, -1]; right = np.vstack([A, B[1:]]); left = right[::-1] * [-1, 1]; left = right * [-1, -1]; return np.vstack([right, left, right[:1]]) + np.array([cx, cy])


def head(w=493.5, h=122, name='head'):
    R = Relief(0, 0, w, h, K * Q); ln = cartouche(w / 2, h / 2, w - 62, h - 25); m = mask_of(ln, R); yy, xx = (np.arange(R.H) + .5) / R.k, (np.arange(R.W) + .5) / R.k; box = (yy[:, None] > 5.6) & (yy[:, None] < h - 5.6) & (xx[None] > 5.6) & (xx[None] < w - 5.6)
    lot = np.minimum(np.hypot(xx[None] - (w / 2 - (w - 62) / 2 - 5), yy[:, None] - h / 2), np.hypot(xx[None] - (w / 2 + (w - 62) / 2 + 5), yy[:, None] - h / 2)) > 12.5
    scrolls(R, (box & lot & away(m, R, 2.7)).astype('float32'), 14, half=w / 2)
    ivory = P.upto(P.paper()[300:300 + 260, 100:1100], R.W, R.H); g = np.where(m[..., None] > .5, ivory, flat(R, '#8C1018')); inner = cartouche(w / 2, h / 2, w - 74, h - 34); R.stem(inner, .34, base=.1)
    R.frame(0, 0, w, h, 3.2, 2., base=.2); R.frame(3.6, 3.6, w - 3.6, h - 3.6, .9, .6); R.stem(ln, 1.6, h=1.8, base=.3); pearls(R, ln, 2.7, .92, PEARL, 1.3, .9)
    for x, a in ((w / 2 - (w - 62) / 2, np.pi), (w / 2 + (w - 62) / 2, 0)): R.lotus(x, h / 2, a, 11, RUBY, .6)
    col, _ = R.shade(g, drop=.45); P.save(down(col, round(w * K), round(h * K)), f'{OUT}/{name}.jpg', 93)


def cut(R, name, w, h):  # a piece of gold work with nothing behind it
    white = np.ones((R.H, R.W, 3), 'float32'); col, cov = R.shade(white, drop=0); W, H = round(w * K * Q), round(h * K * Q); c = cov[..., None]; rgb = np.where(c > .02, np.clip((col - (1 - c)) / np.maximum(c, .02), 0, 1), hexc('#C68E32')); pre = down(np.concatenate([rgb * np.maximum(c, .02), np.maximum(c, .02), c], 2), W, H)
    out = np.concatenate([pre[..., :3] / np.maximum(pre[..., 3:4], 1e-3), pre[..., 4:]], 2); os.makedirs(OUT, exist_ok=True); Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(f'{OUT}/{name}.png', optimize=True); print(name + '.png', W, H, os.path.getsize(f'{OUT}/{name}.png') // 1024, 'KB')


def tail(w=190, h=54):
    R = Relief(0, 0, w, h, K * Q * 1.4); c = w / 2; y = h * .56; R.lotus(c, y, -np.pi / 2, 17, RUBY, .4); [R.petal(c, y + .5, np.pi / 2 + a, 9 if a == 0 else 7.5, 2.6, 1.4, GOLD, .2, 1.8) for a in (-.75, 0, .75)]; R.dome(c, y + 13, 1.3, 1.2, PEARL)
    for d in (-1, 1):
        t = np.linspace(0, 1, 90); X = c + d * (6 + 74 * t); Yv = y + 1.5 - 8.5 * np.sin(t * np.pi * 1.55) * (1 - .45 * t); R.stem(np.stack([X, Yv], 1), .85, .4); i = lambda q: (X[int(q * 89)], Yv[int(q * 89)])
        for q, a, L in ((.12, -1.0, 9.5), (.26, .85, 8.5), (.46, -.75, 8.5), (.6, .9, 7.5), (.8, -.8, 6)): R.leaf(*i(q), a if d > 0 else np.pi - a, L)
        R.curl(*i(.36), -.5 if d > 0 else np.pi + .5, 4.3, -d, .45); R.curl(*i(.7), .7 if d > 0 else np.pi - .7, 3.4, d, .4); R.lotus(*i(1.), 0.25 if d > 0 else np.pi - .25, 6.5, RUBY, .2)
    cut(R, 'tail', w, h)


def rules():  # the lines under headings: one that starts from a lotus, one that grows both ways from it
    for name, w in (('rule', 235), ('rule3', 493.5)): R = Relief(0, 0, w, 11, K * Q * 1.4); R.lotus(6.2, 7.6, -np.pi / 2, 6.4, RUBY); R.stem([(6.2, 8.6), (w - 2, 8.6)], .5, .2, base=-.1); R.leaf(12.5, 8.4, -.5, 6.4); R.curl(19, 8.6, -.35, 2.0, -1, .3); R.leaf(24.5, 8.4, -.42, 4.6); R.dome(32, 8.6, .95, .9, PEARL); R.dome(w - 2, 8.6, .55, .5); cut(R, name, w, 11)
    R = Relief(0, 0, 340, 13, K * Q * 1.4); c = 170; R.lotus(c, 9.4, -np.pi / 2, 7.8, RUBY)
    for d in (-1, 1):
        A = lambda a: a if d > 0 else np.pi - a
        R.stem([(c + d * 2, 10.2), (c + d * 168, 10.2)], .55, .16, base=-.1); R.leaf(c + d * 7.5, 10, A(-.5), 7); R.curl(c + d * 15, 10.2, A(-.35), 2.2, -d, .32); R.leaf(c + d * 21, 10, A(-.42), 5.2); R.dome(c + d * 29, 10.2, 1., .9, PEARL); R.dome(c + d * 168, 10.2, .55, .5)
    cut(R, 'rule2', 340, 13)


def strip(w=493.5, h=3.4):  # the beaded foot of a table's head
    R = Relief(0, 0, w, h, K * Q * 1.4); R.bar(0, h - .9, w, h, .5); [R.dome((i + .5) * 2.2, 1.35, .82, .8) for i in range(int(w / 2.2) + 1)]; col, _ = R.shade(flat(R, CRIMSON), drop=.4); P.save(down(col, round(w * K * 1.4), round(h * K * 1.4)), f'{OUT}/strip.jpg', 94)


def square(name, diamond, s=150., b=9.):  # the ground of a chart: a gold frame with a lotus at each corner; the houses in two tints
    w = s + 2 * b; R = Relief(-b, -b, w, w, K * Q * 1.5); xx, yy = ((np.arange(R.W) + .5) / R.k - b)[None], ((np.arange(R.H) + .5) / R.k - b)[:, None]; inside = (xx > 0) & (xx < s) & (yy > 0) & (yy < s)
    if diamond: u, v = xx / s, yy / s; kite = np.abs(u - .5) + np.abs(v - .5) < .5; tint = kite
    else: tint = ((np.floor(xx / s * 3) + np.floor(yy / s * 3)) % 2 == 0)
    n = (P.noise(R.W, R.H, 5, 4) * .5 + P.noise(R.W, R.H, 60, 5))[..., None] * .008; g = np.where(inside[..., None], np.where(tint[..., None], hexc('#FFF6DD'), hexc('#FBE2A4')) * (1 + n), flat(R, CRIMSON)).astype('float32')
    R.frame(-b, -b, s + b, s + b, 2.3, 1.5); R.frame(-2.1, -2.1, s + 2.1, s + 2.1, 2.1, 1.3); m = -b + 4.6
    for i in range(1, int(s / 5.6) + 1):
        q = m + (s + 2 * (b - 4.6)) * i / (int(s / 5.6) + 1); [R.dome(X, Y, 1.15 if i % 2 else .75, 1., PEARL if i % 2 else GOLD) for X, Y in ((q, m), (q, s - m), (m, q), (s - m, q))]
    for X in (m, s - m):
        for Y in (m, s - m): R.rosette(X, Y, 7.4, 8, base=.6)
    col, _ = R.shade(g, drop=.45); P.save(down(col, 920, 920), f'{OUT}/{name}.jpg', 93)


def panel(w=72., c=18.):  # nine-slice frame for verses and quotations
    R = Relief(0, 0, w, w, K * Q * 1.6); R.frame(1, 1, w - 1, w - 1, 1.5, .9); R.frame(4.2, 4.2, w - 4.2, w - 4.2, .55, .4)
    for fx in (0, 1):
        for fy in (0, 1): X = lambda v: w - v if fx else v; Y = lambda v: w - v if fy else v; A = lambda a: np.arctan2(np.sin(a) * (-1 if fy else 1), np.cos(a) * (-1 if fx else 1)); R.lotus(X(3.6), Y(3.6), A(np.pi / 4), 7.6, RUBY, .5); R.leaf(X(9.5), Y(4.2), A(.35), 6, base=.2); R.leaf(X(4.2), Y(9.5), A(np.pi / 2 - .35), 6, base=.2)
    g = np.broadcast_to(hexc('#FBEBC2'), (R.H, R.W, 3)).astype('float32'); col, _ = R.shade(g, drop=.25); P.save(down(col, 720, 720), f'{OUT}/panel.jpg', 95)


def title(w=493.5, h=758.):  # the title page: a doorway with the page itself standing in it
    a = P.light(P.upto(P.paper(), 2480, 3508)[:round(h * K), :round(w * K)], w / 2, 300, 420, '#FFFBEF', .7); P.save(window(a, w, h, 138, 6, 25., .34), f'{OUT}/title.jpg', 92)


def initial(w=34):
    R = Relief(0, 0, w, w, K * Q * 1.3); g = flat(R, '#8C1018'); R.frame(0, 0, w, w, 1.7, 1.1); R.frame(2.5, 2.5, w - 2.5, w - 2.5, .5, .4)
    for sx in (0, 1):
        for sy in (0, 1): X = lambda v: w - v if sx else v; A = lambda a: np.arctan2(np.sin(a) * (-1 if sy else 1), np.cos(a) * (-1 if sx else 1)); Y = lambda v: w - v if sy else v; R.lotus(X(3.6), Y(3.6), A(np.pi / 4), 4.6, PEARL); R.leaf(X(8.4), Y(4.6), A(.12), 4.2); R.leaf(X(4.6), Y(8.4), A(np.pi / 2 - .12), 4.2)
    col, _ = R.shade(g); P.save(down(col, 220, 220), f'{OUT}/initial.jpg', 94)


# ------------------------------------------------------------------ the pictures
SKY = [(0, '#4E0710'), (.42, '#8C1219'), (.76, '#C0401F'), (1, '#E58A38')]
def sky(w, h, s=SKY, seed=31): W, H = round(w * K), round(h * K); return np.clip(P.field(W, H, [(a * h, c) for a, c in s], h) * (1 + P.fibres(W, H, seed, .006)), 0, 1).astype('float32')
WW, WH = 493.5, 250


def lifted(k):  # a night picture taken out of its black ground: its own colours, and what of it is solid
    im = np.asarray(Image.open(f'{P.ROOT}/img/areas/{k}.jpg').convert('RGB').resize((2025, 1080), Image.LANCZOS)).astype('float32') / 255; lum = im.max(2); H, W = lum.shape; yy = np.arange(H, dtype='float32')[:, None]
    if k == 'self':  # the Earth: everything under the bright line of its air
        top = np.argmax(blur(im[..., 2], 2) > .3, 0).astype('float64'); x = np.arange(W); ok = top > 300; q = np.polyfit(x[ok], top[ok], 4); limb = np.polyval(q, x)[None] + 9; m = sm(-2, 3, yy - limb); col = np.clip(im * 1.9, 0, 1) ** .8; air = np.exp(-np.clip(limb - yy, 0, 999) / 16) * (1 - m); rim = np.exp(-np.clip(yy - limb, 0, 999) / 26) * m; col = 1 - (1 - col) * (1 - rim[..., None] * np.array([.75, .85, .95]) * .8); return col, m, air[..., None] * np.array([1, .86, .72]) * .9
    if k == 'wealth':  # the coins, with the dark parts of their faces filled in
        m = blur((blur(lum, 1) > .085).astype('float32'), 5) > .2; m = blur(m.astype('float32'), 5) > .8; g = Image.fromarray(np.where(np.pad(m, ((1, 0), (1, 1))), 255, 0).astype('uint8')).copy(); ImageDraw.floodfill(g, (0, 0), 128); m = sm(.62, .95, blur((np.asarray(g)[1:, 1:-1] != 128).astype('float32'), 4));  # drawn in a little, to leave the dark fringe behind
        X, Y = np.arange(W)[None] * .991 + 25, yy * .991 - 83; ell = lambda cx, cy, a, b: (X - cx) ** 2 / a ** 2 + (Y - cy) ** 2 / b ** 2 < 1  # which of it is coin and which is reflection, in pixels of the finished window
        lying = lambda cx, cy, a, b, t: ell(cx, cy, a, b) | ell(cx, cy + t, a, b) | ((np.abs(X - cx) < a) & (Y > cy) & (Y < cy + t))
        stack = lambda x0, x1, y, b: (X > x0 - 14) & (X < x1 + 14) & (Y < y + b * np.sqrt(np.clip(1 - ((X - (x0 + x1) / 2) / ((x1 - x0) / 2 + 8)) ** 2, 0, 1)))
        coin = stack(236, 556, 716, 51) | stack(1404, 1722, 690, 48) | lying(607, 864, 191, 61, 24) | lying(1420, 773, 173, 64, 23) | lying(1323, 902, 196, 63, 24) | ell(985, 691, 180, 189); m = m * blur(coin.astype('float32'), 1.5)
        col = np.clip(im * np.array([2.0, 1.95, 1.7]), 0, 1) ** .84; return col + hexc('#3A1206') * .35 * (1 - np.clip(im * 2.4, 0, 1)), m, np.clip(col - .05, 0, 1) * (1 - m[..., None]) * np.array([.74, .58, .34])
    b = blur(lum, 2); xs = np.arange(W); line0 = np.full(W, H, 'float64')  # the mountain: walking up each column from the dark, the first bright sky met is its edge
    for x in xs:
        c = b[:, x]; lo = 318 + .5 * max(0, abs(x - 1062) - 60); y = np.arange(int(lo), 900); up = np.array([c[max(0, v - 16):v - 3].mean() - c[v + 3:v + 16].mean() for v in y]); up /= np.array([c[max(0, v - 16):v - 3].mean() + .004 for v in y]); line0[x] = y[np.argmax(up > .5)] if (up > .5).any() else y[np.argmax(up)]
    near = np.median(np.concatenate([lum[:, 40:160], lum[:, -160:-40]], 1), 1); near = np.maximum.accumulate(blur(np.repeat(near[:, None], 8, 1), 3)[:, 0]); hit = blur(((b < .62 * near[:, None]) & (yy > 300)).astype('float32'), 3) > .8  # about the peak the sky is too dark for that, so it is compared with the sky at the sides
    first = np.where((xs > 745) & (xs < 1365) & hit.any(0), np.argmax(hit, 0), line0)
    line = np.median(np.lib.stride_tricks.sliding_window_view(np.pad(first, 10, mode='edge'), 21), 1); line = line + 2.5; m = sm(-1.5, 1.5, yy - line[None]); xx = np.arange(W)[None]; r = np.hypot(xx - 1030, yy - 122); j = sm(79, 76, r); return np.where(j[..., None] > 0, np.clip(im * 1.12, 0, 1), hexc('#3B0810') * (1 - .25 * sm(0, 500, yy - line[None]))[..., None] + np.clip(im * 2.6, 0, 1) * np.array([1, .86, .6]) * sm(1, 7, yy - line[None])[..., None]), np.maximum(m, j), (np.exp(-np.clip(r - 76, 0, 999) / 60) * (1 - m) * .5)[..., None] * np.array([1, .8, .55])


def raised(bg, k, x, y, wide):
    col, m, g = lifted(k); H, W = m.shape; pack = np.concatenate([col * m[..., None], m[..., None], np.broadcast_to(g, (H, W, 3))], 2).astype('float32'); X = np.clip(P.warp(pack, bg.shape[1], bg.shape[0], (x + wide / 2) * K, (y + wide * H / W / 2) * K, wide * K / W, W / 2, H / 2), 0, 1); return np.clip((1 - (1 - bg) * (1 - X[..., 4:])) * (1 - X[..., 3:4]) + X[..., :3], 0, 1)


def picture(k):
    if k in P.PLANETS:
        x = 382 if k in P.RIGHT else 111.5; L = dict(night=hexc('#4A0810'), stars=False, shadow=0, cast=(0, 0, 0), glow='screen', halo=.8, ringfill=.85); a = P.planet(P.light(sky(WW, WH), x, 126, 230, '#D8542A', .5), k, x, 126, 78, L)
    elif k == 'love': a = P.cutout(P.light(sky(WW, WH, [(0, '#740C15'), (1, '#A81A1E')]), 246, 140, 300, '#C93A28', .6), 'varmala', 246, 126, 446)
    elif k == 'home': a = P.cutout(P.light(sky(WW, WH, [(0, '#7E0F18'), (.4, '#B72C1E'), (.72, '#E88A34'), (.86, '#F4BC62'), (1, '#D98A3C')]), 246, 176, 260, '#FFD98A', .75), 'banyan', 246, 130, 452, side=.09)
    elif k == 'creativity': a = P.cutout(P.light(sky(WW, WH, [(0, '#7E0F18'), (.5, '#B72C1E'), (.8, '#E2873A'), (1, '#EDB058')]), 246, 130, 260, '#F2A24A', .8), 'shoot', 246, 130, 452, side=.09)
    elif k == 'health': a = P.cutout(P.light(sky(WW, WH, [(0, '#8A2A16'), (.45, '#CC7430'), (.8, '#EDBE6C'), (1, '#F3CF86')]), 246, 130, 300, '#FBE2AC', .7), 'apothecary', 246, 126, 448, side=.05)
    elif k == 'self': a = raised(P.light(sky(WW, WH, [(0, '#5A0811'), (.35, '#9A171B'), (.6, '#D9642E'), (1, '#F2B35C')]), 246, 140, 300, '#F6A24E', .6), 'self', -4, -20, 502)
    elif k == 'wealth': a = raised(P.light(sky(WW, WH, [(0, '#56080F'), (.45, '#A3191C'), (.62, '#BE3A1F'), (.70, '#8A1217'), (1, '#4E0810')]), 246, 130, 250, '#E0672B', .8), 'wealth', 6, -20, 482)
    elif k == 'career': a = raised(P.light(sky(WW, WH, [(0, '#5A0811'), (.35, '#A21A1C'), (.65, '#DE6A2E'), (.88, '#F6BE68'), (1, '#F6BE68')]), 240, 170, 260, '#FBD48A', .6), 'career', -4, 12, 502)
    else: a = P.night(sky(WW, WH, [(0, '#3E0610'), (.6, '#7A0F18'), (1, '#A32A1C')]), f'img/areas/{k}.jpg', -4, -6, 502, np.array([1.02, .96, .9]), (0, 0, 0, 0))
    return window(a, WW, WH)


def kundli(a, w, h, cy=300., s=214.):  # the birth chart itself, struck in gold inside a sixteen-petalled lotus; its planets are lettered in by the book
    R = Relief(0, 0, w, h, K * Q); c = w / 2; x0, x1, y0, y1 = c - s / 2, c + s / 2, cy - s / 2, cy + s / 2
    at = lambda r, q: (c + r * np.cos(q), cy + r * np.sin(q))
    vein = lambda q, r0, r1, w, r, base: R.stem([at(r0 + (r1 - r0) * t, q + w * (1 - t ** 1.7) * (.72 + .55 * np.sin(np.pi * t ** .8))) for t in np.linspace(0, 1, 26)], r, r * .4, h=.5, base=base)
    for i in range(16):  # two rings of pointed petals behind the ring: engraved gold, and before it ruby rimmed in gold
        q = (i + .5) / 16 * TAU; R.petal(*at(140.5, q), q, 49, 27, 1.3, GOLD, 0., 1.5)
        for d in (-1, -.5, 0, .5, 1): vein(q, 149, 184 - 15 * abs(d), d * .078, .27, 1.02)
        R.dome(*at(191, q), 1.5, 1.4, PEARL)
    for i in range(16):
        q = i / 16 * TAU; R.petal(*at(139.5, q), q, 42.5, 24.5, 1.4, GOLD, .9, 1.5); R.petal(*at(140.5, q), q, 37.2, 19.4, 1.2, RUBY, 1.6, 1.55)
        for d in (-1, 0, 1): vein(q, 148, 173 - 6 * abs(d), d * .05, .3, 2.6)
        R.dome(*at(183.4, q), 1.2, 1.1, RUBY)
    for r, t in ((147, 1.1), (139.6, .8)): q = np.linspace(0, TAU, 500); R.stem(np.stack(at(r, q), 1), t, base=2.9)
    for i in range(112): R.dome(*at(143.3, i / 112 * TAU), 1.75, 1.7, (RUBY, PEARL)[i % 2], 2.9)
    g = a.copy(); G = P.upto(g, R.W, R.H); yy, xx = ((np.arange(R.H) + .5) / R.k)[:, None], ((np.arange(R.W) + .5) / R.k)[None]; ins = ((xx > x0) & (xx < x1) & (yy > y0) & (yy < y1))[..., None]; kite = (np.abs((xx - c) / s) + np.abs((yy - cy) / s) < .5)[..., None]; G = np.where(((xx - c) ** 2 + (yy - cy) ** 2 < 143 ** 2)[..., None], hexc('#6B0912') * (1 + .25 * np.exp(-((xx - c) ** 2 + (yy - cy) ** 2) / 9000))[..., None], G); G = np.where(ins, np.where(kite, hexc('#7A0C15'), hexc('#5A0710')), G).astype('float32')
    for P0 in ([(x0, y0), (x1, y1)], [(x1, y0), (x0, y1)], [(c, y0), (x1, cy), (c, y1), (x0, cy), (c, y0)]): R.stem(P0, .95, h=1.1, base=.3)
    R.frame(x0 - 2.6, y0 - 2.6, x1 + 2.6, y1 + 2.6, 2.8, 1.9, base=3.2)
    for X, Y, r in ((x0, y0, 9), (x1, y0, 9), (x0, y1, 9), (x1, y1, 9), (c, y0, 6.4), (c, y1, 6.4), (x0, cy, 6.4), (x1, cy, 6.4), (c, cy, 9.5)): R.rosette(X, Y, r, 8, np.pi / 8, base=3.6)
    for i in range(4):
        q = i / 4 * TAU; o = np.array(at(113.5, q)); R.lotus(*o, q, 11.5, RUBY, .3); t = np.array([-np.sin(q), np.cos(q)]); n = np.array([np.cos(q), np.sin(q)])
        for sg in (-1, 1): R.stem([o + t * sg * 7, o + t * sg * 22 + n * 5, o + t * sg * 40 + n * 1.5, o + t * sg * 60 - n * .5], .55, .22, base=.3); R.leaf(*(o + t * sg * 13 + n * 2), q + sg * 1.05, 9.5, base=.4); R.leaf(*(o + t * sg * 27 + n * 4.5), q + sg * 1.35, 8, base=.4); R.leaf(*(o + t * sg * 40 + n * 1.5), q + sg * 1.5, 6.5, base=.4); R.dome(*(o + t * sg * 20 + n * 12), 1.4, 1.2, PEARL)
    for u, v in ((.25, .25), (.75, .25), (.25, .75), (.75, .75)): R.dome(x0 + u * s, y0 + v * s, 2, 1.7, PEARL, 1.)
    col, _ = R.shade(G, drop=.6); return down(col, a.shape[1], a.shape[0])


def tall(k, w=431, h=566):
    if k == 'numbers': a = P.cutout(P.light(sky(w, h, [(0, '#EDA935'), (1, '#F7D486')]), 210, 250, 380, '#FCE7B4', .85), 'beads', 217, 312, 384)
    else: a = kundli(P.light(sky(w, h, [(0, '#4E0710'), (.5, '#8C1219'), (.85, '#B93A1E'), (1, '#D8752E')]), w / 2, 318, 330, '#D8542A', .75), w, h, 318.)
    return window(a, w, h, 122, 5, 22.)


PARTS = dict(page=page, head=head, index=lambda: head(h=92, name='index'), tail=tail, initial=initial, rules=rules, strip=strip, rasi=lambda: square('rasi', True), grid=lambda: square('grid', False), panel=panel, title=title)
if __name__ == '__main__':
    want = sys.argv[1:] or list(PARTS) + P.PLANETS + ['self', 'health', 'creativity', 'career', 'wealth', 'love', 'home', 'mind', 'dharma', 'numbers', 'chart']
    for k in want: PARTS[k]() if k in PARTS else P.save(tall(k) if k in ('numbers', 'chart') else picture(k), f'{OUT}/{k}.jpg')
