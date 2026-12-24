/** The size of the rendered picture. Every position in quads.json is a share of it. */
export const PICTURE = { width: 3520, height: 1800 } as const

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Where the picture lies on the screen: `x` and `y` are its corner, `scale` its size. */
export interface View {
  x: number
  y: number
  scale: number
}

export interface Size {
  width: number
  height: number
}

/** Below this shape of window the text goes above the house instead of beside it. */
const WIDE = 1.45

export const isWide = ({ width, height }: Size): boolean => width / height >= WIDE

/** The smallest box around these corners, given as x, y, x, y… in shares of the picture. */
export const boxAround = (corners: number[]): Box => {
  const xs = corners.filter((_, index) => index % 2 === 0)
  const ys = corners.filter((_, index) => index % 2 === 1)
  const x = Math.min(...xs) * PICTURE.width
  const y = Math.min(...ys) * PICTURE.height

  return {
    x,
    y,
    width: Math.max(...xs) * PICTURE.width - x,
    height: Math.max(...ys) * PICTURE.height - y,
  }
}

/** Puts `target` into `frame` as large as it goes, in the middle, but not over `maxScale`. */
export const fitInto = (target: Box, frame: Box, maxScale = Infinity): View => {
  const scale = Math.min(frame.width / target.width, frame.height / target.height, maxScale)

  return {
    scale,
    x: frame.x + frame.width / 2 - (target.x + target.width / 2) * scale,
    y: frame.y + frame.height / 2 - (target.y + target.height / 2) * scale,
  }
}

/** The share of a phone screen that the house keeps while a flat is open. */
export const HOUSE_SHARE = 0.36

/** On a wide screen this share of its width is pushed off the right side: only trees stand there. */
const BLEED = 0.055

/**
 * The whole house. On a wide screen the picture fills the height and keeps to the right, so the
 * empty park on the left carries the text. Otherwise the house stands under the text, `top`
 * pixels from the top.
 */
export const homeView = (screen: Size, house: Box, top: number): View => {
  if (isWide(screen)) {
    const scale = screen.height / PICTURE.height
    return { scale, x: screen.width * (1 + BLEED) - PICTURE.width * scale, y: 0 }
  }

  const side = screen.width * 0.03
  const frame = {
    x: side,
    y: top,
    width: screen.width - side * 2,
    height: Math.max(screen.height - top, 160),
  }
  // The street in front of the house stays on the bottom edge of the screen, so it counts as part
  // of the house; whatever height is left over goes above the roof
  const { scale, x } = fitInto({ ...house, height: PICTURE.height - house.y }, frame)
  // The picture ends not far to the right of the house, so on a short screen the house moves over
  const reach = screen.width - PICTURE.width * scale
  return { scale, x: Math.max(x, reach), y: screen.height - PICTURE.height * scale }
}

export const mixViews = (from: View, to: View, share: number): View => {
  // Growing by equal factors, not equal steps, feels like an even approach
  const scale = from.scale * (to.scale / from.scale) ** share
  const travelled = from.scale === to.scale ? share : (scale - from.scale) / (to.scale - from.scale)

  return {
    scale,
    x: from.x + (to.x - from.x) * travelled,
    y: from.y + (to.y - from.y) * travelled,
  }
}

export const ease = (share: number): number =>
  share < 0.5 ? 4 * share ** 3 : 1 - (-2 * share + 2) ** 3 / 2
