import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import { PoseTimer } from './drill.ts';
import { markShadowOnly } from '../../render/api.ts';
import { BONE_WORDS, COMMAND_WORDS, POSE_GROUP, attachShader, indexShader, poseShader } from './compute.ts';
import { BONES, type ArmyData } from './data.ts';
import { paintedBrows } from './flesh.ts';
import { armyMaterial, type CrowdBuffers } from './material.ts';
import { DRESS_WORDS, PartFlag, type Outfit } from './outfit.ts';

export interface Budget {
  slots: number;
  live: number;
  triangles: number;
  cards: number;
  shadowTriangles: number;
  near: number;
}
const BUDGETS: Record<TierName, Budget> = {
  low: { slots: 3900, live: 1200, triangles: 700_000, cards: 225_000, shadowTriangles: 260_000, near: 60 },
  medium: { slots: 4096, live: 2550, triangles: 1_000_000, cards: 280_000, shadowTriangles: 600_000, near: 120 },
  high: { slots: 4096, live: 4096, triangles: 1_600_000, cards: 420_000, shadowTriangles: 1_100_000, near: 220 },
};

/** Triangles for the ranks behind: at most 260 men at the third level, everybody else at the fourth, and room to spare. */
const REAR: Record<TierName, number> = { low: 700_000, medium: 1_300_000, high: 1_700_000 };

const f32 = new Float32Array(1),
  u32 = new Uint32Array(f32.buffer);
export const bits = (v: number): number => {
  f32[0] = v;
  return u32[0];
};
export const half2 = (a: number, b: number): number => (THREE.DataUtils.toHalfFloat(a) | (THREE.DataUtils.toHalfFloat(b) << 16)) >>> 0;
export const unorm2 = (a: number, b: number): number =>
  (Math.round(Math.min(1, Math.max(0, a)) * 65535) | (Math.round(Math.min(1, Math.max(0, b)) * 65535) << 16)) >>> 0;

/** One list of triangles rebuilt on the GPU every frame. */
export class DrawList {
  // The index stream depends on kit, visibility and detail level, never the pose.
  // Keep it resident across camera holds. Shrinking a prefix needs only a new draw range.
  // Each entry already carries its absolute output offset. A change at
  // the tail can leave the nearer soldiers' indices on the device.
  private changedFrom = 0;
  get dirty() { return this.changedFrom < this.count; }
  set dirty(value: boolean) { this.changedFrom = value ? 0 : Infinity; }
  get firstChange() { return this.changedFrom; }
  private retained = 0;
  uploaded() {
    this.retained = this.count;
    this.dirty = false;
  }
  readonly index: THREE.StorageBufferAttribute;
  readonly geometry = new THREE.BufferGeometry();
  readonly entries: Uint32Array<ArrayBuffer>;
  count = 0;
  written = 0;
  readonly capacity: number;
  readonly cards: boolean;
  constructor(triangles: number, entries: number, cards: boolean) {
    this.capacity = triangles * 3;
    this.cards = cards;
    this.entries = new Uint32Array(entries * 2);
    this.index = new THREE.StorageBufferAttribute(new Uint32Array(this.capacity), 1);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    this.geometry.setIndex(this.index as unknown as THREE.BufferAttribute);
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geometry.setDrawRange(0, 0);
  }
  clear(): void {
    this.count = this.written = 0;
  }
  add(slot: number, level: number, indices: number): boolean {
    if (indices === 0 || this.written + indices > this.capacity || this.count * 2 >= this.entries.length) return false;
    const entry = slot | (level << 13);
    if (this.count >= this.retained || this.entries[this.count * 2] !== entry || this.entries[this.count * 2 + 1] !== this.written)
      this.changedFrom = Math.min(this.changedFrom, this.count);
    this.entries[this.count * 2] = entry;
    this.entries[this.count * 2 + 1] = this.written;
    this.count++;
    this.written += indices;
    return true;
  }
}

/**
 * Draws every soldier. Each one owns a slot: his clothes and colours in the dress buffer and his bones in the bone buffer.
 * Compute shaders pose the slots and write four triangle lists (solid, ranks behind, hair, shadow), so the army costs four draws.
 */
export class Crowd {
  readonly budget: Budget;
  readonly data: ArmyData;
  readonly outfits: (Outfit | null)[];
  readonly buffers: CrowdBuffers;
  readonly solid: DrawList;
  readonly cards: DrawList;
  readonly shadow: DrawList;
  /** The ranks behind: small, many, and drawn from the front side only. */
  readonly rear: DrawList;
  readonly group = new THREE.Group();
  /** Index ranges of the shadow list by distance from the camera, so each shadow cascade draws only its own ring. */
  readonly bands: { far: number; end: number }[] = [];
  commandCount = 0;
  readonly commands: Uint32Array<ArrayBuffer>;
  attachCount = 0;
  readonly attachments: Float32Array<ArrayBuffer>;
  private readonly free: number[] = [];
  private readonly device: GPUDevice;
  private readonly renderer: THREE.WebGPURenderer;
  private parity = 0;
  private readonly gpu: Record<
    'commands' | 'entries' | 'cloth' | 'rest' | 'frames' | 'attach' | 'frameUniform' | 'attachUniform' | 'source',
    GPUBuffer
  >;
  private readonly batches: GPUBuffer;
  private readonly pipelines: Record<'pose' | 'attach' | 'index', GPUComputePipeline>;
  private readonly groups: { pose: GPUBindGroup; attach: GPUBindGroup; index: GPUBindGroup[] };
  private readonly nowUniform: { value: number };
  private readonly thenUniform: { value: number };

  private readonly uniform = new ArrayBuffer(48);
  private readonly floats = new Float32Array(this.uniform);
  private readonly ints = new Uint32Array(this.uniform);
  private readonly header = new Uint32Array(4);
  private readonly submission: GPUCommandBuffer[] = [];
  private readonly label: GPUComputePassDescriptor = { label: 'army' };
  private readonly timer?: PoseTimer;
  private readonly links = new Uint32Array(1024 * 16);
  constructor(renderer: THREE.WebGPURenderer, data: ArmyData, tier: TierName, profile = false) {
    this.renderer = renderer;
    this.data = data;
    const budget = (this.budget = BUDGETS[tier]);
    this.outfits = new Array(budget.slots).fill(null);
    for (let i = budget.slots - 1; i >= 0; i--) this.free.push(i);
    const partTable = new Uint32Array(data.parts.length * 12);
    data.parts.forEach((p, i) => {
      partTable.set([p.vertexBase, Math.max(0, p.morphBase), 0, 0], i * 12);
      p.lods.forEach(([o, n], l) => partTable.set([o, n], i * 12 + 4 + l * 2));
    });
    const fit = new Float32Array(data.headFit.length * 16);
    data.headFit.forEach((row, h) => {
      for (let k = 0; k < 2; k++) {
        fit.set([row[k * 6], row[k * 6 + 2], row[k * 6 + 4], 0, row[k * 6 + 1], row[k * 6 + 3], row[k * 6 + 5], 0], h * 16 + k * 8);
      }
      data.eyes?.[h]?.forEach((x, k) => {
        fit[h * 16 + k * 4 + 3] = x;
      });
    });
    paintedBrows(data);
    this.buffers = {
      vertices: new THREE.StorageBufferAttribute(data.vertices, 1),
      morphs: new THREE.StorageBufferAttribute(data.morphs, 1),
      bones: new THREE.StorageBufferAttribute(new Float32Array(budget.slots * BONE_WORDS * 2), 4),
      dress: new THREE.StorageBufferAttribute(new Uint32Array(budget.slots * DRESS_WORDS), 1),
      parts: new THREE.StorageBufferAttribute(partTable, 4),
      fit: new THREE.StorageBufferAttribute(fit, 4),
      slots: budget.slots,
    };
    this.solid = new DrawList(budget.triangles, budget.slots, false);
    this.cards = new DrawList(budget.cards, 1400, true);
    this.shadow = new DrawList(budget.shadowTriangles, budget.slots, false);
    this.rear = new DrawList(REAR[tier], budget.slots, false);
    const { solid, rear, hair, shadow, now, then } = armyMaterial(data, this.buffers, tier);
    this.nowUniform = now;
    this.thenUniform = then;
    const mesh = (list: DrawList, material: THREE.Material, name: string) => {
      const m = new THREE.Mesh(list.geometry, material);
      m.name = name;
      m.frustumCulled = false;
      m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    mesh(this.solid, solid, 'Army');
    mesh(this.cards, hair, 'Army hair');
    const caster = mesh(this.shadow, shadow, 'Army shadows');
    markShadowOnly(caster);
    mesh(this.rear, rear, 'Army ranks');
    caster.onBeforeRender = (_r, _s, camera) => {
      const c = camera as THREE.OrthographicCamera,
        reach = c.isOrthographicCamera ? (c.right - c.left) * 0.75 : Infinity;
      let end = 0;
      for (const band of this.bands) {
        end = band.end;
        if (band.far >= reach) break;
      }
      this.shadow.geometry.setDrawRange(0, end);
    };

    const backend = renderer.backend as unknown as {
      device: GPUDevice;
      get(o: object): { buffer: GPUBuffer };
      createStorageAttribute(a: object): void;
      createIndexAttribute(a: object): void;
    };
    const device = (this.device = backend.device);
    const { STORAGE, UNIFORM, COPY_DST } = GPUBufferUsage;
    const make = (size: number, usage: number, from?: ArrayBufferView<ArrayBuffer>) => {
      const b = device.createBuffer({ size: Math.ceil(size / 16) * 16, usage: usage | COPY_DST });
      if (from) device.queue.writeBuffer(b, 0, from);
      return b;
    };
    const shared = (a: THREE.StorageBufferAttribute, index = false) => {
      if (!backend.get(a).buffer) {
        if (index) backend.createIndexAttribute(a);
        else backend.createStorageAttribute(a);
      }
      return backend.get(a).buffer;
    };
    if (profile && device.features.has('timestamp-query')) this.timer = new PoseTimer(device);
    this.commands = new Uint32Array(budget.live * COMMAND_WORDS);
    this.attachments = new Float32Array(this.links.buffer);
    const rest = new Float32Array(data.skeletons.length * BONES * 4);
    data.skeletons.forEach((s, k) => {
      for (let b = 0; b < BONES; b++) rest.set([s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]], (k * BONES + b) * 4);
    });
    const entryBytes = (this.solid.entries.length + this.cards.entries.length + this.shadow.entries.length + this.rear.entries.length) * 4;
    this.gpu = {
      commands: make(this.commands.byteLength, STORAGE),
      entries: make(entryBytes, STORAGE),
      cloth: make(budget.slots * 8 * 2 * 16, STORAGE),
      rest: make(rest.byteLength, STORAGE, rest),
      frames: make(data.frames.byteLength, STORAGE, data.frames as Uint32Array<ArrayBuffer>),
      attach: make(this.attachments.byteLength, STORAGE),
      frameUniform: make(48, UNIFORM),
      attachUniform: make(16, UNIFORM),
      source: make(data.indices.byteLength, STORAGE, data.indices as Uint32Array<ArrayBuffer>),
    };
    this.batches = make(256 * 4, UNIFORM);
    const pipeline = (code: string, label: string) =>
      device.createComputePipeline({
        label,
        layout: 'auto',
        compute: { module: device.createShaderModule({ code, label }), entryPoint: 'main' },
      });
    this.pipelines = {
      pose: pipeline(poseShader, 'army pose'),
      attach: pipeline(attachShader, 'army attach'),
      index: pipeline(indexShader, 'army triangles'),
    };
    const group = (p: GPUComputePipeline, list: (GPUBuffer | GPUBufferBinding)[]) =>
      device.createBindGroup({
        layout: p.getBindGroupLayout(0),
        entries: list.map((b, binding) => ({ binding, resource: 'buffer' in b ? b : { buffer: b } })),
      });
    const bones = shared(this.buffers.bones),
      dress = shared(this.buffers.dress),
      parts = shared(this.buffers.parts),
      g = this.gpu;
    this.groups = {
      pose: group(this.pipelines.pose, [g.frameUniform, g.frames, g.commands, g.rest, bones, g.cloth, dress]),
      attach: group(this.pipelines.attach, [g.attachUniform, g.attach, bones]),
      index: [this.solid, this.cards, this.shadow, this.rear].map((list, i) =>
        group(this.pipelines.index, [
          { buffer: this.batches, offset: i * 256, size: 16 },
          g.entries,
          dress,
          parts,
          g.source,
          shared(list.index, true),
          shared(this.buffers.vertices),
        ])
      ),
    };
  }

  private write(attribute: THREE.StorageBufferAttribute, wordOffset: number, data: ArrayBufferView<ArrayBuffer>): void {
    const buffer = (this.renderer.backend as unknown as { get(o: object): { buffer: GPUBuffer } }).get(attribute).buffer;
    this.device.queue.writeBuffer(buffer, wordOffset * 4, data);
  }

  alloc(outfit: Outfit): number {
    const slot = this.free.pop();
    if (slot === undefined) return -1;
    this.solid.dirty = this.cards.dirty = this.shadow.dirty = this.rear.dirty = true;
    this.outfits[slot] = outfit;
    this.write(this.buffers.dress, slot * DRESS_WORDS, outfit.dress as Uint32Array<ArrayBuffer>);
    return slot;
  }
  release(slot: number): void {
    if (this.outfits[slot]) {
      this.outfits[slot] = null;
      this.free.push(slot);
    }
  }
  get spare(): number {
    return this.free.length;
  }

  /** Sends changed dress words of a slot: hidden parts, wounds, soot. */
  redress(slot: number, from = 0, to = DRESS_WORDS): void {
    if (from < 32 || to > 63) this.solid.dirty = this.cards.dirty = this.shadow.dirty = this.rear.dirty = true;
    const o = this.outfits[slot];
    if (o) this.write(this.buffers.dress, slot * DRESS_WORDS + from, o.dress.subarray(from, to) as Uint32Array<ArrayBuffer>);
  }
  hide(slot: number, part: number): void {
    const o = this.outfits[slot];
    if (!o || part < 0 || part >= o.parts.length) return;
    o.dress[part] = (o.dress[part] | PartFlag.hidden) >>> 0;
    this.redress(slot, part, part + 1);
  }

  /** Sets bones directly, for ragdolls and loose gear. `both` also fills last frame's copy, for things that have stopped. */
  setBones(slot: number, matrices: Float32Array<ArrayBuffer>, both: boolean, firstBone = 0): void {
    const at = slot * BONE_WORDS + firstBone * 12,
      half = this.budget.slots * BONE_WORDS;
    this.write(this.buffers.bones, at + half * this.parity, matrices);
    if (both) this.write(this.buffers.bones, at + half * (1 - this.parity), matrices);
  }

  begin(): void {
    this.parity = 1 - this.parity;
    this.commandCount = 0;
    this.attachCount = 0;
    this.solid.clear();
    this.cards.clear();
    this.shadow.clear();
    this.rear.clear();
    this.bands.length = 0;
    this.nowUniform.value = this.parity * this.budget.slots * BONES;
    this.thenUniform.value = (1 - this.parity) * this.budget.slots * BONES;
  }
  /** Words of the next pose command, or null when the tier's limit is reached. */
  command(): number {
    return this.commandCount < this.budget.live ? this.commandCount++ * COMMAND_WORDS : -1;
  }
  attach(parentSlot: number, parentBone: number, slot: number, bone: number, m: ArrayLike<number>): void {
    if (this.attachCount >= 1024) return;
    const o = this.attachCount++ * 16,
      ints = this.links;
    ints[o] = parentSlot;
    ints[o + 1] = parentBone;
    ints[o + 2] = slot;
    ints[o + 3] = bone;
    for (let i = 0; i < 12; i++) this.attachments[o + 4 + i] = m[i];
  }

  /** Runs the compute work. Call once a frame after commands and draw entries are filled in. */
  flush(dt: number, time: number, wind: ArrayLike<number>, eye: THREE.Vector3): void {
    const { queue } = this.device,
      now = this.parity * this.budget.slots * BONES,
      g = this.gpu,
      uniform = this.uniform,
      floats = this.floats,
      ints = this.ints,
      header = this.header;
    if (!this.commandCount && !this.attachCount && !this.solid.written && !this.rear.written && !this.shadow.written && !this.cards.written) {
      for (const m of this.group.children) m.visible = false;
      return;
    }
    floats[0] = dt;
    floats[1] = time;
    ints[2] = this.commandCount;
    ints[3] = now;
    floats[4] = wind[0];
    floats[5] = wind[1];
    floats[6] = wind[2];
    floats[8] = eye.x;
    floats[9] = eye.y;
    floats[10] = eye.z;
    floats[11] = this.thenUniform.value;
    queue.writeBuffer(g.frameUniform, 0, uniform);
    if (this.commandCount) queue.writeBuffer(g.commands, 0, this.commands, 0, this.commandCount * COMMAND_WORDS);
    if (this.attachCount) {
      queue.writeBuffer(g.attach, 0, this.attachments, 0, this.attachCount * 16);
      header[0] = this.attachCount;
      header[1] = now;
      queue.writeBuffer(g.attachUniform, 0, header);
    }
    this.label.timestampWrites = this.timer?.begin();
    const encoder = this.device.createCommandEncoder(this.label),
      pass = encoder.beginComputePass(this.label);
    let first = 0;
    if (this.commandCount) {
      pass.setPipeline(this.pipelines.pose);
      pass.setBindGroup(0, this.groups.pose);
      pass.dispatchWorkgroups(Math.ceil(this.commandCount / POSE_GROUP));
    }
    if (this.attachCount) {
      pass.setPipeline(this.pipelines.attach);
      pass.setBindGroup(0, this.groups.attach);
      pass.dispatchWorkgroups(Math.ceil(this.attachCount / 64));
    }
    pass.setPipeline(this.pipelines.index);
    for (let i = 0; i < 4; i++) {
      const list = i === 0 ? this.solid : i === 1 ? this.cards : i === 2 ? this.shadow : this.rear;
      if (list.count && list.dirty) {
        header[0] = first;
        const start = list.firstChange, n = list.count - start;
        header[1] = n;
        header[2] = list.cards ? 1 : 0;
        queue.writeBuffer(this.batches, i * 256, header);
        queue.writeBuffer(g.entries, first * 8, list.entries, start * 2, n * 2);
        pass.setBindGroup(0, this.groups.index[i]);
        pass.dispatchWorkgroups(Math.min(n, 32768), Math.ceil(n / 32768));
        first += n;
        list.uploaded();
      }
      list.geometry.setDrawRange(0, list.written);
      this.group.children[i].visible = list.written > 0;
    }
    pass.end();
    const collect = this.timer?.resolve(encoder);
    this.submission[0] = encoder.finish();
    queue.submit(this.submission);
    if (collect) void this.timer!.collect();
  }
}
