import quads from './quads.json'
import { PICTURE, boxAround, ease, mixViews, type Box, type View } from './view'

type Corners = number[]

/** The windows of one flat in the picture, in the order flats.ts lists them. */
export interface FlatShape {
  id: number
  /** One four-cornered outline for each side of the house the flat reaches. */
  outlines: Corners[]
  cells: Corners[]
  box: Box
}

/** The joints between the wall panels let light through, so a lamp only repaints what lies inside. */
const JOINT = 0.035

const shrink = (from: Corners): Corners => {
  const middle = [0, 1].map((axis) => {
    const values = from.filter((_, index) => index % 2 === axis)
    return values.reduce((sum, value) => sum + value, 0) / values.length
  })
  return from.map((value, index) => value + ((middle[index % 2] ?? value) - value) * JOINT)
}

const corners = (from: Corners, a: number, b: number): Corners =>
  [from[a * 2], from[a * 2 + 1], from[b * 2], from[b * 2 + 1]].map((value) => value ?? 0)

export const SHAPES: readonly FlatShape[] = quads.map(({ id, cells }) => {
  const bySide = (['F', 'S'] as const)
    .map((side) => cells.filter((cell) => cell.side === side).sort((a, b) => a.bay - b.bay))
    .filter((group) => group.length > 0)

  // Corners go round from the top left: 0 top left, 1 top right, 2 bottom right, 3 bottom left
  const outlines = bySide.map((group) => {
    const first = group[0]?.at ?? []
    const last = group[group.length - 1]?.at ?? []
    const left = corners(first, 0, 3)
    const right = corners(last, 1, 2)
    return [...left.slice(0, 2), ...right, ...left.slice(2)]
  })

  return {
    id,
    outlines,
    cells: cells.map((cell) => shrink(cell.at)),
    box: boxAround(cells.flatMap((cell) => cell.at)),
  }
})

/** The house from the roof sign down to the pavement. */
export const HOUSE_BOX: Box = (() => {
  const windows = boxAround(SHAPES.flatMap((shape) => shape.outlines.flat()))
  return {
    x: windows.x - 70,
    y: windows.y - 120,
    width: windows.width + 150,
    height: windows.height + 390,
  }
})()

/** The part of the picture that also exists in finer detail, for flying up to a window. */
export const DETAIL: Box = { x: 1780, y: 120, width: 1320, height: 1580 }

export interface Layer {
  dark: ImageBitmap
  lit: ImageBitmap
}

interface Sheet {
  area: Box
  layer: Layer
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
  /** Sheet pixels per picture pixel. */
  density: number
}

interface Lamp {
  level: number
  target: number
  /** Time constant of the fade, in milliseconds. */
  pace: number
  /** When a real switch is pressed the lamp stutters before it burns. */
  stutter: number | null
  /** The picture still shows the lamp's old level. */
  stale: boolean
}

const STUTTER: readonly [number, number][] = [
  [0, 0],
  [50, 0.8],
  [110, 0.15],
  [190, 0.2],
  [230, 1],
  [300, 0.45],
  [420, 1],
]
const STUTTER_LENGTH = 420

const stutterAt = (time: number): number => {
  for (let i = 1; i < STUTTER.length; i += 1) {
    const [start, from] = STUTTER[i - 1] ?? [0, 0]
    const [end, to] = STUTTER[i] ?? [0, 1]
    if (time <= end) return from + ((to - from) * (time - start)) / (end - start)
  }
  return 1
}

const makeSheet = (area: Box, layer: Layer): Sheet => {
  const canvas = document.createElement('canvas')
  canvas.width = layer.dark.width
  canvas.height = layer.dark.height
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas is not available')
  context.drawImage(layer.dark, 0, 0)
  return { area, layer, canvas, context, density: canvas.width / area.width }
}

const inside = (inner: Box, outer: Box): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height

/** Fills the parts of the screen the picture does not reach by drawing its edges out. */
export const drawStretched = (
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement | ImageBitmap,
  view: View,
  screen: { width: number; height: number },
): void => {
  const width = PICTURE.width * view.scale
  const height = PICTURE.height * view.scale
  const right = view.x + width
  const bottom = view.y + height
  const edge = 2

  context.drawImage(picture, view.x, view.y, width, height)
  if (view.x > 0) {
    context.drawImage(picture, 0, 0, edge, picture.height, 0, view.y, view.x + 1, height)
  }
  if (right < screen.width) {
    const from = picture.width - edge
    const space = screen.width - right + 1
    context.drawImage(picture, from, 0, edge, picture.height, right - 1, view.y, space, height)
  }

  const ratio = context.canvas.width / screen.width
  const line = (y: number, to: number, space: number): void => {
    const from = Math.min(context.canvas.height - edge, Math.max(0, Math.round(y * ratio)))
    context.drawImage(
      context.canvas,
      0,
      from,
      context.canvas.width,
      edge,
      0,
      to,
      screen.width,
      space,
    )
  }
  if (view.y > 0) line(view.y + 1, 0, view.y + 1)
  if (bottom < screen.height) line(bottom - 3, bottom - 1, screen.height - bottom + 1)
}

/** The night picture: every flat has its own lamp, and the camera can fly up to a window. */
export class NightHouse {
  view: View = { x: 0, y: 0, scale: 0.5 }

  private readonly canvas: HTMLCanvasElement
  private readonly context: CanvasRenderingContext2D
  private readonly calm: boolean
  private readonly lamps: Lamp[]
  private base: Sheet | null = null
  private detail: Sheet | null = null
  private screen = { width: 1, height: 1 }
  private flight: { from: View; to: View; start: number; length: number } | null = null
  private landed: ((arrived: boolean) => void) | null = null
  private frame = 0
  private last = 0

  constructor(canvas: HTMLCanvasElement, options: { calm: boolean }) {
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('Canvas is not available')
    this.canvas = canvas
    this.context = context
    this.calm = options.calm
    this.lamps = SHAPES.map(() => ({
      level: 0,
      target: 0,
      pace: 90,
      stutter: null,
      stale: false,
    }))
  }

  setPicture(layer: Layer): void {
    this.base = makeSheet({ x: 0, y: 0, ...PICTURE }, layer)
    this.repaintAll(this.base)
    this.wake()
  }

  setDetail(layer: Layer): void {
    this.detail = makeSheet(DETAIL, layer)
    this.repaintAll(this.detail)
    this.wake()
  }

  resize(width: number, height: number, ratio: number): void {
    this.screen = { width, height }
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.wake()
  }

  /** Fades one flat's lamp to `level`, or presses its switch. */
  light(id: number, level: number, how: 'fade' | 'switch' = 'fade', pace = 90): void {
    const lamp = this.lamps[id - 1]
    if (!lamp || (lamp.target === level && lamp.stutter === null)) return
    lamp.target = level
    lamp.pace = pace
    lamp.stutter = how === 'switch' && !this.calm && lamp.level < 0.5 ? performance.now() : null
    if (this.calm) {
      lamp.level = level
      lamp.stale = true
    }
    this.wake()
  }

  /** Moves the camera. Answers false when a newer flight took over on the way. */
  async flyTo(view: View, length = 900): Promise<boolean> {
    this.landed?.(false)
    this.landed = null
    if (this.calm || length === 0) {
      this.flight = null
      this.view = view
      this.wake()
      return true
    }
    this.flight = { from: this.view, to: view, start: performance.now(), length }
    this.wake()
    return new Promise((resolve) => (this.landed = resolve))
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private wake(): void {
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame((now) => this.tick(now))
  }

  private tick(now: number): void {
    const passed = Math.min(now - this.last, 64)
    let busy = false
    this.last = now

    this.lamps.forEach((lamp, index) => {
      if (lamp.stutter !== null) {
        const time = now - lamp.stutter
        lamp.level = stutterAt(time) * lamp.target
        if (time >= STUTTER_LENGTH) lamp.stutter = null
        lamp.stale = busy = true
      } else if (lamp.level !== lamp.target) {
        const gap = lamp.target - lamp.level
        lamp.level += gap * (1 - Math.exp(-passed / lamp.pace))
        if (Math.abs(lamp.target - lamp.level) < 0.01) lamp.level = lamp.target
        lamp.stale = busy = true
      }
      if (lamp.stale) {
        if (this.base) this.repaint(this.base, index)
        if (this.detail) this.repaint(this.detail, index)
        lamp.stale = false
      }
    })

    if (this.flight) {
      const share = Math.min((now - this.flight.start) / this.flight.length, 1)
      this.view = mixViews(this.flight.from, this.flight.to, ease(share))
      if (share === 1) {
        this.flight = null
        this.landed?.(true)
        this.landed = null
      } else busy = true
    }

    this.draw()
    this.frame = busy ? requestAnimationFrame((next) => this.tick(next)) : 0
  }

  private draw(): void {
    if (!this.base) return
    const { context, view, screen } = this
    const ratio = this.canvas.width / screen.width
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.imageSmoothingQuality = 'high'
    drawStretched(context, this.base.canvas, view, screen)

    if (this.detail && view.scale * ratio > this.base.density) {
      const { area, canvas } = this.detail
      context.drawImage(
        canvas,
        view.x + area.x * view.scale,
        view.y + area.y * view.scale,
        area.width * view.scale,
        area.height * view.scale,
      )
    }
  }

  private repaintAll(sheet: Sheet): void {
    this.lamps.forEach((lamp, index) => {
      if (lamp.level > 0) this.repaint(sheet, index)
    })
  }

  /** Lays the lit picture over the dark one inside the windows of one flat. */
  private repaint(sheet: Sheet, index: number): void {
    const shape = SHAPES[index]
    const level = this.lamps[index]?.level ?? 0
    if (!shape) return
    const { context, density, area, layer } = sheet

    for (const cell of shape.cells) {
      const box = boxAround(cell)
      if (!inside(box, area)) continue
      const x = Math.floor((box.x - area.x) * density) - 1
      const y = Math.floor((box.y - area.y) * density) - 1
      const width = Math.ceil(box.width * density) + 2
      const height = Math.ceil(box.height * density) + 2

      context.save()
      context.beginPath()
      for (let i = 0; i < cell.length; i += 2) {
        context.lineTo(
          ((cell[i] ?? 0) * PICTURE.width - area.x) * density,
          ((cell[i + 1] ?? 0) * PICTURE.height - area.y) * density,
        )
      }
      context.closePath()
      context.clip()
      context.globalAlpha = 1
      context.drawImage(layer.dark, x, y, width, height, x, y, width, height)
      context.globalAlpha = level
      context.drawImage(layer.lit, x, y, width, height, x, y, width, height)
      context.restore()
    }
  }
}
