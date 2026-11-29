"""BONJIN TOOLS の「見本で試す」用の写真を、絵の具のように計算で描く（実在の写真は使わない）。
使い方: python3 scripts/tool_samples.py  → tools/samples/*.jpg"""
import pathlib
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "samples"; OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)
W, H = 1200, 1500
yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]

def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return np.array(a) * (1 - t) + np.array(b) * t
def save(arr, name, blur=0):
    im = Image.fromarray(np.clip(arr + rng.normal(0, 3, arr.shape), 0, 255).astype(np.uint8))
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    im.save(OUT / name, quality=88); print(name)

# 1. 夕暮れの海
hz = .58
sky = mix([42, 52, 110], [250, 150, 90], (yy / hz) ** 1.6)
sky = mix(sky, [255, 214, 150], np.exp(-((xx - .62) ** 2 * 18 + (yy - hz) ** 2 * 60)))
sun = np.exp(-(((xx - .62) * 1.25) ** 2 + (yy - hz + .07) ** 2) * 900)
sky = mix(sky, [255, 240, 200], sun * 1.4)
sea = mix([200, 110, 80], [30, 40, 70], ((yy - hz) / (1 - hz)) ** .7)
glint = np.exp(-((xx - .62) ** 2) * 160) * (np.sin(yy * 900 + np.sin(xx * 80) * 3) > .55) * (yy > hz) * (1 - (yy - hz) / (1 - hz))
sea = mix(sea, [255, 210, 150], glint * .9)
img = np.where((yy < hz)[..., None], sky, sea)
for cx, w_, h_ in [(.18, .22, .05), (.33, .14, .035)]:  # 遠くの島
    isl = (yy < hz) & (yy > hz - h_ * np.exp(-((xx - cx) / w_) ** 2 * 4))
    img[isl] = mix(img[isl], [40, 35, 60], np.ones(isl.sum()) * .85)
save(img, "sea.jpg", .6)

# 2. 花畑と青空
sky = mix([90, 150, 220], [200, 225, 245], yy / .45)
img = sky.copy()
hill = .45 + .05 * np.sin(xx * 6 + 1)
g = (yy > hill)
img[g] = mix([110, 160, 70], [40, 90, 40], ((yy - hill) / (1 - hill))[g])
for _ in range(900):
    cx, cy = rng.random(), .47 + rng.random() ** .7 * .53
    r = (.004 + .03 * (cy - .45) ** 1.5) * W
    col = [[245, 200, 70], [240, 120, 150], [250, 250, 245], [230, 90, 70]][rng.integers(4)]
    x0, y0 = int(cx * W), int(cy * H); R = int(r) + 2
    ys, xs = np.ogrid[max(0, y0 - R):min(H, y0 + R), max(0, x0 - R):min(W, x0 + R)]
    m = (xs - x0) ** 2 + (ys - y0) ** 2 < r * r
    sub = img[max(0, y0 - R):min(H, y0 + R), max(0, x0 - R):min(W, x0 + R)]; sub[m] = col
for _ in range(5):  # 雲
    cx, cy, s = rng.random(), .08 + rng.random() * .2, .05 + rng.random() * .06
    c = np.exp(-(((xx - cx) / s / 1.8) ** 2 + ((yy - cy) / s * 1.4) ** 2)); img = mix(img, [255, 255, 255], c * .8 * (yy < hill))
save(img, "flowers.jpg", .8)

# 3. 夜の街の玉ボケ
img = mix([20, 18, 40], [60, 30, 50], yy)
for _ in range(140):
    cx, cy, r = rng.random(), .2 + rng.random() * .8, .02 + rng.random() * .07
    col = np.array([[255, 190, 90], [255, 120, 80], [120, 180, 255], [255, 230, 180], [200, 120, 255]][rng.integers(5)])
    d = np.sqrt(((xx - cx) * W) ** 2 + ((yy - cy) * H) ** 2) / (r * W)
    a = np.clip((1 - d) * 6, 0, 1) * (.25 + .5 * rng.random()) * (.7 + .3 * (d > .85))
    img = img * (1 - a[..., None] * .6) + col * a[..., None] * .6
save(img, "night.jpg", 1.2)

# 4. 山と森
sky = mix([170, 200, 225], [235, 225, 210], yy / .5)
img = sky.copy()
for k, (base, amp, col) in enumerate([(.42, .14, [120, 140, 165]), (.52, .1, [80, 105, 110]), (.66, .08, [45, 75, 60])]):
    ridge = base - amp * (np.abs(np.sin(xx * (3 + k) + k)) * .7 + .3 * np.sin(xx * 23 + k * 2))
    m = yy > ridge
    img[m] = mix(img[m], col, np.ones(m.sum()) * .95)
lake = yy > .8
img[lake] = mix(img[lake], [140, 170, 190], ((yy - .8) / .2)[lake] * .6 + .3)
save(img, "mountain.jpg", .7)
