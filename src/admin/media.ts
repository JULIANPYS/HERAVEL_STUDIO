// Gallery media processing in the admin's browser: optimise photos (WebP + thumbnail),
// take a cover frame from videos, pixelate faces and store everything in Supabase Storage.
import { supabase } from '../supabase'
import { DEMO } from '../content/store'
import type { FaceBox, MediaCategory } from '../content/types'
import { detectFaces, pixelate } from './faces'

export const PUBLIC_BUCKET = 'public-assets'
export const PRIVATE_BUCKET = 'media-originals'
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024 // Supabase free plan: 50 MB per file
const FULL = 2000   // longest side of the public photo
const THUMB = 720   // longest side of the grid thumbnail
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

export const kindOf = (f: File): 'image' | 'video' | null =>
  IMAGE_TYPES.includes(f.type) ? 'image' : VIDEO_TYPES.includes(f.type) ? 'video' : null

export async function sha256(file: Blob): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Guesses the category from the folder names of a file chosen with "Subir carpeta". */
export function categoryFromPath(path: string): MediaCategory | null {
  const parts = path.split('/').slice(0, -1).reverse() // nearest folder first
  const rules: [RegExp, MediaCategory][] = [
    [/baby ?shower/, 'babyshower'],
    [/quince|\bxv\b/, 'quinceanera'],
    [/aniversario|anniversary|bodas de oro/, 'anniversary'],
    [/infantil|ninos|kids|\b1 (year|ano)|primer ano/, 'kids'],
    [/cumple|birthday/, 'birthday'],
    [/invitaci|invitation|papeleria|stationery/, 'invitation'],
    [/matrimonio|boda|wedding/, 'wedding'],
    [/despedida|bridal/, 'bridal_shower'],
  ]
  for (const p of parts) {
    const s = p.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    for (const [re, cat] of rules) if (re.test(s)) return cat
  }
  return null
}

type Encoded = { blob: Blob; width: number; height: number }

/** Draws the source at most `max` px on its longest side, optionally pixelates faces, encodes WebP. */
export async function encode(src: CanvasImageSource & { width: number; height: number }, max: number, quality: number, boxes?: FaceBox[]): Promise<Encoded> {
  const sw = (src as HTMLVideoElement).videoWidth || src.width; const sh = (src as HTMLVideoElement).videoHeight || src.height
  const k = Math.min(1, max / Math.max(sw, sh))
  const width = Math.max(1, Math.round(sw * k)); const height = Math.max(1, Math.round(sh * k))
  const c = document.createElement('canvas'); c.width = width; c.height = height
  const ctx = c.getContext('2d')!
  ctx.drawImage(src, 0, 0, width, height)
  if (boxes?.length) pixelate(ctx, boxes)
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/webp', quality))
  return { blob, width, height }
}

const blobToDataUrl = (b: Blob) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(b) })

/** Stores a file and returns its path. Preview demo: keeps it in the browser instead. */
export async function put(bucket: string, path: string, blob: Blob, contentType: string): Promise<string> {
  if (DEMO) return contentType.startsWith('video/') ? URL.createObjectURL(blob) : blobToDataUrl(blob)
  const { error } = await supabase!.storage.from(bucket).upload(path, blob, { contentType, cacheControl: '31536000', upsert: false })
  if (error) throw error
  return path
}

/** Deletes stored files (ignores files shipped with the site and demo data). */
export async function drop(bucket: string, paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p && (bucket === PRIVATE_BUCKET || p.startsWith('site/')))
  if (DEMO || !supabase || !list.length) return
  const { error } = await supabase.storage.from(bucket).remove(list)
  if (error) console.warn('storage remove', error.message)
}

/** Loads a stored image for editing (private originals need the admin session). */
export async function loadImage(bucket: string, path: string, publicUrl: string): Promise<ImageBitmap> {
  let blob: Blob
  if (bucket === PUBLIC_BUCKET || DEMO || /^(data:|blob:|https?:)/.test(path)) {
    const r = await fetch(publicUrl); if (!r.ok) throw new Error(`download ${r.status}`)
    blob = await r.blob()
  } else {
    const { data, error } = await supabase!.storage.from(bucket).download(path)
    if (error || !data) throw error ?? new Error('download')
    blob = data
  }
  return createImageBitmap(blob)
}

const newName = () => crypto.randomUUID()
const extOf = (f: File) => (f.type === 'video/quicktime' ? 'mov' : f.type === 'video/webm' ? 'webm' : 'mp4')

export type Processed = {
  media_type: 'image' | 'video'
  image_path: string; thumb_path: string; poster_path: string | null; original_path: string | null
  width: number; height: number; duration_s: number | null; bytes: number
  face_boxes: FaceBox[]; faces_blurred: boolean
}

/**
 * Photo: optimised WebP + thumbnail in public-assets.
 * With `blurFaces`: the unblurred copy goes to the private bucket and the public files get every detected face pixelated.
 */
export async function processImage(file: File, blurFaces: boolean, onStage: (s: string) => void): Promise<Processed> {
  const bmp = await createImageBitmap(file)
  try {
    const id = newName()
    let boxes: FaceBox[] = []
    let original_path: string | null = null
    if (blurFaces) {
      onStage('faces')
      boxes = await detectFaces(bmp)
      const orig = await encode(bmp, FULL, 0.9)
      original_path = await put(PRIVATE_BUCKET, `gallery/${id}.webp`, orig.blob, 'image/webp')
    }
    onStage('optimizing')
    const full = await encode(bmp, FULL, 0.84, boxes)
    const thumb = await encode(bmp, THUMB, 0.8, boxes)
    onStage('uploading')
    const image_path = await put(PUBLIC_BUCKET, `site/gallery/${id}.webp`, full.blob, 'image/webp')
    const thumb_path = await put(PUBLIC_BUCKET, `site/gallery/thumbs/${id}.webp`, thumb.blob, 'image/webp')
    return {
      media_type: 'image', image_path, thumb_path, poster_path: null, original_path,
      width: full.width, height: full.height, duration_s: null, bytes: full.blob.size,
      face_boxes: boxes, faces_blurred: boxes.some((b) => b.blur),
    }
  } finally { bmp.close() }
}

/** Video: uploaded as is (phones and WhatsApp already compress it) plus a WebP cover frame. */
export async function processVideo(file: File, onStage: (s: string) => void): Promise<Processed> {
  if (file.size > MAX_VIDEO_BYTES) throw new Error('video-too-big')
  onStage('optimizing')
  const url = URL.createObjectURL(file)
  try {
    const v = document.createElement('video')
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
    await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('video-read')) })
    const duration = Number.isFinite(v.duration) ? v.duration : 0
    v.currentTime = Math.min(1, duration / 3)
    await new Promise<void>((res) => { v.onseeked = () => res(); setTimeout(res, 4000) })
    const poster = await encode(v, 1280, 0.82)
    const thumb = await encode(v, THUMB, 0.8)
    const id = newName()
    onStage('uploading')
    const poster_path = await put(PUBLIC_BUCKET, `site/gallery/posters/${id}.webp`, poster.blob, 'image/webp')
    const thumb_path = await put(PUBLIC_BUCKET, `site/gallery/thumbs/${id}.webp`, thumb.blob, 'image/webp')
    const image_path = await put(PUBLIC_BUCKET, `site/gallery/video/${id}.${extOf(file)}`, file, file.type)
    return {
      media_type: 'video', image_path, thumb_path, poster_path, original_path: null,
      width: v.videoWidth || poster.width, height: v.videoHeight || poster.height,
      duration_s: duration ? Math.round(duration * 100) / 100 : null, bytes: file.size,
      face_boxes: [], faces_blurred: false,
    }
  } finally { URL.revokeObjectURL(url) }
}
