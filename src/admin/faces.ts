// Face detection and pixelation for photos where minors appear without permission to show their faces.
// Detection runs in the admin's browser (MediaPipe, Google, free, nothing is sent to a server).
// It finds faces, not ages: every face found is pixelated by default, and the admin then
// un-marks adults and adds any face the detector missed (small, turned or covered faces).
import type { FaceBox } from '../content/types'

const MP_VERSION = '1.3.0' // keep equal to @mediapipe/tasks-vision in package.json
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_full_range/float16/latest/blaze_face_full_range.tflite'

type Detector = { detect: (img: HTMLCanvasElement) => { detections: { boundingBox?: { originX: number; originY: number; width: number; height: number }; categories?: { score: number }[] }[] } }
let detector: Promise<Detector> | null = null

function getDetector(): Promise<Detector> {
  detector ??= (async () => {
    const { FilesetResolver, FaceDetector } = await import('@mediapipe/tasks-vision')
    const files = await FilesetResolver.forVisionTasks(WASM_BASE)
    return FaceDetector.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' },
      runningMode: 'IMAGE',
      minDetectionConfidence: 0.45,
      minSuppressionThreshold: 0.3,
    }) as unknown as Detector
  })().catch((e) => { detector = null; throw e })
  return detector
}

type Px = { x: number; y: number; w: number; h: number; s: number }
const iou = (a: Px, b: Px) => {
  const x1 = Math.max(a.x, b.x); const y1 = Math.max(a.y, b.y)
  const x2 = Math.min(a.x + a.w, b.x + b.w); const y2 = Math.min(a.y + a.h, b.y + b.h)
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1)
  const small = Math.min(a.w * a.h, b.w * b.h)
  return small ? inter / small : 0 // overlap relative to the smaller box: merges a face found twice at two scales
}

/**
 * Finds faces in the image. Runs the detector on the whole photo and on overlapping tiles,
 * so small faces in group photos are found too. Returns boxes in fractions of the image, all marked to blur.
 */
export async function detectFaces(src: ImageBitmap | HTMLImageElement): Promise<FaceBox[]> {
  const det = await getDetector()
  const W = src.width; const H = src.height
  const k = Math.min(1, 2000 / Math.max(W, H))
  const w = Math.round(W * k); const h = Math.round(H * k)
  const found: Px[] = []
  const run = (sx: number, sy: number, sw: number, sh: number) => {
    const c = document.createElement('canvas'); c.width = sw; c.height = sh
    c.getContext('2d')!.drawImage(src, sx / k, sy / k, sw / k, sh / k, 0, 0, sw, sh)
    for (const d of det.detect(c).detections) {
      const b = d.boundingBox; if (!b) continue
      found.push({ x: sx + b.originX, y: sy + b.originY, w: b.width, h: b.height, s: d.categories?.[0]?.score ?? 0.5 })
    }
  }
  run(0, 0, w, h)
  for (const tile of [Math.round(Math.max(w, h) / 2), 420, 260]) {
    if (tile < 160 || tile >= Math.max(w, h)) continue
    const step = Math.round(tile * 0.66)
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const tw = Math.min(tile, w - x); const th = Math.min(tile, h - y)
        if (tw < tile * 0.5 || th < tile * 0.5) continue
        run(x, y, tw, th)
      }
    }
  }
  // merge duplicates, best score first
  found.sort((a, b) => b.s - a.s)
  const keep: Px[] = []
  for (const f of found) if (!keep.some((g) => iou(f, g) > 0.4)) keep.push(f)
  return keep.map((f) => ({ x: clamp(f.x / w), y: clamp(f.y / h), w: clamp(f.w / w), h: clamp(f.h / h), blur: true }))
}

const clamp = (v: number) => Math.min(1, Math.max(0, Math.round(v * 10000) / 10000))

/**
 * Pixelates the marked boxes on a canvas that already holds the image.
 * Each box grows a little (hair, ears, chin) and becomes ~9 blocks across: unrecognisable and not reversible.
 */
export function pixelate(ctx: CanvasRenderingContext2D, boxes: FaceBox[]) {
  const W = ctx.canvas.width; const H = ctx.canvas.height
  const tmp = document.createElement('canvas'); const tctx = tmp.getContext('2d')!
  for (const b of boxes) {
    if (!b.blur) continue
    const padX = b.w * W * 0.22; const padY = b.h * H * 0.28
    const x = Math.max(0, Math.floor(b.x * W - padX)); const y = Math.max(0, Math.floor(b.y * H - padY))
    const w = Math.min(W - x, Math.ceil(b.w * W + padX * 2)); const h = Math.min(H - y, Math.ceil(b.h * H + padY * 2))
    if (w < 2 || h < 2) continue
    const block = Math.max(6, Math.round(Math.max(w, h) / 9))
    tmp.width = Math.max(1, Math.ceil(w / block)); tmp.height = Math.max(1, Math.ceil(h / block))
    tctx.imageSmoothingEnabled = true
    tctx.drawImage(ctx.canvas, x, y, w, h, 0, 0, tmp.width, tmp.height)
    ctx.save(); ctx.imageSmoothingEnabled = false
    ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h)
    ctx.restore()
  }
}
