import { capture_camera } from '../../tools/capture_camera'

export type CaptureSource = { video?: HTMLVideoElement | null; stream?: MediaStream | null }

export async function runCapture(source: CaptureSource, opts?: { targetWidth?: number; mime?: 'image/jpeg' | 'image/png'; quality?: number; debug?: boolean }) {
  const video = source.video || undefined
  const stream = source.stream || undefined
  const targetWidth = typeof opts?.targetWidth === 'number' ? opts!.targetWidth : 640
  const quality = typeof opts?.quality === 'number' ? opts!.quality : 0.75
  const mime = opts?.mime || 'image/jpeg'
  const debug = !!opts?.debug

  let res = await capture_camera({ video, stream, targetWidth, mime, quality, debug })
  const maxImageChars = 180_000
  let attempts = 0
  let q = quality
  let w = targetWidth
  while (res.dataUrl.length > maxImageChars && attempts < 4) {
    if (q > 0.5) {
      q = Math.max(0.5, q - 0.1)
    } else {
      const factor = 0.85
      w = Math.max(320, Math.floor(res.width * factor))
    }
    res = await capture_camera({ video, stream, targetWidth: w, mime, quality: q, debug })
    attempts += 1
  }
  return res
}

