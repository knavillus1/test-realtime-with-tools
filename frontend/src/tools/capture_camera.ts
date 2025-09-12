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

function hasImageCaptureSupport(): boolean {
  // Runtime feature detection for ImageCapture API and at least one capture method
  const IC: any = (window as any).ImageCapture
  if (typeof IC !== 'function') return false
  const proto = IC && IC.prototype
  return typeof proto?.grabFrame === 'function' || typeof proto?.takePhoto === 'function'
}

async function bmpFromBlob(blob: Blob): Promise<ImageBitmap | HTMLCanvasElement> {
  // Prefer createImageBitmap when available
  try {
    // @ts-ignore createImageBitmap is widely supported in modern browsers
    if (typeof (window as any).createImageBitmap === 'function') {
      // @ts-ignore
      return await (window as any).createImageBitmap(blob)
    }
  } catch {}
  // Fallback: load into an <img> then draw to a canvas
  return await new Promise<HTMLCanvasElement>((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      const w = (img as any).naturalWidth || img.width
      const h = (img as any).naturalHeight || img.height
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      URL.revokeObjectURL(url)
      resolve(c)
    }
    img.onerror = (e) => {
      URL.revokeObjectURL(url)
      reject(e)
    }
    img.src = url
  })
}

async function frameFromImageCapture(stream: MediaStream): Promise<ImageBitmap | HTMLCanvasElement> {
  const tracks = stream.getVideoTracks()
  if (!tracks.length) throw new Error('No video track in stream')
  // @ts-ignore browser API
  const ic: any = new (window as any).ImageCapture(tracks[0])
  if (typeof ic.grabFrame === 'function') {
    const bmp: ImageBitmap = await ic.grabFrame()
    return bmp
  }
  if (typeof ic.takePhoto === 'function') {
    const blob: Blob = await ic.takePhoto()
    return await bmpFromBlob(blob)
  }
  throw new Error('ImageCapture does not support grabFrame/takePhoto')
}

async function frameFromVideo(video: HTMLVideoElement): Promise<HTMLCanvasElement> {
  if (!video.videoWidth || !video.videoHeight) {
    // Try to force metadata to load and wait briefly for the first decoded frame
    try { await video.play() } catch {}
    if (!video.videoWidth || !video.videoHeight) throw new Error('Video has no dimensions yet')
    await sleep(120)
  }
  const c = document.createElement('canvas')
  c.width = video.videoWidth
  c.height = video.videoHeight
  const ctx = c.getContext('2d')!
  ctx.drawImage(video, 0, 0)
  return c
}

function getSourceSize(src: ImageBitmap | HTMLCanvasElement): { width: number; height: number } {
  // Both ImageBitmap and HTMLCanvasElement expose width/height
  // Types narrowed here for clarity
  // @ts-ignore runtime check sufficient
  const w: number = (src as any).width
  // @ts-ignore
  const h: number = (src as any).height
  return { width: w, height: h }
}

function downscaleToWidth(src: ImageBitmap | HTMLCanvasElement, targetWidth: number): HTMLCanvasElement {
  const { width, height } = getSourceSize(src)
  const ratio = targetWidth / width
  const w = Math.max(1, Math.round(targetWidth))
  const h = Math.max(1, Math.round(height * ratio))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.drawImage(src, 0, 0, w, h)
  return c
}

function isCanvasMostlyDark(c: HTMLCanvasElement, sampleStep = 20, threshold = 8, darkRatio = 0.95): boolean {
  const w = c.width, h = c.height
  if (w === 0 || h === 0) return true
  const ctx = c.getContext('2d')!
  const data = ctx.getImageData(0, 0, w, h).data
  let samples = 0, dark = 0
  for (let y = 0; y < h; y += sampleStep) {
    for (let x = 0; x < w; x += sampleStep) {
      const i = (y * w + x) * 4
      const r = data[i], g = data[i + 1], b = data[i + 2]
      // Luma approximation
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
      if (l < threshold) dark++
      samples++
    }
  }
  return samples > 0 && dark / samples >= darkRatio
}

function sleep(ms: number) { return new Promise<void>(r => setTimeout(r, ms)) }

export async function capture_camera(opts: CaptureOptions = {}): Promise<CaptureResult> {
  const targetWidth = Math.max(1, Math.round(opts.targetWidth || 640))
  const mime = opts.mime || 'image/png'
  const quality = typeof opts.quality === 'number' ? Math.max(0, Math.min(1, opts.quality)) : undefined
  const startedAt = Date.now()
  // Prefer stream + ImageCapture when available
  if (opts.stream) {
    if (hasImageCaptureSupport()) {
      // Attempt up to 2 grabs; discard first if it appears all-black (camera warm-up)
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const bmp = await frameFromImageCapture(opts.stream)
          const c = downscaleToWidth(bmp, targetWidth)
          const looksDark = attempt === 0 && isCanvasMostlyDark(c)
          if (looksDark) { await sleep(150); continue }
          const dataUrl = mime === 'image/jpeg' ? c.toDataURL('image/jpeg', quality) : c.toDataURL('image/png')
          const res = { dataUrl, width: c.width, height: c.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
          if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox, attempt })
          return res
        } catch (e) {
          if (opts.debug) console.warn('[realtime] [warn]', 'capture:imagecapture:attempt_failed', { attempt, e })
          // fall through to try again or fallback
        }
      }
      if (opts.debug) console.warn('[realtime] [warn]', 'capture:imagecapture:fallback')
    }
    // Fallback: bind to a temporary video, draw to canvas
    const tmpVideo = document.createElement('video')
    tmpVideo.srcObject = opts.stream
    tmpVideo.playsInline = true
    tmpVideo.muted = true
    // Ensure dimensions and a decoded frame; retry once if dark
    try { await tmpVideo.play() } catch {}
    for (let attempt = 0; attempt < 2; attempt++) {
      const frame = await frameFromVideo(tmpVideo)
      const ds = downscaleToWidth(frame, targetWidth)
      if (attempt === 0 && isCanvasMostlyDark(ds)) { await sleep(150); continue }
      const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
      const res = { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
      if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox, attempt })
      return res
    }
    // If still dark, return the last attempt anyway to avoid hanging
    const frame = await frameFromVideo(tmpVideo)
    const ds = downscaleToWidth(frame, targetWidth)
    const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
    return { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
  }

  // If a video element was provided, capture from it directly
  if (opts.video) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const frame = await frameFromVideo(opts.video)
      const ds = downscaleToWidth(frame, targetWidth)
      if (attempt === 0 && isCanvasMostlyDark(ds)) { await sleep(150); continue }
      const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
      const res = { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
      if (opts.debug) console.info('[realtime] [info]', 'capture:result', { ms: Date.now() - startedAt, width: res.width, height: res.height, bytesApprox: res.bytesApprox, attempt })
      return res
    }
    const frame = await frameFromVideo(opts.video)
    const ds = downscaleToWidth(frame, targetWidth)
    const dataUrl = mime === 'image/jpeg' ? ds.toDataURL('image/jpeg', quality) : ds.toDataURL('image/png')
    return { dataUrl, width: ds.width, height: ds.height, bytesApprox: Math.ceil((dataUrl.length * 3) / 4) }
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
