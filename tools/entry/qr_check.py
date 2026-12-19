import segno, cv2, numpy as np, json, os
OUT = '/mnt/project-files/christmas-cards-15dec/qr/'
URLS = {'hiam-berg': 'https://fourfrogs.family/hiam-berg', 'georgeson-rosenow': 'https://fourfrogs.family/georgeson-rosenow', 'hiam': 'https://fourfrogs.family/hiam', 'georgeson': 'https://fourfrogs.family/georgeson', 'clint': 'https://fourfrogs.family/clint'}
rep = {}
rng = np.random.default_rng(7)
det = cv2.QRCodeDetector()
for name, url in URLS.items():
    q = segno.make(url, error='q', micro=False)
    q.save(OUT + f'qr-{name}.svg', scale=10, border=4, dark='#000000', light='#ffffff')
    q.save(OUT + f'qr-{name}-2cm-300dpi.png', scale=max(1, round(236 / (q.symbol_size(scale=1, border=4)[0]))), border=4)
    side_mod = q.symbol_size(scale=1, border=4)[0]
    r = {'content': url, 'version': q.version, 'error': q.error, 'modules_with_quiet_zone': side_mod, 'tests': []}
    for cm in (1.5, 2.0, 2.5, 3.0):
        px = int(cm / 2.54 * 300)              # printed at 300 dpi
        img = cv2.imread(OUT + f'qr-{name}-2cm-300dpi.png', 0)
        img = cv2.resize(img, (px, px), interpolation=cv2.INTER_AREA)
        # phone photo: camera sees the code at ~ 1.2x print pixels, slight blur, tilt, noise, glare-ish contrast loss
        for label, scale, blur, tilt, noise, contrast in [('clean', 1.0, 0, 0, 0, 1.0), ('phone-typical', 1.2, 1.2, 0.06, 8, 0.8), ('phone-poor-light', 0.9, 1.8, 0.10, 18, 0.6)]:
            im = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_LINEAR)
            canvas = np.full((im.shape[0] + 200, im.shape[1] + 200), 245, np.uint8); canvas[100:100 + im.shape[0], 100:100 + im.shape[1]] = im
            h, w = canvas.shape
            if tilt:
                d = tilt * w
                M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32([[d, 0], [w - d * .3, d * .5], [w, h], [0, h - d * .4]]))
                canvas = cv2.warpPerspective(canvas, M, (w, h), borderValue=245)
            if blur: canvas = cv2.GaussianBlur(canvas, (0, 0), blur)
            canvas = (canvas.astype(np.int16) - 128) * contrast + 128
            if noise: canvas = canvas + rng.normal(0, noise, canvas.shape)
            canvas = np.clip(canvas, 0, 255).astype(np.uint8)
            val, pts, _ = det.detectAndDecode(canvas)
            r['tests'].append({'print_cm': cm, 'condition': label, 'decoded': val, 'match': val == url})
            if cm == 2.0 and label == 'phone-typical': cv2.imwrite(f'/tmp/ce/shots/qr-sim-{name}.png', canvas)
    rep[name] = r
json.dump(rep, open(OUT + 'qr-software-check.json', 'w'), indent=1)
for n, r in rep.items():
    print(n, r['content'], 'v%d' % r['version'], r['error'], ' '.join('%.1fcm/%s:%s' % (t['print_cm'], t['condition'], 'OK' if t['match'] else 'FAIL') for t in r['tests']))
