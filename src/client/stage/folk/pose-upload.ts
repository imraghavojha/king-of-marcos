import type * as THREE from 'three/webgpu';

/** Troupe writes consecutive rows from zero, including both poses. Once
 * Three has allocated the table the unused tail already has its last data. */
export function uploadPoses(renderer: THREE.WebGPURenderer, table: THREE.DataTexture, data: Float32Array, rows: number): void {
  if (!rows) return;
  const { width, height } = table.image;
  const backend = renderer?.backend as unknown as {
    isWebGPUBackend?: boolean;
    get(table: THREE.DataTexture): { texture?: GPUTexture };
    device: GPUDevice;
  } | undefined;
  const texture = rows < height && backend?.isWebGPUBackend ? backend.get(table).texture : undefined;
  if (texture?.width === width && texture.height === height && texture.format === 'rgba32float') {
    const stride = width * 4;
    backend!.device.queue.writeTexture({ texture }, data.subarray(0, stride * rows) as Float32Array<ArrayBuffer>,
      { bytesPerRow: stride * 4 }, [width, rows]);
  } else table.needsUpdate = true;
}
