// Shared geometry for the component map, its named parts and the camera.
import { arrow, circle, g, GREEN, GT, HAIR, INK, line, lines, MUTED, ORANGE, PAPER, rect, text } from './_draw.mjs'

export const STAGES = ['Tokens', 'Embeddings', 'Attention', 'Neural network', 'Next token', 'One token out']

export function stageMapLayout({ x = 118, y = 286, w = 1684, h, compact = false } = {}) {
  const gap = compact ? 26 : 70
  const columns = compact ? 6 : 3
  const weights = compact ? [1, 1.33, 1, 1, 1, 1] : [1, 1, 1]
  const unit = (w - (columns - 1) * gap) / weights.reduce((sum, weight) => sum + weight, 0)
  const widths = weights.map(weight => unit * weight)
  const starts = widths.map((_, i) => x + widths.slice(0, i).reduce((sum, width) => sum + width + gap, 0))
  const column = i => compact || i < 3 ? i : 5 - i
  const bw = widths[0]
  const bh = compact ? h ?? 130 : 228
  const dy = compact ? 0 : (h ?? 565) - bh
  const boxes = STAGES.map((_, i) => ({
    x: starts[column(i)],
    y: y + (i < 3 ? 0 : dy), w: widths[column(i)], h: bh,
  }))
  const centre = b => [b.x + b.w / 2, b.y + b.h / 2]
  const stops = boxes.map(centre)
  const arrows = boxes.slice(0, -1).map((b, i) => {
    const [cx, cy] = stops[i], [tx, ty] = stops[i + 1]
    const horizontal = cy === ty
    const sign = Math.sign(tx - cx)
    return horizontal
      ? [[cx + sign * (b.w / 2 + 6), cy], [tx - sign * (boxes[i + 1].w / 2 + 6), ty]]
      : [[cx, cy + bh / 2 + 8], [tx, ty - bh / 2 - 8]]
  })
  const bounds = { x, y, w, h: bh + dy }
  return { boxes, stops, arrows, bounds, parts: {
    ...Object.fromEntries(boxes.map((b, i) => ['box:' + i, b])),
    topRow: { x, y, w, h: bh },
    block: { x: boxes[2].x, y, w: bw, h: bh + dy },
  } }
}

function glyph(i, x, y, id) {
  if (i === 0) return rect(x - 96, y - 24, 100, 58, 9, PAPER, GREEN) +
    rect(x + 15, y - 24, 77, 58, 9, PAPER, GREEN) +
    text(x - 46, y + 21, 'Spark', 44, 400, INK, 'middle') + text(x + 53, y + 21, 'les', 44, 400, INK, 'middle')
  if (i === 1) return [0, 1, 2, 3, 4, 5].map(j => rect(x - 132 + 45 * j, y - 20, 37, 50, 5, j % 3 ? PAPER : GT, GREEN)).join('')
  if (i === 2) return [-1, 0, 1].map(j => g(id + '-link-' + (j + 1), line(x - 120, y, x + 119, y + j * 32, GREEN, 5 + 3 * j)) +
    circle(x + 119, y + j * 32, 9, GREEN, null)).join('') + circle(x - 120, y, 12, GREEN, null)
  if (i === 3) return [-1, 0, 1].flatMap(j => [-1, 0, 1].map(k => line(x - 100, y + j * 29, x + 100, y + k * 29, HAIR, 4))).join('') +
    [-1, 0, 1].map(j => circle(x - 100, y + j * 29, 12, GT, GREEN) + circle(x + 100, y + j * 29, 12, GT, GREEN)).join('')
  if (i === 4) return [185, 112, 65].map((w, j) => line(x - 93, y - 20 + j * 25, x - 93 + w, y - 20 + j * 25, j === 0 ? ORANGE : GREEN, 12)).join('')
  return rect(x - 42, y - 28, 84, 64, 12, GT, GREEN)
}

export function stageMap(e, id) {
  const { boxes, arrows } = stageMapLayout(e)
  const shown = e.shown ?? 5
  return arrows.map(([a, b], i) => g(id + '-arrow-' + i, arrow(...a, ...b, MUTED, 4, e.compact ? 8 : 16))).join('') +
    boxes.map((b, i) => {
      const active = e.active === i, visible = i < shown || (i === 5 && e.showOutput !== false)
      const cx = b.x + b.w / 2
      const ly = b.y + (e.compact ? 78 : e.pictures ? 73 : 132)
      const fill = active ? GT : visible ? PAPER : 'none'
      const shell = g(id + '-tile-' + i, rect(b.x, b.y, b.w, b.h, 23, fill, active ? GREEN : HAIR, active ? 7 : 4))
      const wrapped = e.compact && (i === 3 || i === 5)
      const label = wrapped
        ? lines(cx, b.y + 54, i === 3 ? ['Neural', 'network'] : ['One token', 'out'], 44, 48, 500, INK, 'middle')
        : text(cx, ly, STAGES[i], e.compact ? 44 : 55, 500, INK, 'middle')
      const name = g(id + '-label-' + i, label, visible ? '' : 'opacity="0"')
      const picture = !e.compact && e.pictures && !e.omitPictures?.includes(i)
        ? g(id + '-picture-' + i, glyph(i, cx, b.y + 151, id), visible ? '' : 'opacity="0"') : ''
      return g(id + '-box-' + i, shell + name + picture)
    }).join('')
}

// Rows carry the relative weights used by the post-filter sample. The pointer is
// separately addressable, so a build can rotate it without redrawing the dial.
export function samplingDial(e, id) {
  const { x, y, r = 244, rows, angle = 0 } = e
  if (!rows.length || rows.some(row => !Number.isFinite(row.weight) || row.weight <= 0)) {
    throw new Error('samplingDial requires positive finite weights')
  }
  const total = rows.reduce((sum, row) => sum + row.weight, 0)
  const point = (degrees, radius) => [x + radius * Math.sin(degrees * Math.PI / 180), y - radius * Math.cos(degrees * Math.PI / 180)]
  let start = 0
  const sectors = rows.map(({ weight, color }, i) => {
    const sweep = 360 * weight / total
    const a = point(start, r), b = point(start + sweep, r)
    start += sweep
    if (sweep >= 359.999) return circle(x, y, r, color ?? GREEN, PAPER, 4)
    return `<path id="${id}-sector-${i}" d="M${x},${y} L${a} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${b} Z" fill="${color ?? GREEN}" stroke="${PAPER}" stroke-width="3"/>`
  }).join('')
  const pointer = arrow(x, y, x, y - r * .89, INK, 9, 24)
  return sectors + g(id + '-pointer', pointer, `transform="rotate(${angle} ${x} ${y})"`) + circle(x, y, 15, PAPER, INK, 5)
}
