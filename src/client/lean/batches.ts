import type { GL, Program } from './gl.ts';
import type { LeanCrowd } from './crowd.ts';

export const BATCH = 128;

/** Submit disjoint stretches of the same index buffer together, as in three.js
 * WebGLIndexedBufferRenderer (MIT). The list already has the desired paint order. */
export class Batches {
  private readonly gl: GL;
  readonly multi: WEBGL_multi_draw | null;
  private readonly counts = new Int32Array(BATCH);
  private readonly offsets = new Int32Array(BATCH);
  private readonly drawn: (triangles: number) => void;

  constructor(gl: GL, drawn: (triangles: number) => void) {
    this.gl = gl; this.drawn = drawn; this.multi = gl.getExtension('WEBGL_multi_draw');
  }
  /** Return the first run needing a new light, corner or call. Offsets here are in bytes. */
  town(runs: number[], from: number): number {
    const { gl, multi, counts, offsets } = this;
    let end = from + 5;
    if (multi) {
      const state = runs[from + 2], x = runs[from + 3], z = runs[from + 4];
      const limit = Math.min(runs.length, from + counts.length * 5);
      while (end < limit && runs[end + 2] === state && runs[end + 3] === x && runs[end + 4] === z) end += 5;
    }
    let total = 0;
    if (multi && end > from + 5) {
      let n = 0;
      for (let i = from; i < end; i += 5) {
        offsets[n] = runs[i] * 4; counts[n++] = runs[i + 1]; total += runs[i + 1];
      }
      multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, offsets, 0, n);
    } else {
      total = runs[from + 1]; gl.drawElements(gl.TRIANGLES, total, gl.UNSIGNED_INT, runs[from] * 4);
    }
    this.drawn(total / 3);
    return end;
  }

  private readonly rows = new Int32Array(BATCH);
  private readonly copies = new Int32Array(BATCH);
  /** Each mesh starts at a different row in the pose table. gl_InstanceID starts
   * over for every draw, so the vertex shader also needs that draw's first row. */
  men(p: Program, crowd: Pick<LeanCrowd, 'groups' | 'info'>, pass: 0 | 1 | 'shadow'): void {
    const { gl, multi, counts, offsets, copies, rows } = this;
    let n = 0, triangles = 0;
    const flush = (): void => {
      gl.uniform1iv(p.loc('uFirst[0]'), rows, 0, n);
      multi!.multiDrawElementsInstancedWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, offsets, 0, copies, 0, n);
      this.drawn(triangles);
      n = triangles = 0;
    };
    for (const g of crowd.groups) {
      // The moving shadow map ends at 26 metres. Level two starts beyond 60.
      if (pass === 'shadow' ? g.level > 1 : Math.min(g.level, 1) !== pass) continue;
      const [first, count] = crowd.info.kinds[g.kind].levels[pass === 'shadow' ? 1 : g.level];
      if (!count) continue;
      if (!multi) {
        p.int('uFirst', g.first);
        gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, g.count);
        this.drawn(count / 3 * g.count);
        continue;
      }
      rows[n] = g.first; offsets[n] = first * 4; counts[n] = count; copies[n] = g.count;
      triangles += count / 3 * g.count;
      if (++n === BATCH) flush();
    }
    if (n) flush();
  }
}
