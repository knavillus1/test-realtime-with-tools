/**
 * Capture a single camera frame as a PNG data URL, with width and height.
 * - Requests getUserMedia({ video: true }) only when called
 * - Stops the track after capture
 */
export async function captureCameraFrame(): Promise<{ image: string; width: number; height: number }> {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  try {
    const [track] = stream.getVideoTracks();
    // Prefer ImageCapture if available
    const ImageCaptureCtor: any = (window as any).ImageCapture;
    let bitmap: ImageBitmap | null = null;
    if (ImageCaptureCtor) {
      try {
        const ic = new ImageCaptureCtor(track);
        bitmap = await ic.grabFrame();
      } catch {
        bitmap = null;
      }
    }

    let width = 0;
    let height = 0;
    let dataUrl = "";
    if (bitmap) {
      width = bitmap.width;
      height = bitmap.height;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D not available");
      ctx.drawImage(bitmap, 0, 0);
      dataUrl = canvas.toDataURL("image/png");
    } else {
      // Fallback: draw from video element
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play().catch(() => {});
      width = video.videoWidth || 640;
      height = video.videoHeight || 480;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D not available");
      ctx.drawImage(video, 0, 0, width, height);
      dataUrl = canvas.toDataURL("image/png");
    }

    return { image: dataUrl, width, height };
  } finally {
    // Stop tracks to release camera
    stream.getTracks().forEach((t) => t.stop());
  }
}

