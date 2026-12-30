"""Make the Glass Dock icon (build/icon.ico and build/icon.png). Needs Pillow."""

from PIL import Image, ImageDraw, ImageFilter

S = 1024
R = 232  # corner radius

# Diagonal gradient: sky blue -> indigo -> violet
grad = Image.new('RGB', (S, S))
px = grad.load()
c1 = (110, 168, 255)
c2 = (88, 101, 242)
c3 = (124, 58, 237)
for y in range(S):
    for x in range(S):
        t = (x / (S - 1) + y / (S - 1)) / 2.0
        if t < 0.5:
            u = t / 0.5
            c = tuple(int(c1[i] + (c2[i] - c1[i]) * u) for i in range(3))
        else:
            u = (t - 0.5) / 0.5
            c = tuple(int(c2[i] + (c3[i] - c2[i]) * u) for i in range(3))
        px[x, y] = c

mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=R, fill=255)

icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))

# Soft shadow under the tile
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle((40, 60, S - 40, S - 20), radius=R, fill=(15, 23, 42, 130))
shadow = shadow.filter(ImageFilter.GaussianBlur(36))
icon.alpha_composite(shadow)

tile = grad.convert('RGBA')
icon.paste(tile, (0, 0), mask)

d = ImageDraw.Draw(icon, 'RGBA')

# Top glass highlight
hi = Image.new('RGBA', (S, S), (0, 0, 0, 0))
hd = ImageDraw.Draw(hi)
hd.ellipse((-160, -520, S + 160, 360), fill=(255, 255, 255, 80))
hi = hi.filter(ImageFilter.GaussianBlur(40))
hi.putalpha(Image.composite(hi.getchannel('A'), Image.new('L', (S, S), 0), mask))
icon.alpha_composite(hi)

# Inner rim
rim = Image.new('L', (S, S), 0)
ImageDraw.Draw(rim).rounded_rectangle((6, 6, S - 7, S - 7), radius=R - 6, outline=255, width=14)
rim_alpha = rim.filter(ImageFilter.GaussianBlur(1.5))
white = Image.new('RGBA', (S, S), (255, 255, 255, 255))
white.putalpha(rim_alpha.point(lambda a: int(a * 0.55)))
icon.alpha_composite(white)

# 3 x 3 white dots, with a soft dark shadow for depth
positions = [0.275, 0.5, 0.725]
dot_r = 60
shadow_layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(shadow_layer)
for gy in positions:
    for gx in positions:
        cx, cy = int(S * gx), int(S * gy)
        sd.ellipse((cx - dot_r, cy - dot_r + 12, cx + dot_r, cy + dot_r + 12), fill=(15, 23, 42, 90))
shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(12))
icon.alpha_composite(shadow_layer)

dots = ImageDraw.Draw(icon, 'RGBA')
for gy in positions:
    for gx in positions:
        cx, cy = int(S * gx), int(S * gy)
        dots.ellipse((cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r), fill=(255, 255, 255, 245))
        hl = Image.new('RGBA', (int(dot_r * 2), int(dot_r * 2)), (0, 0, 0, 0))
        ImageDraw.Draw(hl).ellipse((dot_r * 0.35, dot_r * 0.28, dot_r * 1.15, dot_r * 0.9), fill=(255, 255, 255, 120))
        hl = hl.filter(ImageFilter.GaussianBlur(6))
        icon.alpha_composite(hl, (cx - dot_r, cy - dot_r))

icon.save('build/icon.png')
sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (24, 24), (16, 16)]
icon.save('build/icon.ico', format='ICO', sizes=sizes)
print('icon written', icon.size)
