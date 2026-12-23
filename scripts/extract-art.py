"""Pull the web artwork out of the Illustrator design file.

    python3 scripts/extract-art.py design.ai      (needs: pypdf, pillow, poppler)

The .ai file is PDF compatible, so every layer is read as vector paths and
written to src/assets/art. Fixed lettering set in fonts we don't ship
(roman numerals, 1 / 8 / 64) is saved as outlines.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream

OUT = Path(__file__).resolve().parent.parent / 'src/assets/art'
PT = 'MLC'


def mul(a, b):
    return (a[0]*b[0]+a[1]*b[2], a[0]*b[1]+a[1]*b[3], a[2]*b[0]+a[3]*b[2],
            a[2]*b[1]+a[3]*b[3], a[4]*b[0]+a[5]*b[2]+b[4], a[4]*b[1]+a[5]*b[3]+b[5])


def hexa(values):
    return '#%02x%02x%02x' % tuple(round(float(v) * 255) for v in values)


def read_paths(reader):
    page = reader.pages[0]
    height = float(page.mediabox.height)
    names = {k: str(v.get_object()['/Name']) for k, v in page['/Resources']['/Properties'].items()}
    out = []

    def run(content, resources, ctm, layer, form):
        fill = stroke = '#000000'
        width, stack, layers, cur = 1.0, [], [], []

        def pt(*c):
            r = ()
            for x, y in zip(c[::2], c[1::2]):
                x, y = float(x), float(y)
                r += (x*ctm[0]+y*ctm[2]+ctm[4], height-(x*ctm[1]+y*ctm[3]+ctm[5]))
            return r

        for o, op in ContentStream(content, reader).operations:
            op = op.decode() if isinstance(op, bytes) else op
            if op == 'q': stack.append((ctm, fill, stroke, width))
            elif op == 'Q': ctm, fill, stroke, width = stack.pop()
            elif op == 'cm': ctm = mul(tuple(map(float, o)), ctm)
            elif op == 'rg': fill = hexa(o)
            elif op == 'RG': stroke = hexa(o)
            elif op == 'w': width = float(o[0])
            elif op in ('BDC', 'BMC'):
                layers.append(layer)
                if op == 'BDC' and o[0] == '/OC': layer = names[str(o[1])]
            elif op == 'EMC': layer = layers.pop()
            elif op in ('m', 'l', 'c'): cur.append((op.upper(), pt(*o)))
            elif op == 'v': cur.append(('C', cur[-1][1][-2:] + pt(*o)))
            elif op == 'y': cur.append(('C', pt(*o) + pt(*o[2:])))
            elif op == 'h': cur.append(('Z', ()))
            elif op == 're':
                x, y, w, h = map(float, o)
                cur += [('M', pt(x, y)), ('L', pt(x+w, y)), ('L', pt(x+w, y+h)), ('L', pt(x, y+h)), ('Z', ())]
            elif op == 'n': cur = []
            elif op in ('f', 'f*', 'S', 's', 'B', 'B*', 'b', 'b*'):
                if op[0] in 'sb': cur.append(('Z', ()))
                xs = [v for _, c in cur for v in c[::2]]
                ys = [v for _, c in cur for v in c[1::2]]
                out.append({'layer': layer, 'form': form, 'cur': cur, 'eo': '*' in op,
                            'fill': fill if op[0] in 'fBb' else None,
                            'stroke': stroke if op[0] in 'SsBb' else None, 'w': width,
                            'bb': (min(xs), min(ys), max(xs), max(ys))})
                cur = []
            elif op == 'Do':
                x = resources['/XObject'][o[0]].get_object()
                if x['/Subtype'] == '/Form':
                    m = tuple(map(float, x.get('/Matrix', (1, 0, 0, 1, 0, 0))))
                    run(x, x.get('/Resources', resources), mul(m, ctm), layer, True)

    run(page.get_contents(), page['/Resources'], (1, 0, 0, 1, 0, 0), None, False)
    return out


def path(item, dx, dy, nd=1):
    def f(v): return re.sub(r'\.0+$', '', '%.*f' % (nd, v)).replace('-0', '0') if abs(v) < 10**-nd else re.sub(r'\.0+$', '', '%.*f' % (nd, v))
    d = ''.join(c + ' '.join(f(v - (dy if i % 2 else dx)) for i, v in enumerate(a)) for c, a in item['cur'])
    a = f' fill="{item["fill"] or "none"}"'
    if item['stroke']: a += f' stroke="{item["stroke"]}" stroke-width="{item["w"]:g}"'
    if item['eo']: a += ' fill-rule="evenodd"'
    return f'<path d="{d}"{a}/>'


def save(name, items, box, extra='', nd=1, stretch=False):
    x, y, w, h = box
    keep = ' preserveAspectRatio="none"' if stretch else ''
    body = '\n'.join(path(i, x, y, nd) for i in items) + extra
    (OUT / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"{keep}>\n{body}\n</svg>\n')


def outlined_text(design):
    """Glyph outlines placed by poppler: [(x, y, d, fill)]."""
    with tempfile.TemporaryDirectory() as tmp:
        svg = Path(tmp) / 'a.svg'
        subprocess.run(['pdftocairo', '-svg', design, str(svg)], check=True, stderr=subprocess.DEVNULL)
        text = svg.read_text()
    glyphs = dict(re.findall(r'<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"', text))
    found = []
    for color, group in re.findall(r'<g fill="rgb\(([^)]*)\)"[^>]*>\s*((?:<use [^>]*/>\s*)+)</g>', text):
        fill = hexa([float(v.strip(' %')) / 100 for v in color.split(',')])
        for g, x, y in re.findall(r'href="#(glyph-[\d-]+)" x="([\d.]+)" y="([\d.]+)"', group):
            if glyphs.get(g): found.append((float(x), float(y), glyphs[g], fill))
    return found


def main(design):
    OUT.mkdir(parents=True, exist_ok=True)
    reader = PdfReader(design)
    paths = read_paths(reader)
    text = outlined_text(design)

    def pick(layer, x0=0, y0=0, x1=9999, y1=9999, form=False):
        return [p for p in paths if p['layer'] == layer and p['form'] == form
                and p['bb'][0] >= x0 and p['bb'][1] >= y0 and p['bb'][2] <= x1 and p['bb'][3] <= y1]

    def letters(x0, y0, x1, y1, dx, dy):
        return ''.join(f'\n<path transform="translate({x-dx:.2f} {y-dy:.2f})" d="{d}" fill="{c}"/>'
                       for x, y, d, c in text if x0 <= x <= x1 and y0 <= y <= y1)

    numerals = ''.join(letters(x-41, y+55, x+41, y+75, 44, 92)
                       for x in (169.5, 426.5, 683.5) for y in (177, 434, 691) if (x, y) != (426.5, 434))
    save('board.svg', pick('만다라트'), (44, 92, 766, 766), numerals)
    save('sheep.svg', pick('양', y0=375, y1=625) + pick('하트 눈'), (940, 380, 352, 242))
    save('sheep-red.svg', [p for p in pick('양', y0=375, y1=625) if p['fill'] == '#bf3a2b'] + pick('하트 눈'), (1064, 456, 100, 85))
    save('rules-top.svg', pick('양', y0=355, y1=375), (842, 359, 549, 13))
    save('rules-bottom.svg', pick('양', y0=628, y1=645), (842, 630, 549, 13))
    save('title.svg', [p for p in paths if p['form']], (841, 95, 550, 143))
    save('guide.svg', pick('쓰는 방법'), (890, 294, 464, 52), letters(945, 310, 1345, 325, 890, 294), nd=2)
    save('select.svg', pick('입력 도구', 205, 510, 295, 600)[:4], (208, 513, 85, 85))
    save('tab-line.svg', pick('입력 도구', 650, 78, 690, 82), (653, 78, 33, 4), stretch=True)
    save('button.svg', pick('글자'), (838, 789, 217, 60), stretch=True)
    save('card.svg', pick('추천 단어', 90, 604, 390, 697)[:3], (90, 605, 299, 91), stretch=True)
    save('underline.svg', pick('추천 단어', 107, 642, 224, 644), (108, 641, 115, 4), stretch=True)

    ticks = pick('입력 도구', 1080, 790, 1395, 820)
    big = [t for t in ticks if t['bb'][1] < 800]
    small = [t for t in ticks if t['bb'][1] >= 800]
    print('ticks', len(big), len(small))
    for name, group, step in (('tick-on', big, 0), ('tick-off', small, 0)):
        t = group[3]
        save(f'{name}.svg', [t], (round(t['bb'][0], 2), 796, 3, 22), nd=2)

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdfimages', '-png', design, f'{tmp}/im'], check=True, stderr=subprocess.DEVNULL)
        Image.open(f'{tmp}/im-000.png').convert('RGB').save(OUT / 'paper.webp', quality=70, method=4)
        wear = Image.open(f'{tmp}/im-002.png').convert('RGB')
        wear.putalpha(Image.open(f'{tmp}/im-003.png').convert('L').point(lambda v: round(v * .8)))
        wear.save(OUT / 'wear.webp', quality=60, method=4)


main(sys.argv[1])
