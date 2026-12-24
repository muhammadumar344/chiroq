import { drawStretched } from './house'
import { DAY_OF, daylight, type Season, type Span } from './sun'
import type { View } from './view'

const files = import.meta.glob<string>('./img/day-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const framesOf = (season: Season): string[] =>
  Object.keys(files)
    .filter((name) => name.includes(season))
    .sort()
    .map((name) => files[name] ?? '')

/** The pictures start and end this long after sunrise and before sunset, in minutes. */
const MARGIN = 8

export const DAYLIGHT: Record<Season, Span> = {
  summer: daylight(DAY_OF.summer),
  winter: daylight(DAY_OF.winter),
}

/** First a few pictures spread over the day, then the ones between them. */
const loadingOrder = (count: number): number[] => {
  const order = new Set<number>()
  for (let step = count - 1; step >= 1; step = Math.floor(step / 2)) {
    for (let index = 0; index < count; index += step) order.add(index)
  }
  return [...order]
}

/** The same house by day: one picture for every forty minutes, melting into each other. */
export class DayHouse {
  view: View = { x: 0, y: 0, scale: 0.5 }

  private readonly canvas: HTMLCanvasElement
  private readonly context: CanvasRenderingContext2D
  /** On small screens every second picture is enough. */
  private readonly step: number
  private pictures: (ImageBitmap | undefined)[] = []
  private season: Season | null = null
  private minute = 0
  private screen = { width: 1, height: 1 }
  private frame = 0

  constructor(canvas: HTMLCanvasElement, options: { small: boolean }) {
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('Canvas is not available')
    this.canvas = canvas
    this.context = context
    this.step = options.small ? 2 : 1
  }

  resize(width: number, height: number, ratio: number): void {
    this.screen = { width, height }
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.wake()
  }

  show(minute: number): void {
    this.minute = minute
    this.wake()
  }

  async load(season: Season): Promise<void> {
    if (this.season === season) return
    this.season = season
    const old = this.pictures
    const urls = framesOf(season).filter((_, index) => index % this.step === 0)
    const pictures: (ImageBitmap | undefined)[] = urls.map(() => undefined)

    for (const index of loadingOrder(urls.length)) {
      const response = await fetch(urls[index] ?? '')
      const picture = await createImageBitmap(await response.blob())
      if (this.season !== season) {
        picture.close()
        return
      }
      pictures[index] = picture
      if (this.pictures !== pictures) {
        // Keep the other season on screen until the first picture of this one is here
        this.pictures = pictures
        old.forEach((bitmap) => bitmap?.close())
      }
      this.wake()
    }
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private wake(): void {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.draw()
    })
  }

  private nearest(position: number): ImageBitmap | undefined {
    let best: ImageBitmap | undefined
    let distance = Infinity
    this.pictures.forEach((picture, index) => {
      if (!picture || Math.abs(index - position) >= distance) return
      best = picture
      distance = Math.abs(index - position)
    })
    return best
  }

  private draw(): void {
    if (!this.season || !this.pictures.length) return
    const { context, view, screen } = this
    const ratio = this.canvas.width / screen.width
    const { from, to } = DAYLIGHT[this.season]
    const share = (this.minute - from - MARGIN) / (to - from - MARGIN * 2)
    const position = Math.min(1, Math.max(0, share)) * (this.pictures.length - 1)
    const before = this.pictures[Math.floor(position)]
    const after = this.pictures[Math.ceil(position)]

    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.imageSmoothingQuality = 'high'
    context.globalAlpha = 1

    if (!before || !after) {
      const picture = this.nearest(position)
      if (picture) drawStretched(context, picture, view, screen)
      return
    }
    drawStretched(context, before, view, screen)
    if (after !== before) {
      context.globalAlpha = position % 1
      drawStretched(context, after, view, screen)
      context.globalAlpha = 1
    }
  }
}
