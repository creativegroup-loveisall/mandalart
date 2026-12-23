"""Cut the nine sheep of sheep.svg into heads, bodies and legs, like jointed paper puppets.

    python3 scripts/walk-sheep.py      # needs shapely; run after extract-art.py

Writes src/assets/art/sheep-walk.svg. At rest it looks the same as sheep.svg.
The movement itself is in src/index.css (.sheep__one, __head, __leg).
"""
import re
from pathlib import Path
from shapely import affinity
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

ART = Path(__file__).parent.parent / 'src/assets/art'
RED = '#bf3a2b'

# Each pose: the legs, measured from the top left of the sheep.
# (left, right) of the leg where it meets the belly, the belly line, the hip it
# turns on, then the turn in degrees at the front and at the back of a step.
POSES = {
    'walk': [((4, 17), 46.5, (13, 43), -10, 9), ((17, 28), 48, (23.5, 43), -10, 9),
             ((47, 57), 47.5, (53.5, 43), -18, 2), ((57, 76), 46.5, (59.5, 42), -2, 18)],
    'red': [((8, 19.5), 52.5, (13.5, 51.5), -9, 8), ((19.5, 32), 56, (26, 55), -9, 8),
            ((51.5, 61.5), 55.5, (56.5, 54.5), -15, 2), ((61.5, 80), 52, (66, 51), -2, 15)],
    'graze': [((4, 18.5), 35.5, (14.5, 31), -10, 10), ((18.5, 28.5), 37, (24, 32), -10, 10),
              ((51, 60.5), 35.5, (56, 31), -10, 10), ((60.5, 69), 35.5, (64, 31), -10, 10)],
    'stand': [((4, 17.5), 48.5, (12, 44), -10, 10), ((17.5, 27.5), 51, (22, 45), -10, 10),
              ((51, 60), 49.5, (56.5, 45), -10, 10), ((60, 70), 48.5, (62.5, 44), -10, 10)],
}
# The neck: a cut from its back to the chest, the joint, and the nod in degrees.
NECKS = {
    'walk': ((56, 12), (78, 33), (65, 24), 4),
    'red': ((63, 9), (86, 21), (73, 16), 3.5),
    'graze': ((74, 6), (70, 40), (70, 24), 4),
    'stand': ((56, 11), (78, 31), (65, 23), 4),
}
# In reading order, with the pose each one starts on. Twelve poses make a step.
FLOCK = [('walk', 0), ('graze', 4), ('stand', 9), ('graze', 7), ('red', 2), ('walk', 10), ('stand', 3), ('walk', 6), ('graze', 11)]


def polygon(d):
    points, pen = [], (0, 0)
    for cmd, args in re.findall(r'([MLC])([^MLC]*)', d):
        n = [float(v) for v in re.findall(r'-?\d*\.?\d+', args)]
        step = 6 if cmd == 'C' else 2
        for i in range(0, len(n), step):
            if cmd == 'C':
                x1, y1, x2, y2, x, y = n[i:i + 6]
                points.append(((pen[0] + 3 * x1 + 3 * x2 + x) / 8, (pen[1] + 3 * y1 + 3 * y2 + y) / 8))
            else:
                x, y = n[i:i + 2]
            pen = (x, y)
            points.append(pen)
    return Polygon(points).buffer(0)


def number(v):
    return re.sub(r'\.0$', '', f'{v:.1f}').replace('-0', '0') if abs(v) < .05 else re.sub(r'\.0$', '', f'{v:.1f}')


def path(shape):
    out = ''
    for part in getattr(shape, 'geoms', [shape]):
        if part.geom_type != 'Polygon' or part.area < .05:
            continue
        for ring in [part.exterior, *part.interiors]:
            out += 'M' + 'L'.join(f'{number(x)} {number(y)}' for x, y in ring.simplify(.04).coords[:-1]) + 'Z'
    return f'<path fill-rule="evenodd" d="{out}"/>'


def joint(name, content, hip, **values):
    style = ''.join(f';--{k}:{v}' for k, v in values.items())
    return f'<g class="sheep__{name}" style="transform-origin:{number(hip[0])}px {number(hip[1])}px{style}">{content}</g>'


def beyond(cut, reach):
    """Everything on the head's side of the neck cut, moved back by `reach`."""
    (x0, y0), (x1, y1) = cut
    length = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** .5
    dx, dy = (y1 - y0) / length, (x0 - x1) / length
    if dx < 0:
        dx, dy = -dx, -dy
    far = 60
    ends = [(x0 + dy * far, y0 - dx * far), (x1 - dy * far, y1 + dx * far)]
    near = [(x - dx * reach, y - dy * reach) for x, y in ends]
    return Polygon([*near, *((x + dx * far, y + dy * far) for x, y in reversed(ends))])


def main():
    source = (ART / 'sheep.svg').read_text()
    flock = [[] for _ in FLOCK]
    for d, fill in re.findall(r'<path d="([^"]*)" fill="([^"]*)"/>', source):
        shape = polygon(d)
        if shape.is_empty:
            continue
        x, y = shape.centroid.coords[0]
        i = 4 if fill == RED else min(int(x // 117), 2) + 3 * (0 if y < 81 else 1 if y < 161 else 2)
        flock[i].append(shape)

    # Crosswise pairs of legs take turns.
    turns = [0, 6, 6, 0]
    out = []
    red = f' fill="{RED}"'
    for (pose, start), parts in zip(FLOCK, flock):
        whole = unary_union(parts)
        left, top = whole.bounds[:2]
        # The leg reaches up into the body, so that no gap opens when it turns.
        # The red sheep is an outline, where a longer reach would show.
        reach = 1 if pose == 'red' else 5
        body, pieces = whole, ''
        for k, ((x0, x1), belly, hip, front, back) in enumerate(POSES[pose]):
            # The third leg leans back: its foot is left of where it meets the belly.
            lean = 4 if k == 2 else 0
            area = lambda y: affinity.translate(box(x0, y, x1, 90).union(box(x0 - lean, belly + 14, x1, 90)), left, top)
            pieces += joint('leg', path(whole.intersection(area(belly - reach))), (left + hip[0], top + hip[1]),
                            front=f'{front}deg', swing=f'{back - front}deg', pose=(start + turns[k]) % 12)
            body = body.difference(area(belly))
        *cut, pin, nod = NECKS[pose]
        side = lambda r: affinity.translate(beyond(cut, r), left, top)
        # A leg can lie on the head's side of the cut, so take the head from the body only.
        head = joint('head', path(body.intersection(side(reach))), (left + pin[0], top + pin[1]), nod=f'{nod}deg')
        pieces += path(body.difference(side(0))) + head
        middle = f'transform-origin:{number(left + 40)}px {number(top + 40)}px;--pose:{start}'
        out.append(f'<g class="sheep__one" style="{middle}"{red if pose == "red" else ""}>{pieces}</g>')
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 352 242" fill="#1d1a17">\n' + '\n'.join(out) + '\n</svg>\n'
    (ART / 'sheep-walk.svg').write_text(svg)
    print(len(svg))


main()
