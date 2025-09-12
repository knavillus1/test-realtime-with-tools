export type CaptureResult = {
  dataUrl: string
  width: number
  height: number
  bytesApprox: number
}

export type CaptureOptions = {
  // Target downscale width; aspect ratio preserved
  targetWidth?: number // default ≈640
  // Provide either a MediaStream (preferred) or a video element already bound to a stream
  stream?: MediaStream
  video?: HTMLVideoElement | null
  debug?: boolean
  // Output encoding controls
  mime?: 'image/png' | 'image/jpeg'
  quality?: number // 0..1 when mime is image/jpeg
}

function hasImageCapture(): boolean {
  // @ts-ignore runtime feature detect
  return typeof (window as any).ImageCapture === 'function'
}

async function frameFromImageCapture(stream: MediaStream): Promise<ImageBitmap> {
  const tracks = stream.getVideoTracks()
  if (!tracks.length) throw new Error('No video track in stream')
  // @ts-ignore browser API
  const ic = new (window as any).ImageCapture(tracks[0])
  const bmp: ImageBitmap = await ic.grabFrame()
  return bmp
}

async function frameFromVideo(video: HTMLVideoElement): Promise<HTMLCanvasElement> {
  if (!video.videoWidth || !video.videoHeight) {
    // Try to force metadata to load
    try { await video.play() } catch {}
    if (!video.videoWidth || !video.videoHeight) throw new Error('Video has no dimensions yet')
  }
  const c = document.createElement('canvas')
  c.width = video.videoWidth
  c.height = video.videoHeight
  const ctx = c.getContext('2d')!
  ctx.drawImage(video, 0, 0)
  return c
}

function downscaleToWidth(src: ImageBitmap | HTMLCanvasElement, targetWidth: number): HTMLCanvasElement {
  const ratio = targetWidth / src.width
  const w = Math.max(1, Math.round(targetWidth))
  const h = Math.max(1, Math.round(src.height * ratio))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.drawImage(src, 0, 0, w, h)
  return c
}

export async function capture_camera(opts: CaptureOptions = {}): Promise<CaptureResult> {
  const targetWidth = Math.max(1, Math.round(opts.targetWidth || 640))
  const mime = opts.mime || 'image/png'
  const quality = typeof opts.quality === 'number' ? Math.max(0, Math.min(1, opts.quality)) : undefined
  const startedAt = Date.now()
  // Prefer stream + ImageCapture when available
  if (opts.stream) {
    if (hasImageCapture()) {
      const bmp = await frameFromImageCapture(opts.stream)
      const c = downscaleToWidth(bmp, targetWidth)
      const dataUrl = mime === 'image/jpeg' ? c.toDataURL('image/jpeg', quality) : c.toDataURL('image/png')
      const res = { dataUrl, width: c.width, height: c.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
      if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox })
      return res
    }
    // Fallback: bind to a temporary video, draw to canvas
    const tmpVideo = document.createElement('video')
    tmpVideo.srcObject = opts.stream
    tmpVideo.playsInline = true
    tmpVideo.muted = true
    try { await tmpVideo.play() } catch {}
    const frame = await frameFromVideo(tmpVideo)
    const ds = downscaleToWidth(frame, targetWidth)
    const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
    const res = { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
    if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox })
    return res
  }

  // If a video element was provided, capture from it directly
  if (opts.video) {
    const frame = await frameFromVideo(opts.video)
    const ds = downscaleToWidth(frame, targetWidth)
    const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
    const res = { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
    if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox })
    return res
  }

  throw new Error('capture_camera: requires a MediaStream or video element')
}

// Convenience helper: build a callable that updates UI on success
export function createUICapture(fnUpdateLatest: (dataUrl: string) => void, opts?: Omit<CaptureOptions, 'video' | 'stream'>) {
  return async (source: { stream?: MediaStream; video?: HTMLVideoElement }) => {
    const res = await capture_camera({ ...opts, ...source })
    fnUpdateLatest(res.dataUrl)
    return res
  }
}

export type ThrottleOptions = {
  minIntervalMs?: number // default 3000ms
}

// Simple throttle wrapper for capture to enforce a minimum interval between calls
export function createThrottledCapture(
  captureFn: (source: { stream?: MediaStream; video?: HTMLVideoElement }) => Promise<CaptureResult>,
  opts: ThrottleOptions = {}
) {
  const minInterval = Math.max(0, Math.round(opts.minIntervalMs ?? 3000))
  let lastAt = 0
  return async (source: { stream?: MediaStream; video?: HTMLVideoElement }) => {
    const now = Date.now()
    const delta = now - lastAt
    if (delta < minInterval) {
      const remain = minInterval - delta
      // Reject to signal throttling; callers may catch and ignore
      return Promise.reject(new Error(`capture throttled: wait ${remain}ms`))
    }
    const res = await captureFn(source)
    lastAt = Date.now()
    return res
  }
}
