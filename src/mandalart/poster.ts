import board from '../assets/art/board.svg'
import paper from '../assets/art/paper.webp'
import handle from '../assets/art/handle.svg?no-inline'
import sheep from '../assets/art/sheep.svg?no-inline'
import redSheep from '../assets/art/sheep-red.svg?no-inline'
import title from '../assets/art/title.svg'
import wear from '../assets/art/wear.webp'
import { BOARD_SIZE, CELL, TEXT_WIDTH, cellOrigin, textStyle, wrapText } from './layout'
import { cellKind, getCell, goalName, type Mandalart } from './model'
import { slogan } from './summary'

const INK = '#1d1a17'
const RED = '#bf3a2b'
const CREAM = '#eeeae2'
const BODY = '"Mandalart Batang", serif'
const LABEL = '"Song Myung", "Mandalart Batang", serif'

/**
 * Loads through fetch and a blob URL. Inside a sandboxed frame a plain image URL
 * counts as another origin, and the canvas would then refuse to export.
 */
async function loadImage(src: string): Promise<HTMLImageElement> {
  const res = await fetch(src)
  if (!res.ok) throw new Error(`image failed: ${res.status}`)
  const url = URL.createObjectURL(await res.blob())
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

type Layout = 'feed' | 'desktop' | 'phone'

export interface PictureFormat {
  id: Layout
  name: string
  /** Size of the file in pixels. */
  size: [number, number]
  file: string
}

export const FORMATS: PictureFormat[] = [
  { id: 'feed', name: '세로 이미지', size: [2160, 2700], file: '2027-mandalart.png' },
  { id: 'desktop', name: 'PC 배경', size: [1920, 1080], file: '2027-mandalart-pc.png' },
  { id: 'phone', name: '휴대폰 배경', size: [1290, 2796], file: '2027-mandalart-phone.png' },
]

/** Pixels per drawing unit. */
const SCALE: Record<Layout, number> = { feed: 2, desktop: 1, phone: 3 }

/** Paper and wear are landscape, so a tall picture takes them turned by 90 degrees. */
function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number, turn: boolean) {
  const [w, h] = turn ? [H, W] : [W, H]
  const s = Math.max(w / img.width, h / img.height)
  g.save()
  g.translate(W / 2, H / 2)
  if (turn) g.rotate(Math.PI / 2)
  g.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s)
  g.restore()
}

function drawBoard(
  g: CanvasRenderingContext2D,
  boardImg: HTMLImageElement,
  m: Mandalart,
  [left, top, size]: [number, number, number],
) {
  g.save()
  g.translate(left, top)
  g.scale(size / BOARD_SIZE, size / BOARD_SIZE)
  g.drawImage(boardImg, 0, 0, BOARD_SIZE, BOARD_SIZE)
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  for (let block = 0; block < 9; block++) {
    for (let cell = 0; cell < 9; cell++) {
      const ref = { block, cell }
      const text = getCell(m, ref).trim()
      if (!text) continue
      const kind = cellKind(ref)
      const label = kind !== 'action'
      const st = textStyle(ref, text)
      g.font = label ? `${st.size}px ${LABEL}` : `500 ${st.size}px ${BODY}`
      g.fillStyle = kind === 'goal' || kind === 'subgoal-mirror' ? CREAM : INK
      if ('letterSpacing' in g) g.letterSpacing = label ? `${st.size * 0.14}px` : '0px'
      const lines = wrapText(text, label ? CELL - 3 : TEXT_WIDTH, (s) => g.measureText(s).width)
      const { x, y } = cellOrigin(ref)
      const first = y + CELL / 2 - (lines.length * st.line) / 2
      const lift = kind === 'subgoal-mirror' ? 6 : 0
      lines.forEach((line, i) => g.fillText(line, x + CELL / 2, first + st.line * (i + 0.5) + st.size * 0.35 - lift))
    }
  }
  g.restore()
}

/** The black sheep of sheep.svg, in cell order around the red one: left, top, right, bottom. */
const FLOCK: [number, number, number, number][] = [
  [2, 6, 92, 80.5],
  [125, 17, 219, 80.5],
  [260, 3, 350, 80.5],
  [2, 96.5, 92, 159.5],
  [260, 85, 350, 159.5],
  [2, 161.5, 92, 239],
  [129, 164, 219, 239],
  [260, 176, 350, 239],
]

/** Nine sheep, each named after its part of the middle block: eight areas around the red goal. */
function drawFlock(
  g: CanvasRenderingContext2D,
  sheepImg: HTMLImageElement,
  redImg: HTMLImageElement,
  m: Mandalart,
  center: number,
  top: number,
) {
  const [colGap, rowGap] = [124, 113]
  for (let cell = 0; cell < 9; cell++) {
    const x = center + ((cell % 3) - 1) * colGap
    const feet = top + 76 + Math.floor(cell / 3) * rowGap
    const red = cell === 4
    g.save()
    g.globalCompositeOperation = 'multiply'
    if (red) {
      g.drawImage(redImg, x - 50, feet - 82, 100, 85)
    } else {
      const [l, t, rt, b] = FLOCK[cell < 4 ? cell : cell - 1]
      g.translate(x - (l + rt) / 2, feet - b)
      g.beginPath()
      if (cell === 1) {
        // The red sheep's head reaches up beside this one's feet.
        g.rect(l, t, rt - l, 60)
        g.rect(l, t + 60, 190 - l, b - t - 60)
      } else {
        g.rect(l, t, rt - l, b - t)
      }
      g.clip()
      g.drawImage(sheepImg, 0, 0, 352, 242)
    }
    g.restore()

    const name = red ? goalName(m) : getCell(m, { block: 4, cell }).trim()
    const size = name.length > 4 ? 16.5 : 20
    g.font = `${size}px ${LABEL}`
    g.textAlign = 'center'
    g.fillStyle = red ? RED : INK
    if ('letterSpacing' in g) g.letterSpacing = `${size * 0.08}px`
    g.fillText(name, x + size * 0.04, feet + 25)
    if ('letterSpacing' in g) g.letterSpacing = '0px'
  }
}

/** One centred line, with the goal in red. */
function drawLine(g: CanvasRenderingContext2D, parts: string[], goal: string, center: number, y: number, size: number) {
  g.font = `${size}px ${LABEL}`
  g.textAlign = 'left'
  let x = center - parts.reduce((w, p) => w + g.measureText(p).width, 0) / 2
  for (const part of parts) {
    g.fillStyle = part === goal ? RED : INK
    g.fillText(part, x, y)
    x += g.measureText(part).width
  }
}

/** Draws the finished mandalart as a picture to share or to use as a wallpaper. */
export async function renderPoster(m: Mandalart, { id, size }: PictureFormat): Promise<Blob> {
  const [paperImg, boardImg, titleImg, handleImg, wearImg, sheepImg, redImg] = await Promise.all(
    [paper, board, title, handle, wear, sheep, redSheep].map(loadImage),
  )
  await Promise.all([document.fonts.load(`500 14px ${BODY}`, '가'), document.fonts.load(`24px ${LABEL}`, '가')])

  const k = SCALE[id]
  const W = size[0] / k
  const H = size[1] / k
  const canvas = document.createElement('canvas')
  canvas.width = size[0]
  canvas.height = size[1]
  const g = canvas.getContext('2d')
  if (!g) throw new Error('canvas is not available')
  g.scale(k, k)

  /** Printed art, centred on `center`. */
  const print = (img: HTMLImageElement, center: number, y: number, w: number) => {
    g.globalCompositeOperation = 'multiply'
    g.drawImage(img, center - w / 2, y, w, (w * img.height) / img.width)
    g.globalCompositeOperation = 'source-over'
  }
  const [lead, goal, end] = slogan(m)
  const turn = id === 'phone'
  cover(g, paperImg, W, H, turn)

  if (id === 'feed') {
    print(titleImg, W / 2, 54, 600)
    drawBoard(g, boardImg, m, [(W - 964) / 2, 236, 964])
    drawLine(g, [`${lead} `, goal, end], goal, W / 2, 1262, 34)
  } else if (id === 'desktop') {
    // Clear of the menu bar above and of the dock or taskbar below.
    drawBoard(g, boardImg, m, [150, 88, 864])
    const x = 1417
    print(titleImg, x, 116, 600)
    print(sheepImg, x, 344, 480)
    drawLine(g, [lead], goal, x, 776, 36)
    drawLine(g, [goal, end], goal, x, 832, 36)
  } else {
    // Centred on the screen, below the lock screen clock and above its buttons.
    print(titleImg, W / 2, 218, 236)
    drawFlock(g, sheepImg, redImg, m, W / 2, 306)
    drawLine(g, [lead], goal, W / 2, 686, 19)
    drawLine(g, [goal, end], goal, W / 2, 713, 19)
  }
  cover(g, wearImg, W, H, turn)
  // Above the wear: a speck on the small account name can turn one letter into another.
  const [hx, hy, hw] = { feed: [W / 2, 1294, 151], desktop: [1417, 912, 176], phone: [W / 2, 846, 100] }[id]
  print(handleImg, hx, hy, hw)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty image'))), 'image/png'),
  )
}
