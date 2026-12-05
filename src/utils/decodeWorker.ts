/// <reference lib="webworker" />
// Decodes frame bytes off the main thread. In WebKit (every iPhone browser) createImageBitmap on the main thread
// decodes synchronously there, which stalls touch handling and painting while the car turns.
// The decoded bitmap is transferred back without copying; pixels are untouched (full resolution, no re-encoding).
self.onmessage = async (e: MessageEvent<{ id: number; blob: Blob }>) => {
  const { id, blob } = e.data;
  try {
    const bmp = await createImageBitmap(blob);
    (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, bmp }, [bmp]);
  } catch {
    (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, bmp: null });
  }
};
