import type { Side } from './flats.ts'

export type Season = 'summer' | 'winter'

export interface SunPlace {
  /** Degrees clockwise from north. */
  azimuth: number
  /** Degrees above the horizon, negative at night. */
  height: number
}

export interface Span {
  from: number
  to: number
}

// Tashkent
const LATITUDE = 41.31
const LONGITUDE = 69.28
const ZONE_HOURS = 5

/** Which way each side of the house looks, in degrees clockwise from north. */
export const FACING: Record<Side, number> = { F: 218, S: 128 }

/** The longest and the shortest day, as the day number of the year. */
export const DAY_OF: Record<Season, number> = { summer: 172, winter: 355 }

const RAD = Math.PI / 180
const MINUTES = 24 * 60
/** The upper edge of the sun, bent by the air, shows this many degrees early. */
const HORIZON = -0.833
/** Below this height the neighbouring houses and trees are in the way. */
const CLEAR = 4
/** A ray that only grazes the wall does not get into the room. */
const GRAZE = 8

/** Where the sun is over Tashkent, `minutes` after midnight by the local clock. */
export const sunAt = (day: number, minutes: number): SunPlace => {
  const turn = ((2 * Math.PI) / 365) * (day - 1 + (minutes / 60 - 12) / 24)
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(turn) -
      0.032077 * Math.sin(turn) -
      0.014615 * Math.cos(2 * turn) -
      0.040849 * Math.sin(2 * turn))
  const tilt =
    0.006918 -
    0.399912 * Math.cos(turn) +
    0.070257 * Math.sin(turn) -
    0.006758 * Math.cos(2 * turn) +
    0.000907 * Math.sin(2 * turn) -
    0.002697 * Math.cos(3 * turn) +
    0.00148 * Math.sin(3 * turn)

  const solarMinutes = minutes + equation + 4 * LONGITUDE - 60 * ZONE_HOURS
  const hour = (solarMinutes / 4 - 180) * RAD
  const lat = LATITUDE * RAD
  const up = Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(hour)
  const east = -Math.cos(tilt) * Math.sin(hour)
  const north = Math.cos(lat) * Math.sin(tilt) - Math.sin(lat) * Math.cos(tilt) * Math.cos(hour)

  return {
    azimuth: (Math.atan2(east, north) / RAD + 360) % 360,
    height: Math.asin(up) / RAD,
  }
}

/** The stretches of the day, to the minute, when `check` holds. */
const spansWhere = (check: (minute: number) => boolean): Span[] => {
  const spans: Span[] = []
  let from: number | null = null

  for (let minute = 0; minute <= MINUTES; minute += 1) {
    const holds = minute < MINUTES && check(minute)
    if (holds && from === null) from = minute
    if (!holds && from !== null) {
      spans.push({ from, to: minute })
      from = null
    }
  }

  return spans
}

export const daylight = (day: number): Span => {
  const [span] = spansWhere((minute) => sunAt(day, minute).height > HORIZON)
  if (!span) throw new Error('The sun rises every day in Tashkent')
  return span
}

/** True when the sun shines through the windows on this side of the house. */
export const isSunlit = (side: Side, { azimuth, height }: SunPlace): boolean => {
  if (height < CLEAR) return false
  const across = Math.cos((azimuth - FACING[side]) * RAD) * Math.cos(height * RAD)
  return across > Math.sin(GRAZE * RAD)
}

export const sunlitSpans = (side: Side, day: number): Span[] =>
  spansWhere((minute) => isSunlit(side, sunAt(day, minute)))

export const sunlitMinutes = (sides: Side[], day: number): number =>
  spansWhere((minute) => {
    const place = sunAt(day, minute)
    return sides.some((side) => isSunlit(side, place))
  }).reduce((sum, span) => sum + span.to - span.from, 0)

export const clock = (minutes: number): string => {
  const whole = Math.round(minutes)
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

/** `7 soat 20 daqiqa`, rounded to ten minutes so it does not pretend to be exact. */
export const duration = (minutes: number): string => {
  const rounded = Math.round(minutes / 10) * 10
  const hours = Math.floor(rounded / 60)
  const rest = rounded % 60
  if (!hours) return `${rest} daqiqa`
  return rest ? `${hours} soat ${rest} daqiqa` : `${hours} soat`
}
