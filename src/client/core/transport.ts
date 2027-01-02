import type { Campaign } from '../../../content/missions/campaign.ts';
import { encodeInput, MAX_INPUT_FRAMES, PROTOCOL, ROW, RowTable, SnapshotDecoder, type StatePacket, type TimedInput } from '../../shared/codec.ts';
import type { CharacterId, InputFrame, PlayerId, PlayerState, SessionConfig, SimEvent, Snapshot, Transport, VehicleState } from '../../shared/types.ts';
import { Playout, type Carries, type Floor } from './net-playout.ts';
import { CLOSE_REFUSED, normalizeCode, type Hello, type Lobby, type LobbyAction, type Refusal, type RosterEntry, type ServerText, type Welcome } from './net-protocol.ts';

/** Solo play: the simulation runs in a worker on this machine. */
export function localTransport(config: SessionConfig): Transport {
  const worker = new Worker(new URL('./sim-worker.ts', import.meta.url), { type: 'module' });
  const playerId = config.players[0].id;
  let snapshotListener = (_: Snapshot) => {};
  let eventListener = (_: SimEvent[]) => {};
  worker.onmessage = ({ data }: MessageEvent<{ snapshot: Snapshot; events: SimEvent[] } | 'listening'>) => {
    if (data === 'listening') { worker.postMessage({ type: 'start', config }); return; }
    snapshotListener(data.snapshot);
    if (data.events.length) eventListener(data.events);
  };
  worker.onerror = (e) => console.error('Simulation worker failed:', e.message);
  return {
    playerId, latencyMs: 0,
    send(frame) { worker.postMessage({ type: 'input', player: playerId, frame }); },
    onSnapshot(listener) { snapshotListener = listener; },
    onEvents(listener) { eventListener = listener; },
    close() { worker.terminate(); },
  };
}

// ---- Co-op ----

export type NetStatus = 'connected' | 'reconnecting' | 'closed';
export class NetError extends Error {
  readonly reason: Refusal | 'unreachable';
  constructor(reason: Refusal | 'unreachable') { super(`Could not join: ${reason}`); this.name = 'NetError'; this.reason = reason; }
}

export interface ConnectOptions {
  lobby?: boolean;
  syncStart?: boolean;
  continueGame?: boolean;
  /** This computer keeps the campaign of all of them, and could not. */
  onUnsaved?(): void;
  onLobby?(state: Lobby, send: (action: LobbyAction) => void): void;
  /** `wss://host/ws`. Defaults to the server this page came from. */
  url?: string;
  /** Leave out to open a new room. */
  code?: string;
  name?: string;
  character?: CharacterId;
  mission?: string;
  difficulty?: 'easy' | 'regular' | 'hard';
  habits?: number[];
  /** What earlier missions decided. Only whoever opens a room is asked. */
  campaign?: Campaign;
  /** Of the installed game. The server refuses another build than its own, because the two would not agree on where a wall is. */
  build?: string;
  /** From lastRoom(), to come back as the same player after a reload. */
  token?: string;
}

export interface NetTransport extends Transport {
  readonly code: string;
  readonly mission: string;
  /** What earlier missions decided, as the room remembers it. */
  readonly campaign: Campaign | undefined;
  readonly seed: number;
  readonly status: NetStatus;
  readonly roster: RosterEntry[];
  /** Newest state of this player from the server, before the display delay. Correct prediction against this. */
  readonly self: PlayerState | null;
  /** The vehicle this player sits in, equally fresh. */
  readonly vehicle: VehicleState | null;
  /** The newest packet as it came. `self` belongs to it, and so must the ground he is predicted on. */
  readonly newest: StatePacket | null;
  /** Every soldier as he was told last. A packet names only those whose way has changed, so whoever stands or marches on is in no new one. */
  readonly men: RowTable;
  readonly stats: { bytesDown: number; packets: number; bytesUp: number; delayTicks: number; viewTick: number };
  /** What carries the others along, see Mirror.carries. */
  carries: Carries | null;
  /** The ground they fall to, see Mirror.floor. */
  floor: Floor | null;
  /** Where the picture stands between the last two snapshots, 0 to 1. */
  blend(now?: number): number;
  onStatus(listener: (status: NetStatus, reason?: Refusal | 'unreachable') => void): void;
  onRoster(listener: (roster: RosterEntry[]) => void): void;
  /**
   * The mission began, or this player arrived in the middle of it. Panels in `broken` are already gone: remove them without
   * effects. Anything built from the last mission should be reset.
   */
  onStart(listener: (start: { mission: string; seed: number; broken: Record<number, number[]> }) => void): void;
  /** This player may choose the next mission: the first of those who are there now. The server sees it the same way. */
  readonly leads: boolean;
  /** The game is his: it ends when he leaves. */
  readonly closes: boolean;
  /** The game is the host's, and his line is gone. */
  readonly hostAway: boolean;
  readonly completed: boolean;
  /** What the mission that is over has decided. */
  readonly decided: Campaign | undefined;
  startMission(id: string): void;
  /** Whoever leads has chosen, and the room builds this mission. onStart follows when it is there. */
  onBuilding(listener: (mission: string) => void): void;
  /** He has skipped the last scene. Once all have, the room does not wait for the rest of the mission. */
  skipped(): void;
  /** Returns true if the room is holding the start for its crew. */
  loaded(mission: string): boolean;
  /** Optional. Call at the top of each frame for the smoothest pacing. A timer does it otherwise. */
  pump(now?: number): void;
}

const ROOM_KEY = 'kom-room';
// The persisted ticket is refreshed every five seconds. Leave that margin for a full two-minute return.
const GIVE_UP_MS = 125_000, SILENCE_MS = 5_000, SEND_EVERY_MS = 1000 / 30;

/** The room this browser was last in, if the server may still be holding the player's place. */
export function lastRoom(): { url: string; code: string; token: string } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(ROOM_KEY) ?? 'null');
    return saved && Date.now() - saved.at < GIVE_UP_MS ? saved : null;
  } catch { return null; }
}
/**
 * His ticket for a place in this very room, however old it is. Only the room knows whether it still keeps the place: a page that takes two minutes to open on a
 * slow machine used to throw its ticket away, came as a stranger, and its own empty place made the room full. Without a place he comes in like anybody else.
 */
export function ticketFor(code: string | undefined, url: string): string | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(ROOM_KEY) ?? 'null');
    return saved && saved.code === code && saved.url === url && typeof saved.token === 'string' && saved.token ? saved.token : undefined;
  } catch { return undefined; }
}
const remember = (room: object | null) => { try { if (room) localStorage.setItem(ROOM_KEY, JSON.stringify({ ...room, at: Date.now() })); else localStorage.removeItem(ROOM_KEY); } catch { /* Private window, or not a browser. */ } };

/** Accepts a room code, a link such as https://host/?join=ABCDE, or "host ABCDE". */
export function parseInvite(text: string): { url?: string; code: string } | null {
  const trimmed = text.trim(), code = normalizeCode(trimmed);
  if (/^[A-Za-z0-9]{5}$/.test(trimmed)) return { code };
  try {
    const [address, extra] = trimmed.split(/\s+/);
    const local = /^(localhost|[\d.]+|\[[\da-f:]+\]|[\w-]+\.local)(:\d+)?(\/|$)/i.test(address);
    const link = new URL(/^[a-z]+:\/\//i.test(address) ? address : `${local ? 'http' : 'https'}://${address}`);
    const found = normalizeCode(link.searchParams.get('join') ?? extra ?? '');
    if (found.length !== 5 || !/^(https?|wss?):$/.test(link.protocol)) return null;
    return { url: `${/^(https|wss):$/.test(link.protocol) ? 'wss' : 'ws'}://${link.host}/ws`, code: found };
  } catch { return null; }
}

/** Joins or opens a room. Rejects with NetError when the server says no. Afterwards it reconnects by itself. */
export async function connect(options: ConnectOptions = {}): Promise<NetTransport> {
  const net = new NetClient(options);
  await net.ready;
  return net;
}

class NetClient implements NetTransport {
  playerId: PlayerId = 0;
  latencyMs = 0;
  code = '';
  mission = '';
  campaign: Campaign | undefined;
  seed = 0;
  status: NetStatus = 'reconnecting';
  roster: RosterEntry[] = [];
  self: PlayerState | null = null;
  vehicle: VehicleState | null = null;
  newest: StatePacket | null = null;
  men = new RowTable();
  readonly ready: Promise<void>;
  private url: string;
  private options: ConnectOptions;
  private token = '';
  private socket: WebSocket | null = null;
  private decoder: SnapshotDecoder | null = null;
  private playout = new Playout(0);
  get carries() { return this.playout.carries; }
  set carries(to: Carries | null) { this.playout.carries = to; }
  get floor() { return this.playout.floor; }
  set floor(to: Floor | null) { this.playout.floor = to; }
  /** Inputs that have not gone out yet. */
  private frames: TimedInput[] = [];
  private echo: { stamp: number; at: number } | null = null;
  private heardAt = 0;
  private sentAt = 0;
  private notedAt = 0;
  private inLobby = false;
  private lostAt = 0;
  private tries = 0;
  private counts = { bytesDown: 0, packets: 0, bytesUp: 0 };
  private timer: ReturnType<typeof setInterval>;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private settle: { resolve(): void; reject(e: Error): void } | null = null;
  private snapshotListener: ((s: Snapshot) => void) | null = null;
  private eventListener: ((e: SimEvent[]) => void) | null = null;
  private statusListener: ((s: NetStatus, r?: Refusal | 'unreachable') => void) | null = null;
  private rosterListener: ((r: RosterEntry[]) => void) | null = null;
  private startListener: ((s: { mission: string; seed: number; broken: Record<number, number[]> }) => void) | null = null;
  private started: { mission: string; seed: number; broken: Record<number, number[]> } | null = null;

  constructor(options: ConnectOptions) {
    this.options = options;
    this.url = options.url ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    this.code = options.code ? normalizeCode(options.code) : '';
    this.token = options.token ?? '';
    this.ready = new Promise((resolve, reject) => { this.settle = { resolve, reject }; });
    this.timer = setInterval(() => this.pump(), 4);
    this.open();
  }

  get stats() { return { ...this.counts, delayTicks: this.playout.delay, viewTick: this.playout.viewTick(performance.now()) }; }

  blend(now = performance.now()) { return this.playout.blend(now); }
  send(input: InputFrame) {
    if (this.status === 'closed') return;
    const now = performance.now();
    this.frames.push({ ...input, view: this.playout.viewTick(now) });
    // More than two seconds that never went out are of no use to anybody.
    if (this.frames.length > 60) this.frames.shift();
    if (now - this.sentAt > SEND_EVERY_MS * 0.7) this.flush(now);
  }
  onSnapshot(listener: (s: Snapshot) => void) { this.snapshotListener = listener; }
  onEvents(listener: (e: SimEvent[]) => void) { this.eventListener = listener; }
  private closedReason?: Refusal | 'unreachable';
  onStatus(listener: (s: NetStatus, r?: Refusal | 'unreachable') => void) {
    this.statusListener = listener;
    if (this.closedReason) listener('closed', this.closedReason);
  }
  onRoster(listener: (r: RosterEntry[]) => void) { this.rosterListener = listener; listener(this.roster); }
  onStart(listener: (s: { mission: string; seed: number; broken: Record<number, number[]> }) => void) { this.startListener = listener; if (this.started) listener(this.started); }
  completed = false;
  decided: Campaign | undefined;
  private hostId?: PlayerId;
  get leads() { return this.playerId === (this.hostId ?? this.roster.find((r) => r.connected)?.id); }
  get closes() { return this.hostId === this.playerId; }
  get hostAway() { return this.hostId !== undefined && !this.roster.find((r) => r.id === this.hostId)?.connected; }
  startMission(id: string) { this.text({ t: 'mission', id }); }
  private buildingListener?: (mission: string) => void;
  onBuilding(listener: (mission: string) => void) { this.buildingListener = listener; }
  watches(on: boolean) { if (this.decoder) this.text({ t: 'film', on, epoch: this.decoder.epoch }); }
  private told = -1;
  skipped() {
    // Said once for each welcome: after a cut line the room has forgotten it.
    if (!this.decoder || this.told === this.decoder.epoch) return;
    this.told = this.decoder.epoch;
    this.text({ t: 'skipped' });
  }
  private loading = false;
  private loadedMission?: string;
  loaded(mission: string) {
    if (mission !== this.mission) return false;
    this.loadedMission = mission;
    if (this.loading && this.decoder) this.text({ t: 'loaded', epoch: this.decoder.epoch });
    return this.loading;
  }

  close() {
    this.text({ t: 'leave' });
    remember(null);
    this.end();
  }

  pump(now = performance.now()) {
    if (this.status === 'closed') return;
    if (this.status === 'connected' && now - this.heardAt > SILENCE_MS) { this.lost(); return; }
    if (!this.decoder) {
      if (this.token && this.socket?.readyState === WebSocket.OPEN && now - this.notedAt > 5000) this.note(now);
      return;
    }
    // The two minutes in which a place is kept begin when the page is closed, not when he came in.
    if (now - this.notedAt > 5000) this.note(now);
    for (const { snapshot, events } of this.playout.advance(now)) {
      this.keep(events);
      this.snapshotListener?.(snapshot);
      if (events.length) this.eventListener?.(events);
    }
    if (now - this.sentAt > SEND_EVERY_MS * 1.3) this.flush(now);
  }

  /**
   * Whoever comes in loads for half a minute, or for five the first time, and hears nothing meanwhile. Walls that break in that time
   * would stand for him for good. So what `onStart` tells him always includes everything up to now.
   */
  private keep(events: SimEvent[]) {
    if (!this.started) return;
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'complete') this.completed = true;
      if (e.type === 'walls') { this.started.broken[e.building] = [...(this.started.broken[e.building] ?? []).filter((p) => !e.back.includes(p)), ...e.gone]; continue; }
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
      const list = (this.started.broken[e.building] ??= []);
      if (e.type === 'panelBreak') list.push(e.panel); else list.push(...e.panels);
    }
  }

  private open() {
    const hello: Hello = {
      t: 'hello', syncStart: this.options.syncStart, lobby: this.options.lobby, continueGame: this.options.continueGame, protocol: PROTOCOL, build: this.options.build, action: this.token ? 'resume' : this.code ? 'join' : 'create', code: this.code || undefined,
      token: this.token || undefined, name: this.options.name, character: this.options.character, mission: this.options.mission, difficulty: this.options.difficulty, habits: this.options.habits, campaign: this.token || this.code ? undefined : this.options.campaign,
    };
    let socket: WebSocket;
    try { socket = new WebSocket(this.url); } catch { this.finish('unreachable'); return; }
    socket.binaryType = 'arraybuffer';
    this.socket = socket;
    const slow = setTimeout(() => { if (this.socket === socket && socket.readyState !== WebSocket.OPEN) this.lost(); }, 6000);
    socket.onopen = () => { if (this.socket === socket) socket.send(JSON.stringify(hello)); };
    socket.onclose = ({ code, reason }) => {
      clearTimeout(slow);
      if (this.socket !== socket) return;
      if (code === CLOSE_REFUSED) this.finish((reason || 'server-error') as Refusal); else this.lost();
    };
    socket.onmessage = ({ data }) => {
      if (this.socket !== socket) return;
      this.heardAt = performance.now();
      if (typeof data === 'string') this.control(JSON.parse(data)); else this.state(new Uint8Array(data), this.heardAt);
    };
  }

  private control(m: ServerText) {
    if (m.t === 'refused' && m.reason === 'not-found' && this.settle && this.token && this.options.code) {
      // His old place is gone, but the room may still be there. Then he comes in like anybody else.
      this.token = '';
      this.drop();
      this.open();
    } else if (m.t === 'refused') this.finish(m.reason);
    else if (m.t === 'lobby') {
      this.inLobby = true;
      this.lostAt = 0;
      this.tries = 0;
      this.code = m.code; this.token = m.token;
      this.note(performance.now());
      this.options.onLobby?.(m, action => {
        this.text(action);
        if (action.t === 'leave') remember(null);
      });
    }
    else if (m.t === 'roster') { this.roster = m.roster; if (m.decided) this.decided = m.decided; this.rosterListener?.(m.roster); }
    else if (m.t === 'welcome') this.welcome(m);
    else if (m.t === 'unsaved') this.options.onUnsaved?.();
    else if (m.t === 'building') this.buildingListener?.(m.mission);
  }

  private welcome(m: Welcome) {
    this.completed = !!m.completed;
    this.decided = m.decided;
    this.hostId = m.hostId;
    this.inLobby = false;
    this.code = m.code; this.token = m.token; this.playerId = m.playerId; this.mission = m.mission; this.campaign = m.campaign; this.seed = m.seed; this.roster = m.roster;
    this.decoder = new SnapshotDecoder(m.epoch);
    this.men = new RowTable();
    this.loading = !!m.loading;
    if (this.loadedMission === m.mission) this.loaded(m.mission);
    const { carries, floor } = this;
    this.playout = new Playout(m.playerId);
    this.carries = carries;
    this.floor = floor;
    this.echo = null;
    this.tries = 0;
    this.frames.length = 0;
    this.note(performance.now());
    this.started = { mission: m.mission, seed: m.seed, broken: m.broken };
    this.setStatus('connected');
    this.settle?.resolve();
    this.settle = null;
    this.rosterListener?.(m.roster);
    this.startListener?.(this.started);
  }

  private state(data: Uint8Array, now: number) {
    this.counts.bytesDown += data.length;
    this.counts.packets++;
    let packet;
    try { packet = this.decoder?.decode(data); } catch (error) { console.error('Unreadable packet:', error); this.lost(); return; }
    if (!packet) return;
    this.echo = { stamp: packet.stamp, at: now };
    if (packet.echo) {
      const rtt = ((Math.round(now) - packet.echo.stamp) & 0xffff) - packet.echo.held;
      if (rtt >= 0 && rtt < 5000) this.latencyMs += (rtt - this.latencyMs) * (this.latencyMs ? 0.1 : 1);
    }
    this.newest = packet;
    for (let i = 0; i < packet.ids.length; i++) this.men.put(packet.ids[i], packet.rows, i * ROW);
    this.self = packet.players.find((p) => p.id === this.playerId) ?? null;
    this.vehicle = packet.vehicles?.find((v) => v.id === this.self?.vehicle) ?? null;
    // He is put somewhere else in this very frame, so he must hear of it in this frame too: his eyes close over the jump.
    const mine = packet.events.filter((e) => (e.type === 'brought' || e.type === 'moved') && e.player === this.playerId);
    if (mine.length) { packet.events = packet.events.filter((e) => !mine.includes(e)); this.eventListener?.(mine); }
    this.playout.push(packet, now);
    // Timers sleep in a hidden tab but messages do not, so confirm from here when the timer is late.
    if (now - this.sentAt > SEND_EVERY_MS * 2) this.flush(now);
  }

  private flush(now: number) {
    const socket = this.socket;
    if (!this.decoder || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 16_384) return;
    // Whatever has been handed to the socket arrives, and in order. So every input goes out once. After a hitch there are many at once.
    do {
      const data = encodeInput({
        epoch: this.decoder.epoch, ack: this.decoder.ack, stamp: Math.round(now) & 0xffff,
        echo: this.echo && { stamp: this.echo.stamp, held: Math.round(now - this.echo.at) }, frames: this.frames.splice(0, MAX_INPUT_FRAMES),
      });
      this.echo = null;
      this.counts.bytesUp += data.length;
      socket.send(data as Uint8Array<ArrayBuffer>);
    } while (this.frames.length);
    this.sentAt = now;
  }

  private note(now: number) { this.notedAt = now; remember({ url: this.url, code: this.code, token: this.token }); }
  private text(message: object) { if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message)); }

  private drop() {
    const socket = this.socket;
    this.socket = null;
    this.decoder = null;
    socket?.close();
  }

  private lost() {
    const now = performance.now();
    this.drop();
    if (this.settle && !this.inLobby) { this.finish('unreachable'); return; }
    if (this.inLobby && !this.lostAt) this.lostAt = now;
    if (this.status !== 'reconnecting') { this.lostAt = now; this.setStatus('reconnecting'); }
    if (now - this.lostAt > GIVE_UP_MS) { this.finish('unreachable'); return; }
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), Math.min(4000, 200 * 2 ** this.tries++) * (0.75 + Math.random() * 0.5));
  }

  private finish(reason: Refusal | 'unreachable') {
    if (reason !== 'unreachable') remember(null);
    this.end();
    this.closedReason = reason;
    this.statusListener?.('closed', reason);
    this.settle?.reject(new NetError(reason));
    this.settle = null;
  }
  private end() { this.status = 'closed'; clearInterval(this.timer); clearTimeout(this.retry); this.drop(); }
  private setStatus(status: NetStatus) { if (this.status !== status) { this.status = status; this.statusListener?.(status); } }
}
