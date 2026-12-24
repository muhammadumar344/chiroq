export type Shape = 'wide' | 'pills' | 'round'
export type Side = 'F' | 'S'
export type PlanId = '1' | '2' | '2c' | '3' | '4'

export interface Cell {
  side: Side
  bay: number
  shape: Shape
}

export interface RoomArea {
  name: string
  area: number
}

export interface Flat {
  id: number
  floor: number
  plan: PlanId
  /** The drawn plan is turned over: this flat is its mirror image. */
  mirrored: boolean
  rooms: number
  area: number
  price: number
  sold: boolean
  cells: Cell[]
}

const FIRST_FLOOR = 2
const SHAPES: Record<string, Shape> = { w: 'wide', p: 'pills', o: 'round' }

export const PLANS: Record<PlanId, { rooms: number; front: string; areas: RoomArea[] }> = {
  '1': {
    rooms: 1,
    front: 'wo',
    areas: [
      { name: 'Yashash xonasi', area: 13.6 },
      { name: 'Oshxona', area: 12 },
      { name: 'Hammom', area: 6 },
      { name: 'Dahliz', area: 10.7 },
    ],
  },
  '2': {
    rooms: 2,
    front: 'pwo',
    areas: [
      { name: 'Yotoqxona', area: 12.8 },
      { name: 'Mehmonxona', area: 13.6 },
      { name: 'Oshxona', area: 12 },
      { name: 'Hammom', area: 6.2 },
      { name: 'Dahliz', area: 18.7 },
    ],
  },
  '2c': {
    rooms: 2,
    front: 'oww',
    areas: [
      { name: 'Oshxona', area: 10.9 },
      { name: 'Mehmonxona', area: 21.1 },
      { name: 'Yotoqxona', area: 10.5 },
      { name: 'Hammom', area: 7.2 },
      { name: 'Dahliz', area: 11.4 },
    ],
  },
  '3': {
    rooms: 3,
    front: 'ppwo',
    areas: [
      { name: 'Yotoqxona', area: 12.8 },
      { name: 'Bolalar xonasi', area: 12.8 },
      { name: 'Mehmonxona', area: 13.6 },
      { name: 'Oshxona', area: 12 },
      { name: 'Hammom', area: 6.2 },
      { name: 'Dahliz', area: 27 },
    ],
  },
  '4': {
    rooms: 4,
    front: 'ppw',
    areas: [
      { name: 'Yotoqxona', area: 12.8 },
      { name: 'Bolalar xonasi', area: 12.4 },
      { name: 'Mehmonxona', area: 13.9 },
      { name: 'Oshxona', area: 9.2 },
      { name: 'Ikkinchi yotoqxona', area: 12.4 },
      { name: 'Hammom', area: 6.2 },
      { name: 'Hojatxona', area: 3.9 },
      { name: 'Kiyim xonasi', area: 4.4 },
      { name: 'Dahliz', area: 16.8 },
    ],
  },
}

// One string per flat: its plan, then where its windows start and what they are, seen from the
// street from left to right. F is the front of the house, S the side facing the morning sun.
const FLOOR_A = ['1 F0 wo', '2 F2 pwo', '4 F5 ppw S0 wop', '2 S3 owp']
const FLOOR_B = ['2 F0 pwo', '1 F3 ow', '2c F5 oww S0 wp', '3 S2 owpp']
const TOP_A = ['1 F0 wo', '4 F2 ppw S0 wop', '2 S3 owp']
const TOP_B = ['1 F0 ow', '2c F2 oww S0 wp', '3 S2 owpp']

const HOUSE = [FLOOR_A, FLOOR_B, FLOOR_A, FLOOR_B, FLOOR_A, FLOOR_B, FLOOR_A, TOP_A, TOP_B, TOP_A]

const FREE = new Set([2, 5, 8, 11, 12, 15, 17, 22, 24, 26, 29, 31, 34, 36])

const RATE = 12_200_000
const RATE_PER_FLOOR = 150_000
const MILLION = 1_000_000

const readCells = (tokens: string[]): Cell[] => {
  const cells: Cell[] = []

  for (let i = 0; i < tokens.length; i += 2) {
    const start = tokens[i] ?? ''
    const side = start.startsWith('S') ? 'S' : 'F'
    const first = Number(start.slice(1))

    ;[...(tokens[i + 1] ?? '')].forEach((letter, step) => {
      cells.push({ side, bay: first + step, shape: SHAPES[letter] ?? 'wide' })
    })
  }

  return cells
}

const round1 = (value: number): number => Math.round(value * 10) / 10

export const planArea = (plan: PlanId): number =>
  round1(PLANS[plan].areas.reduce((sum, room) => sum + room.area, 0))

const buildHouse = (): Flat[] => {
  let id = 0

  return HOUSE.flatMap((rows, index) =>
    rows.map((row) => {
      id += 1
      const [name = '1', ...tokens] = row.split(' ')
      const plan = name as PlanId
      const floor = FIRST_FLOOR + index
      const area = planArea(plan)
      const rate = RATE + RATE_PER_FLOOR * index

      return {
        id,
        floor,
        plan,
        mirrored: tokens[1] !== PLANS[plan].front,
        rooms: PLANS[plan].rooms,
        area,
        price: Math.round((area * rate) / MILLION) * MILLION,
        sold: !FREE.has(id),
        cells: readCells(tokens),
      }
    }),
  )
}

export const FLATS: readonly Flat[] = buildHouse()
export const FREE_FLATS: readonly Flat[] = FLATS.filter((flat) => !flat.sold)
export const ROOM_COUNTS = [1, 2, 3, 4] as const

export const findFlat = (id: number | null): Flat | null =>
  FLATS.find((flat) => flat.id === id) ?? null

/** Free flats with this many rooms, cheapest first. `null` means any number of rooms. */
export const freeWith = (rooms: number | null): Flat[] =>
  FREE_FLATS.filter((flat) => rooms === null || flat.rooms === rooms).sort(
    (a, b) => a.price - b.price || a.id - b.id,
  )

export const sidesOf = (flat: Flat): Side[] =>
  (['F', 'S'] as const).filter((side) => flat.cells.some((cell) => cell.side === side))

/** The free flat after (or before) this one, walking up the house and starting again at the end. */
export const neighbour = (id: number, step: 1 | -1): Flat => {
  const at = FREE_FLATS.findIndex((flat) => flat.id === id)
  const next = FREE_FLATS[(at + step + FREE_FLATS.length) % FREE_FLATS.length]
  if (!next) throw new Error('The house has no free flats')
  return next
}

export const formatNumber = (value: number): string =>
  String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')

export const formatArea = (value: number): string => String(round1(value)).replace('.', ',')
