"""The gold work of the ivory-and-crimson pages: vines, lotuses, pearls and mouldings, modelled as low relief and lit like real gold leaf.

Everything is drawn into a Relief: a height map plus a material for every pixel (gold, ruby enamel, emerald enamel, pearl).
shade() then lights the whole relief from the upper left, so one light falls on everything on the page.  Units are page points."""
import numpy as np
from PIL import Image, ImageFilter

TAU = np.pi * 2; GOLD, RUBY, LEAF, PEARL = 1, 2, 3, 4
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'float32') / 255
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def blur(a, r):  # gaussian, by three box passes on each axis
    r = max(1, int(round(r))); b = a.astype('float32')
    for _ in range(3):
        for ax in (0, 1):
            p = np.pad(b, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); c = np.cumsum(p, ax, dtype='float64'); n = 2 * r + 1
            b = ((np.take(c, range(n, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - n), ax)) / n).astype('float32')
    return b


class Relief:
    def __init__(s, x, y, w, h, k):  # window of the page in points, k pixels per point
        s.x, s.y, s.w, s.h, s.k = x, y, w, h, k; s.W, s.H = int(round(w * k)), int(round(h * k)); s.z = np.zeros((s.H, s.W), 'float32'); s.m = np.zeros((s.H, s.W), 'uint8')

    def _box(s, x0, y0, x1, y1):
        a, b = max(0, int((x0 - s.x) * s.k) - 1), max(0, int((y0 - s.y) * s.k) - 1); c, d = min(s.W, int((x1 - s.x) * s.k) + 2), min(s.H, int((y1 - s.y) * s.k) + 2)
        if a >= c or b >= d: return None
        X = (np.arange(a, c, dtype='float32') + .5) / s.k + s.x; Y = (np.arange(b, d, dtype='float32') + .5) / s.k + s.y; return (slice(b, d), slice(a, c)), X[None, :], Y[:, None]

    def _put(s, sl, z, inside, mat):
        cur = s.z[sl]; up = inside & (z > cur); s.z[sl] = np.where(up, z, cur); s.m[sl] = np.where(up, mat, s.m[sl])

    def dome(s, x, y, r, h=1., mat=GOLD, base=0.):
        g = s._box(x - r, y - r, x + r, y + r)
        if g: sl, X, Y = g; q = ((X - x) ** 2 + (Y - y) ** 2) / (r * r); s._put(sl, base + h * np.sqrt(np.clip(1 - q, 0, 1)), q < 1, mat)

    def petal(s, x, y, ang, L, w, h=1., mat=GOLD, base=0., tip=1.6, rib=0., cup=0.):  # grows from (x, y) along ang; tip > 1 sharpens the point
        g = s._box(x - L - w, y - L - w, x + L + w, y + L + w)
        if not g: return
        sl, X, Y = g; c, n = np.cos(ang), np.sin(ang); u = ((X - x) * c + (Y - y) * n) / L; v = -(X - x) * n + (Y - y) * c; t = np.clip(u, 0, 1)
        hw = w * np.clip(t, 1e-6, 1) ** .62 * np.clip(1 - t ** tip, 0, 1) ** .72 * 1.38 + 1e-6; q = np.abs(v) / hw; z = np.sqrt(np.clip(1 - q * q, 0, 1)) * (.55 + .45 * np.sin(np.pi * np.clip(t * .9 + .1, 0, 1)))
        if rib: z = z - rib * np.exp(-(v / (w * .16)) ** 2) * (t < .93)
        if cup: z = z * (1 - cup) + cup * np.clip(q, 0, 1) ** 2 * np.sqrt(np.clip(1 - q ** 8, 0, 1))
        s._put(sl, base + h * z, (u > 0) & (u < 1) & (q < 1), mat)

    def stem(s, pts, r0, r1=None, h=None, mat=GOLD, base=0.):
        P = np.asarray(pts, 'float64'); r1 = r0 if r1 is None else r1; d = np.hypot(*np.diff(P, axis=0).T); L = np.r_[0, np.cumsum(d)]; n = max(2, int(L[-1] / max(.12, min(r0, r1) * .45))); q = np.linspace(0, L[-1], n)
        for i, (x, y) in enumerate(zip(np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1]))): r = r0 + (r1 - r0) * i / (n - 1); s.dome(x, y, r, (h if h else r), mat, base)

    def bar(s, x0, y0, x1, y1, h=1., mat=GOLD, base=0., prof='round'):  # a straight moulding along its longer side
        g = s._box(x0, y0, x1, y1)
        if not g: return
        sl, X, Y = g; X, Y = np.broadcast_arrays(X, Y); q = (Y - (y0 + y1) / 2) / ((y1 - y0) / 2) if x1 - x0 > y1 - y0 else (X - (x0 + x1) / 2) / ((x1 - x0) / 2)
        z = np.sqrt(np.clip(1 - q * q, 0, 1)) if prof == 'round' else np.clip((1 - np.abs(q)) * 3, 0, 1) if prof == 'flat' else np.clip(np.cos(q * np.pi * 1.5) * .5 + .5, 0, 1) * np.clip((1 - np.abs(q)) * 4, 0, 1)
        s._put(sl, base + h * z, (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1), mat)

    def frame(s, x0, y0, x1, y1, t, h=1., mat=GOLD, base=0., prof='round'):  # a mitred moulding of width t round a box
        g = s._box(x0, y0, x1, y1); sl, X, Y = g; e = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)); q = e / t * 2 - 1
        z = np.sqrt(np.clip(1 - q * q, 0, 1)) if prof == 'round' else np.clip((1 - np.abs(q)) * 3, 0, 1); s._put(sl, base + h * z, (e >= 0) & (e <= t), mat)

    # ---------------------------------------------------------- flowers
    def rosette(s, x, y, r, n=8, a0=0., mat=RUBY, eye=PEARL, base=0., rim=GOLD):  # a lotus seen from above
        for i in range(n): s.petal(x, y, a0 + (i + .5) / n * TAU, r, r * 2.15 / n, r * .16, rim, base, 2.2)
        for i in range(n): s.petal(x, y, a0 + i / n * TAU, r * .93, r * 2.7 / n, r * .24, rim, base + r * .03, 2.0); s.petal(x + r * .2 * np.cos(a0 + i / n * TAU), y + r * .2 * np.sin(a0 + i / n * TAU), a0 + i / n * TAU, r * .62, r * 1.75 / n, r * .2, mat, base + r * .13, 2.0)
        s.dome(x, y, r * .29, r * .2, rim, base + r * .2)
        for i in range(8): s.dome(x + r * .22 * np.cos(i / 8 * TAU), y + r * .22 * np.sin(i / 8 * TAU), r * .055, r * .08, rim, base + r * .33)
        s.dome(x, y, r * .15, r * .16, eye, base + r * .33)

    def lotus(s, x, y, ang, r, mat=RUBY, base=0.):  # a lotus seen from the side, opening along ang
        for d, l, w in ((1.38, .78, .25), (.94, .95, .31), (.47, 1.04, .34)):
            for sg in (-1, 1): s.petal(x, y, ang + sg * d, r * l, r * w, r * .2, GOLD, base, 1.8); s.petal(x + r * .16 * np.cos(ang + sg * d), y + r * .16 * np.sin(ang + sg * d), ang + sg * d, r * l * .78, r * w * .72, r * .15, mat, base + r * .13, 1.9)
            base += r * .05
        s.petal(x, y, ang, r * 1.12, r * .37, r * .24, GOLD, base + r * .04, 1.8); s.petal(x + r * .18 * np.cos(ang), y + r * .18 * np.sin(ang), ang, r * .82, r * .26, r * .17, mat, base + r * .19, 1.9)
        s.dome(x, y, r * .2, r * .22, GOLD, base + r * .1)

    def leaf(s, x, y, ang, L, mat=LEAF, base=0.): s.petal(x, y, ang, L, L * .27, L * .13, GOLD, base, 1.5); s.petal(x + L * .1 * np.cos(ang), y + L * .1 * np.sin(ang), ang, L * .8, L * .165, L * .12, mat, base + L * .06, 1.5, rib=.35)

    def curl(s, x, y, ang, R, turn, r=.4, base=0., turns=1.35):  # a tendril that winds up on itself
        t = np.linspace(0, 1, 60); rr = R * (1 - t) ** .8 + R * .08; a = ang - turn * np.pi / 2 + turn * t * turns * TAU; cx, cy = x + R * np.cos(ang + turn * np.pi / 2), y + R * np.sin(ang + turn * np.pi / 2); P = np.stack([cx + rr * np.cos(a), cy + rr * np.sin(a)], 1); s.stem(P, r, r * .7, base=base); s.dome(*P[-1], r * 1.7, r * 1.6, base=base)

    # ---------------------------------------------------------- light
    def shade(s, ground, gain=2.1, drop=.55, bright=1.):  # ground: H x W x 3 colours under the relief
        k = s.k; z = blur(s.z, .5) * k * gain; gy, gx = np.gradient(z); n = 1 / np.sqrt(1 + gx * gx + gy * gy); nx, ny = -gx * n, -gy * n; L = np.array([-.52, -.62, .59]); L /= np.linalg.norm(L); d = nx * L[0] + ny * L[1] + n * L[2]
        cover = blur((s.m > 0).astype('float32'), .5); r = np.random.default_rng(7); leafy = blur(r.normal(size=s.z.shape).astype('float32'), max(1, k * .5)) * k * .5
        t = np.clip(.5 + .56 * (d - L[2]) + .10 * np.sin((nx * 3.1 - ny * 4.3) * 2.2) + leafy * .045, 0, 1); ramp = np.array([0, .16, .36, .55, .72, .87, 1]); cols = np.stack([hexc(c) for c in ('#8A5216', '#A86C1E', '#C68E32', '#DFB255', '#F1D086', '#FCEBB8', '#FFFBEA')])
        gold = np.stack([np.interp(t, ramp, cols[:, i]) for i in range(3)], -1).astype('float32') * bright
        hv = L + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); spec = np.clip(nx * hv[0] + ny * hv[1] + n * hv[2], 0, 1) ** 38; dif = np.clip(.62 + .46 * d + .10 * np.clip(ny, 0, 1), .5, 1.25)[..., None]
        out = gold
        for mat, c, gl in ((RUBY, '#B0101C', .75), (LEAF, '#1F7A45', .55), (PEARL, '#FFF7E8', .22)): out = np.where((s.m == mat)[..., None], np.clip(hexc(c) * (dif if mat != PEARL else dif * .55 + .47) + gl * spec[..., None] * np.array([1, .95, .88]), 0, 1), out)
        q = max(1, int(round(k * .55))); m = np.pad(s.m > 0, ((q, 0), (q, 0)))[:-q, :-q].astype('float32'); sh = np.clip(blur(m, k * .5) * .75 + blur(m, k * 1.5) * .45, 0, 1)[..., None] * drop
        g = ground * (1 - sh * (1 - ground * .35)); return np.clip(g * (1 - cover[..., None]) + out * cover[..., None], 0, 1).astype('float32'), cover


# ------------------------------------------------------------------ pieces of the page
def vine(R, P, unit, half, base=0., big=1., start=1, mat=PEARL):  # a vine running along the polyline P: a wave, with a lotus in one bend and leaves in the next
    P = np.asarray(P, 'float64'); d = np.hypot(*np.diff(P, axis=0).T); L = np.r_[0, np.cumsum(d)]; N = max(1, int(round(L[-1] / unit))); u = L[-1] / N; at = lambda q: np.array([np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1])])
    def nrm(q): a, b = at(max(0, q - .05)), at(min(L[-1], q + .05)); t = (b - a) / max(1e-9, np.hypot(*(b - a))); return t, np.array([-t[1], t[0]])
    q = np.linspace(0, L[-1], int(L[-1] * 3)); amp = half * .5; pts = []
    for v in q: t, n = nrm(v); pts.append(at(v) + n * amp * np.sin(v / u * TAU / 2 * 1.0) * start)
    R.stem(pts, .5 * big, base=base)
    for i in range(N):
        sg = start * (1 if i % 2 == 0 else -1); q0 = (i + .5) * u; t, n = nrm(q0); a = np.arctan2(-n[1] * sg, -n[0] * sg); top = at(q0) + n * amp * sg; c = top - n * sg * half * .34
        R.lotus(*c, a, half * .95, mat, base=base + .1); ta = np.arctan2(t[1], t[0])
        for k in (-1, 1): b = top + t * k * u * .19 - n * sg * half * .03; f = ta if k > 0 else ta + np.pi; R.leaf(*b, f + (-k) * sg * -.62 * 1, half * .78, base=base + .05); R.curl(*(top + t * k * u * .27 - n * sg * .1), f + k * sg * .55, half * .2, k * sg, .28 * big, base)
    return u


def arch_line(w, h, drop, foils, x0, y0, top=9., E=2.5):  # the cusped arch as a polyline, left foot to right foot
    c = w / 2; s = np.linspace(0, 1, 801); X = c * s; Y = top + (drop - top) * (1 - (1 - (1 - s) ** E) ** (1 / E)); L = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Y)))]
    H = [np.array([X[i], Y[i]]) for i in (np.searchsorted(L, L[-1] * k / (foils + .32)) for k in range(foils + 1))]; out = [np.array([0., h]), np.array([0., H[0][1]])]; half = []
    for a, b in zip(H, H[1:]):
        ch = np.hypot(*(b - a)); r = ch * .56; mid = (a + b) / 2; dr = (b - a) / ch; nn = np.array([dr[1], -dr[0]]); o = mid - nn * np.sqrt(r * r - ch * ch / 4); a0, a1 = np.arctan2(*(a - o)[::-1]), np.arctan2(*(b - o)[::-1])
        if a1 < a0: a1 += TAU
        half += [o + r * np.array([np.cos(q), np.sin(q)]) for q in np.linspace(a0, a1, 40)]
    e = H[-1]; p1 = np.array([(e[0] + c) / 2 + 3, top - 1]); p2 = np.array([c, 0.]); half += [(1 - t) ** 2 * e + 2 * t * (1 - t) * p1 + t * t * p2 for t in np.linspace(0, 1, 20)]
    half = np.array(half); right = half[::-1].copy(); right[:, 0] = w - right[:, 0]; P = np.vstack([out, half, right[1:], [[w, H[0][1]], [w, h]]]); return P + np.array([x0, y0])


def mask_of(P, R):  # inside of a closed outline, smooth-edged, in the window of R
    from PIL import ImageDraw
    q = 3; im = Image.new('L', (R.W * q, R.H * q)); ImageDraw.Draw(im).polygon([((x - R.x) * R.k * q, (y - R.y) * R.k * q) for x, y in P], fill=255); return np.asarray(im.resize((R.W, R.H), Image.BOX)).astype('float32') / 255


def dist(mask, R, far=40.):  # distance in points from the edge of a mask, measured inside it (two-pass on a small copy)
    st = max(1, int(R.k * .5)); m = mask[::st, ::st] > .5; H, W = m.shape; d = np.where(m, far, 0).astype('float32'); s = st / R.k
    for _ in range(int(far / s) + 2):
        e = d.copy(); p = np.pad(d, 1, mode='constant', constant_values=0)
        for dy, dx, c in ((0, 1, 1), (0, -1, 1), (1, 0, 1), (-1, 0, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)): e = np.minimum(e, p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] + c * s)
        if np.array_equal(e, d): break
        d = e
    return d, st


def scrolls(R, mask, rmax=17., gap=.6, base=0., half=None):  # fill a shape with winding stems, a flower at the heart of each, and gold grains in what is left
    d, st = dist(mask, R); H, W = d.shape; yy, xx = np.mgrid[0:H, 0:W]; s = st / R.k; got = []; z0, m0 = R.z.copy(), R.m.copy()
    if half is not None: d = np.minimum(d, np.clip(half - (xx * s + R.x), 0, None))
    while len(got) < 260:
        i = np.argmax(np.minimum(d, rmax) - (xx + yy) * 1e-5); r = min(rmax, d.flat[i]) - gap * .5
        if r < .62: break
        x, y = xx.flat[i] * s + R.x, yy.flat[i] * s + R.y; got.append((x, y, r)); d = np.minimum(d, np.clip(np.hypot(xx * s + R.x - x, yy * s + R.y - y) - r - gap * .4, 0, None))
    big = [g for g in got if g[2] > 4.2]
    for j, (x, y, r) in enumerate(got):
        near = min((g for g in big[:j]), key=lambda g: np.hypot(g[0] - x, g[1] - y) - g[2], default=None); a0 = np.arctan2(near[1] - y, near[0] - x) if near else -2.3; turn = 1 if j % 2 == 0 else -1
        for mir in ((0,) if half is None else (0, 1)):
            cx = 2 * half - x if mir else x; tn = -turn if mir else turn; A = np.pi - a0 if mir else a0
            if r > 4.2:
                sp = lambda q: (r * (1 - .5 * q), A + tn * q * TAU * 1.15); t = np.linspace(0, 1, 80); rr, a = sp(t); P = np.stack([cx + rr * np.cos(a), y + rr * np.sin(a)], 1)
                if near: P = np.vstack([[cx + (r + 1.6) * np.cos(A - tn * .12), y + (r + 1.6) * np.sin(A - tn * .12)], P])
                R.stem(P, max(.5, r * .062), max(.36, r * .045), base=base); R.rosette(cx, y, r * .5, 8, A, base=base + .2)
                for i, q in enumerate(np.linspace(.05, .8, 7)): rq, b = sp(q); out = 1 if i % 2 == 0 else -1; R.leaf(cx + rq * np.cos(b), y + rq * np.sin(b), b + tn * np.pi / 2 - tn * out * .62, r * (.5 if out > 0 else .34), base=base + .05)
            elif r > 2.3: [R.leaf(cx, y, A + v, r * 1.12, base=base) for v in (0, TAU / 3, -TAU / 3)]; [R.petal(cx, y, A + np.pi + v, r * .8, r * .2, r * .2, GOLD, base, 1.8) for v in (0, TAU / 3, -TAU / 3)]; R.dome(cx, y, r * .3, r * .34, RUBY, base + .3)
            else: R.dome(cx, y, r * .62, r * .6, GOLD, base)
    keep = blur((mask > .5).astype('float32'), 1) > .5; R.z = np.where(keep, R.z, z0); R.m = np.where(keep, R.m, m0); return got


def pearls(R, P, gap, r, mat=PEARL, base=0., h=None):
    P = np.asarray(P, 'float64'); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(1, int(round(L[-1] / gap)))
    for q in (np.arange(n) + .5) * L[-1] / n: R.dome(np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1]), r, h or r, mat, base)


def column(R, x, w, y0, y1, base=0.):  # a slender turned pillar, lotus foot and lotus head
    c = x + w / 2; g = R._box(x, y0, x + w, y1); sl, X, Y = g; t = (Y - y0) / (y1 - y0); hw = w / 2 * (.50 + .10 * np.sin(np.pi * np.clip((t - .08) / .84, 0, 1)) + .5 * sm(.075, .0, t) + .5 * sm(.925, 1, t)); q = (X - c) / hw
    fl = .82 + .18 * np.abs(np.cos(np.arcsin(np.clip(q, -1, 1)) * 5)); R._put(sl, base + w * .36 * np.sqrt(np.clip(1 - q * q, 0, 1)) * fl, np.abs(q) < 1, GOLD)
    for f, k in ((.085, .62), (.105, .52), (.5, .74), (.485, .6), (.515, .6), (.895, .52), (.915, .62)): yy = y0 + f * (y1 - y0); R.bar(c - w * k, yy - 1.0, c + w * k, yy + 1.0, w * .16, base=base + w * .26)
    for yy, a in ((y0 + .085 * (y1 - y0), -np.pi / 2), (y1 - .085 * (y1 - y0), np.pi / 2)):
        for i in (-1, 1, 0): R.petal(c + i * w * .2, yy, a + i * .32 * (1 if a < 0 else -1), w * .85, w * .2, w * .14, RUBY if i == 0 else GOLD, base + w * .34, 2.)
    R.rosette(c, y0 + .5 * (y1 - y0), w * .34, 8, base=base + w * .42)
