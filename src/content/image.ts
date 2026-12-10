import { asset } from '../asset'
import { supabase } from '../supabase'
import { DEMO } from './store'

const BUCKET = 'public-assets'
const SUPA_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')

/** 'img/…' and 'brand/…' are files shipped with the site; 'site/…' lives in Supabase Storage. */
export function imageUrl(path: string): string {
  if (!path) return ''
  if (/^(data:|blob:|https?:)/.test(path)) return path
  if (path.startsWith('site/')) return SUPA_URL ? `${SUPA_URL}/storage/v1/object/public/${BUCKET}/${path}` : ''
  return asset(path)
}

/** Resizes in the browser (max side `max` px) and encodes as WebP, so uploads stay light. */
async function toWebp(file: File, max: number): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const width = Math.round(bmp.width * k); const height = Math.round(bmp.height * k)
  const c = document.createElement('canvas'); c.width = width; c.height = height
  c.getContext('2d')!.drawImage(bmp, 0, 0, width, height)
  bmp.close()
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/webp', 0.84))
  return { blob, width, height }
}

/** Uploads an image to public-assets/site/<folder>/…; in the preview demo it returns a small data URL instead. */
export async function uploadImage(file: File, folder: string): Promise<{ path: string; width: number; height: number }> {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error('type')
  if (DEMO) {
    const { blob, width, height } = await toWebp(file, 1000)
    const path = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(blob) })
    return { path, width, height }
  }
  const { blob, width, height } = await toWebp(file, 2000)
  const path = `site/${folder}/${crypto.randomUUID()}.webp`
  const { error } = await supabase!.storage.from(BUCKET).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw error
  return { path, width, height }
}

/** Removes an uploaded file (only files under site/; images shipped with the site are left alone). */
export async function removeImage(path: string) {
  if (DEMO || !path.startsWith('site/') || !supabase) return
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) console.warn('storage remove', error.message)
}
