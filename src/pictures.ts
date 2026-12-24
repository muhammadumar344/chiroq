import type { Layer } from './house'
import darkUrl from './img/night-dark.webp'
import darkDetailUrl from './img/night-dark-detail.webp'
import darkSmallUrl from './img/night-dark-small.webp'
import litUrl from './img/night-lit.webp'
import litDetailUrl from './img/night-lit-detail.webp'
import litSmallUrl from './img/night-lit-small.webp'

const load = async (url: string): Promise<ImageBitmap> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return createImageBitmap(await response.blob())
}

const loadLayer = async (dark: string, lit: string): Promise<Layer> => {
  const [darkPicture, litPicture] = await Promise.all([load(dark), load(lit)])
  return { dark: darkPicture, lit: litPicture }
}

/** `density`: how many screen pixels one picture pixel will cover. */
export const loadNight = (density: number): Promise<Layer> =>
  density > 0.66 ? loadLayer(darkUrl, litUrl) : loadLayer(darkSmallUrl, litSmallUrl)

export const loadDetail = (): Promise<Layer> => loadLayer(darkDetailUrl, litDetailUrl)
