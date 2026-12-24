import { blocks } from './blocks.ts';

/** Turns a small picture file into blocks for the chip, away from the page: one tile of ground takes about a tenth of a second on a small processor. */
const work = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; data: ArrayBuffer }>) => void) | null; postMessage(m: unknown, transfer?: Transferable[]): void };
let canvas: OffscreenCanvas | null = null;
work.onmessage = async ({ data: { id, data } }) => {
  try {
    const image = await createImageBitmap(new Blob([data], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), size = image.width; if (canvas?.width !== size) canvas = new OffscreenCanvas(size, size);
    const at = canvas.getContext('2d', { willReadFrequently: true, alpha: false })!; at.drawImage(image, 0, 0); image.close(); const out = blocks(at.getImageData(0, 0, size, size).data, size); work.postMessage({ id, out }, [out.buffer]);
  } catch (error) { work.postMessage({ id, error: String(error) }); }
};
