#!/usr/bin/env python3
"""Build assets/engine/<version>/map-detail.js: the light map detail every journey map can draw (v1.5.0, 13 Dec 2026).

    python3 -I tools/engine/map_detail_build.py <ne_50m_rivers_lake_centerlines.geojson> <out.js>

Rivers: Natural Earth 1:50m river centrelines (public domain, naturalearthdata.com), simplified.
Borders and regions: drawn by hand, each with the years it held (both end years count, so a change year belongs to one side only).
Research Desk verdicts 13 Dec 2026: /mnt/project-files/migration-maps/maps-detail-13dec/desk-verdicts-map-detail.md. They are approximate on purpose (a few points),
labelled "about", and checked by the Research Desk before release. Coordinates are [latitude, longitude].
The founder asked for this on 13 Dec 2026 ("add the Volga river, maybe the Russian border, some detail for the Palatinate").
"""
import json, sys

RIVERS = [  # Natural Earth name(s), name shown, label it?, bounding box [lat0, lat1, lng0, lng1] to drop namesakes
    (['Volga'], 'Volga', True, [44, 60, 30, 55]),
    (['Rhine', 'Rhein'], 'Rhine', True, [46, 53, 3, 11]),
    (['Danube', 'Donau'], 'Danube', False, [42, 50, 8, 30]),
    (['Vistula'], 'Vistula', False, [49, 55, 16, 24]),
    (['Dnepre'], 'Dnieper', True, [45, 57, 28, 36]),
    (['Don'], 'Don', True, [46, 55, 36, 45]),
    (['Elbe'], 'Elbe', False, [49, 55, 8, 16]),
    (['Oder'], 'Oder', False, [49, 55, 13, 19]),
    (['Mississippi'], 'Mississippi', True, [28, 48, -96, -88]),
    (['Missouri'], 'Missouri', True, [38, 49, -114, -89]),
    (['Ohio'], 'Ohio', True, [36, 42, -90, -79]),
    (['Hudson'], 'Hudson', False, [40, 44, -75, -73]),
    (['St. Lawrence'], 'St. Lawrence', True, [43, 50, -77, -64]),
    (['Columbia'], 'Columbia', True, [44, 53, -125, -115]),
    (['Snake'], 'Snake', False, [41, 47, -120, -109]),
    (['Tennessee'], 'Tennessee', False, [34, 37.5, -89, -82]),
]

BORDERS = [
    {'name': 'Russian Empire border, about 1766', 'years': [1752, 1771], 'lab': [52.9, 34.6],
     'note': 'West: the Polish-Lithuanian line of 1686 (Smolensk, Chernihiv and left-bank Ukraine with Kyiv Russian). '
             'South: New Serbia and the Zaporozhian lands Russian, the steppe to the Crimean Khanate, Azov after 1739. '
             'Before the first partition of Poland (1772).',
     'pts': [[54.6, 31.2], [54.0, 31.9], [53.4, 32.2], [52.6, 31.9], [52.1, 31.0], [51.6, 30.6], [51.0, 30.5],
             [50.6, 30.1], [50.25, 30.25], [50.1, 30.9], [49.7, 31.6], [49.25, 32.2], [49.05, 32.5], [48.85, 31.6],
             [48.45, 31.2], [48.0, 31.5], [47.6, 33.0], [47.4, 34.5], [47.3, 36.0], [47.2, 37.5], [47.1, 39.2]]},
    {'name': 'United States border, 49th parallel', 'years': [1846, 9999], 'lab': None,
     'note': 'Lake of the Woods to the Rockies by the Convention of 1818; the Rockies to the Pacific by the Oregon Treaty of 1846 (drawn whole from 1846).',
     'pts': [[49.0, -95.15], [49.0, -100.0], [49.0, -105.0], [49.0, -110.0], [49.0, -115.0], [49.0, -120.0], [49.0, -123.3]]},
]

REGIONS = [
    {'name': 'Electoral Palatinate', 'at': [49.35, 7.9], 'years': [1356, 1803]},
    {'name': 'Holy Roman Empire', 'at': [50.9, 11.2], 'years': [962, 1806]},
    {'name': 'Poland-Lithuania', 'at': [52.4, 24.6], 'years': [1569, 1795]},
    {'name': 'Russian Empire', 'at': [52.2, 40.5], 'years': [1721, 1917]},
    {'name': 'Ulster', 'at': [54.75, -6.9], 'years': [1000, 9999]},
    {'name': 'Värmland', 'at': [59.9, 13.3], 'years': [1000, 9999]},
    {'name': 'Dakota Territory', 'at': [46.6, -100.3], 'years': [1861, 1888]},
    {'name': 'North Dakota', 'at': [47.4, -100.4], 'years': [1889, 9999]},
    {'name': 'Washington Territory', 'at': [47.6, -120.6], 'years': [1853, 1888]},
    {'name': 'Washington', 'at': [47.6, -120.6], 'years': [1889, 9999]},
    {'name': 'Canada', 'at': [52.6, -106.0], 'years': [1870, 9999]},
]


def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = (dx * dx + dy * dy) ** .5 or 1e-9
    best, k = -1, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / n
        if d > best:
            best, k = d, i
    if best <= tol:
        return [a, b]
    return simplify(pts[:k + 1], tol)[:-1] + simplify(pts[k:], tol)


def main():
    src, out = sys.argv[1], sys.argv[2]
    feats = json.load(open(src, encoding='utf-8'))['features']
    rivers = []
    for names, shown, lab, bb in RIVERS:
        lines = []
        for f in feats:
            if (f['properties'].get('name') or '') not in names:
                continue
            g = f['geometry']
            for ln in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
                ll = [[round(p[1], 2), round(p[0], 2)] for p in ln]
                if not any(bb[0] <= p[0] <= bb[1] and bb[2] <= p[1] <= bb[3] for p in ll):
                    continue
                ll = simplify(ll, 0.05)
                if len(ll) > 1:
                    lines.append(ll)
        if not lines:
            sys.exit('no river ' + shown)
        rivers.append({'name': shown, 'lab': lab, 'lines': lines})
    data = {'rivers': rivers, 'borders': BORDERS, 'regions': REGIONS}
    js = ('/* Map detail for the journey maps (engine v1.5.0): rivers (Natural Earth 1:50m, public domain), period borders and\n'
          '   region names, each border and region with the years it held. Built by tools/engine/map_detail_build.py; do not edit by hand.\n'
          '   Borders are approximate on purpose and say "about". [latitude, longitude]. */\n'
          'window.FF_MAP_DETAIL = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(out, 'w', encoding='utf-8').write(js)
    print(out, len(js), 'bytes;', sum(len(l) for r in rivers for l in r['lines']), 'river points')


main()
