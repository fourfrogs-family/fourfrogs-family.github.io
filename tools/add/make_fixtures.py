"""Fictional test pictures for /add/ and the Frog Pond (15 Dec 2026). Synthetic only: frog-family names, no real people.
python3 tools/add/make_fixtures.py OUTDIR   -> recipe cards (front/back), a re-photographed and an annotated copy of the
same card, 20 consecutive cards, a souvenir collection, a group photo with an unknown frog, a conflicting certificate."""
import sys, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ffx'; os.makedirs(out, exist_ok=True)
def font(n):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
F, f2, f3 = font(34), font(26), font(20)
def card(title, lines, extra=None, seed=1, w=1200, h=800):
    r = random.Random(seed); im = Image.new('RGB', (w, h), (246, 238, 214)); d = ImageDraw.Draw(im)
    for y in range(140, h, 52): d.line([(40, y), (w - 40, y)], fill=(170, 200, 220), width=2)
    d.line([(110, 0), (110, h)], fill=(220, 140, 140), width=2)
    d.text((130, 60), title, fill=(40, 40, 90), font=F)
    for i, t in enumerate(lines): d.text((130 + r.randint(-3, 3), 150 + i * 52), t, fill=(40, 40, 90), font=f2)
    if extra:
        for i, t in enumerate(extra): d.text((640, 150 + i * 52), t, fill=(150, 40, 40), font=f2)
    d.text((w - 420, h - 40), 'FICTIONAL TEST CARD - Frog family', fill=(120, 120, 120), font=f3)
    return im
base = ['2 cups flour', '1 cup sugar', '1 tsp cinnamon', '3 eggs (pond fresh)', 'Bake 40 min, moderate oven']
front = card("Great-Grandma Lily's Cinnamon Cake", base)
front.save(f'{out}/s1-card-front.jpg', quality=90)
card('Back of card', ['From Lily Frogerson, 1931', 'Christmas every year'], seed=2).save(f'{out}/s2-card-back.jpg', quality=90)
# auntie B: the same card, photographed again (different light, slight turn) -> new sha256, close dHash
ImageEnhance.Brightness(front.rotate(1.2, expand=False, fillcolor=(200, 190, 170))).enhance(0.88).filter(ImageFilter.GaussianBlur(0.6)).save(f'{out}/s1-card-front-auntieB.jpg', quality=85)
# Grandma's copy with handwritten adjustments (annotated copy)
card("Great-Grandma Lily's Cinnamon Cake", base, extra=['', '', '2 tsp! (always double)  - Rose'], seed=1).save(f'{out}/s1-card-annotated.jpg', quality=90)
for i in range(20):
    card(f'Recipe card {i + 1}: Pond Pudding no. {i + 1}', [f'{2 + i % 3} cups lily-root', 'pinch of salt', f'stir {i + 5} minutes'], seed=10 + i).save(f'{out}/s3-card-{i + 1:02d}.jpg', quality=80)
# souvenir collection
im = Image.new('RGB', (1600, 1000), (200, 180, 150)); d = ImageDraw.Draw(im)
for i, (x, y, c, t) in enumerate([(100, 120, (180, 60, 60), 'Spoon: Niagara'), (500, 300, (60, 120, 180), 'Plate: Lake Lily'), (950, 150, (60, 150, 90), 'Pennant: Pond Fair 1958'), (1200, 600, (150, 120, 40), 'Mug: Frog Falls'), (300, 650, (120, 60, 150), 'Bell: Toadstool Inn')]):
    d.rounded_rectangle([x, y, x + 300, y + 220], 30, fill=c); d.text((x + 20, y + 90), t, fill=(255, 255, 255), font=f3)
d.text((20, 960), 'FICTIONAL TEST PHOTO - souvenir collection', fill=(60, 60, 60), font=f3); im.save(f'{out}/s4-collection.jpg', quality=88)
# group photo with an unidentified frog
im = Image.new('RGB', (1400, 900), (90, 110, 80)); d = ImageDraw.Draw(im)
for i, x in enumerate([150, 500, 850, 1150]):
    d.ellipse([x, 300, x + 200, 500], fill=(80, 160, 70)); d.ellipse([x + 40, 330, x + 80, 370], fill='white'); d.ellipse([x + 120, 330, x + 160, 370], fill='white')
    d.text((x + 20, 520), ['Ferdinand', 'Lily', '?', 'Rose'][i], fill='white', font=f2)
d.text((20, 860), 'FICTIONAL TEST PHOTO - one frog nobody knows', fill='white', font=f3); im.save(f'{out}/s5-group.jpg', quality=88)
# certificate with a conflicting date
im = Image.new('RGB', (1000, 1300), (250, 248, 240)); d = ImageDraw.Draw(im)
d.text((120, 100), 'CERTIFICATE OF HATCHING', fill='black', font=F)
for i, t in enumerate(['Name: Ferdinand Frogerson', 'Hatched: 3 April 1902', '(family Bible says 1903)', 'Place: Lily Pond Township', 'FICTIONAL TEST DOCUMENT']): d.text((120, 260 + i * 70), t, fill='black', font=f2)
im.save(f'{out}/s6-certificate.jpg', quality=90)
# a 6 MB-ish photo for the interrupted-upload test
big = Image.effect_noise((2600, 2000), 60).convert('RGB'); big.save(f'{out}/s7-big.jpg', quality=97)
open(f'{out}/bad-script.jpg', 'w').write('<script>alert(1)</script>')
print(sorted(os.listdir(out)))
