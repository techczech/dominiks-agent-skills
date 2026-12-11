#!/usr/bin/env python3
"""Frame fill check (rule D34, 11 Dec 2026): how much of the safe area a settled build state fills.

    python3 kit/tools/fill-check.py <video.mp4 | stills-folder> --plan plan.json [--look look.json] [--strict] [--all]

One still per build state: 0.6 s after the scene's incoming move has settled, and 0.6 s after each unit time (a build), skipping any
sample that would land after the next build or the scene end. Scenes whose slide layout is section, title, closing or quote, and
scenes without narration, are skipped, and so are states marked as a title arriving large (D35): a plan unit with
`"state": "title"`, or `slide.firstState: "title"` for a scene's opening state. A folder of stills is read instead of the MP4 when given: each file name carries its time in
seconds as its first number (t0012.60.png, 12.6.jpg); stills in skipped scenes are left out.

Per still, inside the safe area (x 120-1800, y 70-990 on the 1920x1080 canvas; the caption band below y 990 is never counted):
content = pixels differing from the paper colour (look.json `paper`) by more than the tolerance in any channel. Reported:
bounding-box fill %, 8x6 grid occupancy % (a cell counts when 2% or more of it is content), and the largest empty rectangle of
grid cells as % of the safe area. A still fails when grid occupancy is under 55% or the largest empty block is over 35%.

Prints `fail  <m:ss.s>  <scene>  ...` per failing still (and `ok ...` lines with --all), then `checked N stills: K failures`.
Exit 1 with --strict when any still fails, else 0. Needs Python 3 with Pillow, and ffmpeg for an MP4. Read-only.
"""
import argparse
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageChops

W, H = 1920, 1080
SAFE = (120, 70, 1800, 990)          # x0, y0, x1, y1 on the canvas
COLS, ROWS = 8, 6
CELL_MIN = 0.02                       # a grid cell is occupied when this share of it is content
MIN_OCC, MAX_EMPTY = 0.55, 0.35
EXEMPT = {'section', 'title', 'closing', 'quote'}
SAMPLE_W, SAMPLE_H = 480, 270         # stills are measured at this size (a quarter of the canvas)
SETTLE = 0.6


def transition_dur(tr):
    """Seconds the kit spends moving into a scene (index.mjs pickTransition, approximately)."""
    if tr is None:
        return 1.2                    # push-left default
    if isinstance(tr, str):
        return {'cut': 0.08, 'crossfade': 0.5}.get(tr, 1.2)
    if isinstance(tr, dict):
        if tr.get('dur') is not None:
            return float(tr['dur'])
        return {'cut': 0.08, 'crossfade-cut': 0.5, 'crossfade': 0.5}.get(tr.get('name'), 1.2)
    return 1.2


def sample_times(plan):
    """[(t, scene id)] one per settled build state of every narrated content scene."""
    out = []
    for i, s in enumerate(plan.get('scenes', [])):
        slide = s.get('slide') or {}
        if slide.get('layout') in EXEMPT or slide.get('variant') in EXEMPT or not (s.get('narration') or '').strip():
            continue
        start, end = float(s['start']), float(s['end'])
        settled = start + (transition_dur(s.get('transition')) if i else 0)
        events = sorted({float(u['t']) for u in s.get('units', []) if u.get('t') is not None and start <= float(u['t']) < end})
        # a state that is only a title arriving large (D35) is a title card: units[].state == 'title', slide.firstState == 'title'
        titled = {round(float(u['t']), 3) for u in s.get('units', []) if u.get('state') == 'title' and u.get('t') is not None}
        if (s.get('slide') or {}).get('firstState') == 'title':
            titled.add(round(start, 3))
        bounds = events + [end]
        states = [(start, bounds[0])] + [(e, bounds[j + 1]) for j, e in enumerate(events)]
        for t0, t1 in states:
            if round(t0, 3) in titled:
                continue
            t = max(t0, settled) + SETTLE
            if t >= t1 - 0.05:                # the next build comes first: take the middle of the state if it lasts at all
                if t1 - max(t0, settled) < 0.3:
                    continue
                t = (max(t0, settled) + t1) / 2
            out.append((round(t, 3), s.get('slideId', str(i + 1))))
    return out


def scene_of(plan, t):
    for s in plan.get('scenes', []):
        if float(s['start']) <= t < float(s['end']):
            slide = s.get('slide') or {}
            exempt = slide.get('layout') in EXEMPT or slide.get('variant') in EXEMPT or not (s.get('narration') or '').strip()
            return s.get('slideId'), exempt
    return None, True


def frame_at(mp4, t):
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', mp4, '-frames:v', '1', '-vf', f'scale={SAMPLE_W}:{SAMPLE_H}',
           '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    r = subprocess.run(cmd, capture_output=True, timeout=60)
    if r.returncode or len(r.stdout) < SAMPLE_W * SAMPLE_H * 3:
        return None
    return Image.frombytes('RGB', (SAMPLE_W, SAMPLE_H), r.stdout[:SAMPLE_W * SAMPLE_H * 3])


def hex_rgb(h):
    h = h.strip().lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def largest_empty(grid):
    """Largest all-empty rectangle of cells (grid[r][c] True = occupied), as a cell count."""
    best, heights = 0, [0] * COLS
    for r in range(ROWS):
        for c in range(COLS):
            heights[c] = heights[c] + 1 if not grid[r][c] else 0
        for c0 in range(COLS):
            h = heights[c0]
            for c1 in range(c0, COLS):
                h = min(h, heights[c1])
                if not h:
                    break
                best = max(best, h * (c1 - c0 + 1))
    return best


def measure(img, paper, tol):
    img = img.convert('RGB').resize((SAMPLE_W, SAMPLE_H))
    sx, sy = SAMPLE_W / W, SAMPLE_H / H
    box = (round(SAFE[0] * sx), round(SAFE[1] * sy), round(SAFE[2] * sx), round(SAFE[3] * sy))
    crop = img.crop(box)
    diff = ImageChops.difference(crop, Image.new('RGB', crop.size, paper))
    r, g, b = diff.split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > tol else 0)
    cw, ch = crop.size
    bb = mask.getbbox()
    bbox_fill = ((bb[2] - bb[0]) * (bb[3] - bb[1]) / (cw * ch)) if bb else 0.0
    grid = []
    for row in range(ROWS):
        line = []
        for col in range(COLS):
            x0, x1 = round(col * cw / COLS), round((col + 1) * cw / COLS)
            y0, y1 = round(row * ch / ROWS), round((row + 1) * ch / ROWS)
            cell = mask.crop((x0, y0, x1, y1))
            on = cell.histogram()[255]
            line.append(on >= CELL_MIN * (x1 - x0) * (y1 - y0))
        grid.append(line)
    occ = sum(sum(r) for r in grid) / (COLS * ROWS)
    empty = largest_empty(grid) / (COLS * ROWS)
    return bbox_fill, occ, empty


def mmss(t):
    return f'{int(t // 60)}:{t % 60:04.1f}'


def main():
    ap = argparse.ArgumentParser(description='Frame fill check (D34).')
    ap.add_argument('source', help='rendered MP4, or a folder of stills whose names carry their time in seconds')
    ap.add_argument('--plan', required=True)
    ap.add_argument('--look', help='look.json (paper colour); default: beside plan.json')
    ap.add_argument('--tolerance', type=int, default=18)
    ap.add_argument('--strict', action='store_true', help='exit 1 when any still fails')
    ap.add_argument('--all', action='store_true', help='print passing stills too')
    a = ap.parse_args()

    plan = json.load(open(a.plan))
    look_path = a.look or os.path.join(os.path.dirname(os.path.abspath(a.plan)), 'look.json')
    paper = '#fdfdfb'
    if os.path.exists(look_path):
        paper = json.load(open(look_path)).get('paper', paper)
    paper = hex_rgb(paper)

    if os.path.isdir(a.source):
        items = []
        for f in sorted(os.listdir(a.source)):
            if not f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
                continue
            m = re.search(r'(\d+(?:\.\d+)?)', f)
            if not m:
                continue
            t = float(m.group(1))
            sid, exempt = scene_of(plan, t)
            if sid is not None and not exempt:
                items.append((t, sid, os.path.join(a.source, f)))
        load = lambda it: Image.open(it[2])
    else:
        items = [(t, sid, a.source) for t, sid in sample_times(plan)]
        load = lambda it: frame_at(it[2], it[0])

    with ThreadPoolExecutor(max_workers=6) as pool:
        imgs = list(pool.map(load, items))

    fails, checked = 0, 0
    for (t, sid, _), img in zip(items, imgs):
        if img is None:
            print(f'skip  {mmss(t)}  {sid}  no frame read')
            continue
        checked += 1
        bbox_fill, occ, empty = measure(img, paper, a.tolerance)
        bad = occ < MIN_OCC or empty > MAX_EMPTY
        fails += bad
        if bad or a.all:
            why = '; '.join(x for x in (f'grid occupancy {occ:.0%} < 55%' if occ < MIN_OCC else '',
                                        f'empty block {empty:.0%} > 35%' if empty > MAX_EMPTY else '') if x)
            print(f"{'fail' if bad else 'ok  '}  {mmss(t)}  {sid}  occupancy {occ:.0%}, bbox {bbox_fill:.0%}, largest empty {empty:.0%}"
                  + (f'  ({why})' if why else ''))
    print(f'checked {checked} stills: {fails} failures (fill under 55% of the safe area or an empty block over 35%; D34)')
    sys.exit(1 if (a.strict and fails) else 0)


if __name__ == '__main__':
    main()
