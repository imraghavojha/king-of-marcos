import { randomBytes, timingSafeEqual } from 'node:crypto';
import { CHARACTERS, MAX_PLAYERS, MOST_MISSED, TICK_RATE } from '../src/shared/constants.ts';
import { decodeInput, SnapshotEncoder, WorldFrame, type Echo, type TimedInput } from '../src/shared/codec.ts';
import { CAMPAIGN } from '../content/missions/index.ts';
import type { Journal, Progress } from './friends-save.ts';
import { type Campaign, merge } from '../content/missions/campaign.ts';
import { carried, decided } from '../src/shared/decisions.ts';
import { Button, type CharacterId, type SimEvent, type Snapshot } from '../src/shared/types.ts';
import { CLOSE_REFUSED, type Hello, type Refusal, type RosterEntry, type ServerText } from '../src/client/core/net-protocol.ts';
import { isMissionId, parseText, RateLimit } from './guard.ts';
import { eventSize, eventWorth, Interest } from './interest.ts';
import { LagHistory } from './lag.ts';
import { inOtherHands } from '../src/shared/movement.ts';
import { habitsTold } from '../src/shared/habits.ts';
import { onRoomClock } from './room-clock.ts';
import type { HostedSim, SimFactory } from './sim-contract.ts';

/** Payload plus 44 bytes of TCP, IP and WebSocket framing per packet stays under 40 KB/s, also over the five seconds after a quiet time. */
const BYTES_PER_TICK = 37_000 / TICK_RATE, OVERHEAD = 44, SAVED_BYTES = 14_000, MAX_PACKET = 6_000;
/** A dropped player's body waits this long for them. */
const HOLD_SECONDS = 120;
/** The room has sent him into the next mission, and his page opens anew. On a slow machine that takes minutes, and his place, or the whole room if it is his, is not given up meanwhile. */
const COMES_SECONDS = 300;
/** After this long without a word from his machine he is away: he is taken out of the game until it speaks again. */
const AWAY_SECONDS = 3;
/** After this long, a new player may take their place in a full room. */
const SPARE_SECONDS = 10;
/** The start of a mission waits this long for somebody whose line is gone. A page that changes the mission is back within it. */
const BACK_SECONDS = 20;
/** Everybody has skipped the last scene: so many ticks in one, and no more than this many ms of them. */
const HURRY = 6, HURRY_MS = 22;
/** When no input arrives, a player waits this long for it, and what comes late is played step by step. After that he stands still. */
const WAIT_TICKS = 30;
/** His friends see him go on for this long. Further than that nobody can guess. */
const GO_ON_TICKS = 15;
/** His line works again, and what is missing has not come after this long: it never will. */
const HOPE_TICKS = 3;
/** One input is kept back for the next small delay, once there has been one. */
const CUSHION = 1, QUEUE_TARGET = 2, QUEUE_LIMIT = 5;
/** A machine that stands still for longer than this many ms does not make up for it. The steps of the players still count, see MOST_MISSED. */
const LONG_PAUSE = 250;
/** Steps beyond one for each tick: some for a clock that runs fast, and no more, or somebody could run at double speed. */
const SPARE_STEPS = 10, SPARE_PER_TICK = 1 / 30;
const MAX_WAITING_EVENTS = 3000, COSMETIC_TICKS = 10;
const EDGES = Button.fire | Button.jump | Button.reload | Button.melee | Button.use | Button.throwItem | Button.swapShoulder | Button.dive;
const STILL: Omit<TimedInput, 'seq' | 'yaw' | 'pitch' | 'weaponSlot' | 'view'> = { moveX: 0, moveY: 0, buttons: 0 };

export interface Outbox {
  send(connection: number, data: string | Uint8Array): void;
  close(connection: number, code: number, reason: string): void;
}
interface Link {
  connection: number;
  encoder: SnapshotEncoder;
  interest: Interest;
  events: { event: SimEvent; tick: number; needed: boolean }[];
  bytes: number;
  rtt: number;
  echo: { stamp: number; at: number } | null;
  packets: RateLimit;
  texts: RateLimit;
  mistakes: number;
  resync: boolean;
}
interface Slot {
  ready?: boolean;
  syncStart?: boolean;
  loading?: boolean;
  /** Sent into this mission by the room, and not in it yet. */
  comes?: boolean;
  /** He has skipped the last scene of the mission. */
  skipped?: boolean;
  id: number;
  name: string;
  character: CharacterId;
  token: string;
  link: Link | null;
  lostAt: number;
  queue: TimedInput[];
  last: TimedInput;
  lastSeq: number;
  /** Ticks he has waited for input. So many late steps he may still take at once, and then he is where his own screen has long had him. */
  owed: number;
  /** When his machine last said anything, and whether he is out of the game for its silence. */
  heardAt: number;
  away: boolean;
  /** Steps his friends have to add to see him where he is at home, and for how many more ticks what is missing may still come. */
  stuck: number;
  hopes: number;
  spare: number;
  idle: number;
  /** What the army remembers of him from the mission before. */
  habits?: readonly number[];
}
export interface RoomStats { tick: number; players: number; connected: number; soldiers: number; tickMs: number; tickMaxMs: number; bytesPerPlayer: number; /** See Room.uneven. */ uneven: Room['uneven'] }

const sameToken = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export class Room {
  readonly code: string;
  mission: string;
  private difficulty: 'easy' | 'regular' | 'hard' | undefined;
  emptySince: number;
  closed = false;
  private seed = 1;
  /** Of the game this server gives out. A checkpoint of another one is not played on, its act begins again. */
  private build?: string;
  /** What the missions played so far decided. Later ones are built from it. */
  campaign: Campaign;
  /** What this mission has told, by its own clock. It counts when the mission is over, and not if a checkpoint takes it back. */
  private told: { signal: string; tick: number }[] = [];
  private sim: HostedSim | null = null;
  private journal?: Journal;
  private continuing?: Progress;
  private checkpoint?: Progress['checkpoint'];
  private completed = false;
  /** What the mission that is over has decided. */
  private decided?: Campaign;
  private unsaved = false;
  private friends = false;
  private waiting = false;
  private loadingUntil = 0;
  private nextLoadingPing = 0;
  private slots: (Slot | null)[] = Array(MAX_PLAYERS).fill(null);
  private tick = 0;
  private epoch = 0;
  private frame = new WorldFrame();
  private lag = new LagHistory();
  private broken = new Map<number, Set<number>>();
  private latest: Snapshot | null = null;
  /** The film that runs, and who watches it. It is over when nobody does: whoever comes then begins free, beside the others. */
  private film: { id: string; at: number; by: Set<number> } | null = null;
  private starting = false;
  private startAgain = false;
  private createSim: SimFactory;
  private missions: ReadonlySet<string> | null;
  private out: Outbox;
  private now: () => number;
  private newSeed: () => number;
  /** Ticks played since the room opened, how many of them somebody spent waiting for his line, inputs that were never played, and inputs that never came. */
  readonly uneven = { played: 0, waited: 0, dropped: 0, lost: 0 };
  private stat = { ticks: 0, total: 0, max: 0, bytes: 0, since: 0 };

  constructor(options: { journal?: Journal; build?: string; code: string; mission: string; difficulty?: 'easy' | 'regular' | 'hard'; campaign?: Campaign; createSim: SimFactory; out: Outbox; missions?: ReadonlySet<string> | null; now?: () => number; seed?: () => number }) {
    this.code = options.code; this.mission = options.mission; this.difficulty = options.difficulty; this.createSim = options.createSim; this.out = options.out;
    this.missions = options.missions ?? null;
    this.journal = options.journal;
    this.build = options.build;
    this.campaign = options.campaign ?? {};
    this.now = options.now ?? (() => performance.now());
    this.newSeed = options.seed ?? (() => randomBytes(4).readUInt32LE() >>> 1);
    this.emptySince = this.now();
  }

  get connected() { return this.slots.filter((s) => s?.link).length; }
  get hostedSim() { return this.sim; }

  async join(connection: number, hello: Hello) {
    const now = this.now();
    if (this.closed) return this.refuse(connection, 'room-closed');
    if (hello.action === 'create' && hello.lobby && !this.slots.some(Boolean)) this.waiting = this.friends = true;
    if (hello.action === 'create' && this.friends && hello.continueGame) {
      try {
        const saved = this.journal?.load();
        if (!saved || saved.finished || saved.mission !== this.mission) {
          this.closed = true;
          return this.refuse(connection, 'not-found');
        }
        this.continuing = saved;
        // What an older version did not write down is still in the host's own save.
        this.campaign = merge(this.campaign, saved.campaign);
        this.difficulty = saved.difficulty;
      } catch { this.closed = true; return this.refuse(connection, 'server-error'); }
    }
    if (hello.action === 'resume') {
      const slot = this.slots.find((s) => s && sameToken(s.token, hello.token!));
      if (!slot) return this.refuse(connection, 'not-found');
      if (slot.link) this.refuse(slot.link.connection, 'replaced');
      this.connect(slot, connection);
      // While the next mission is being built there is nothing to come back to yet. It says so to everybody when it is there.
      if (this.sim && !this.starting) this.welcome(slot);
      this.roster();
      return;
    }
    let id = this.slots.indexOf(null);
    if (id < 0) {
      // Someone new gets the place of whoever has been gone longest.
      const gone = this.slots.filter((s) => s !== null && !s.link && now - s.lostAt > (this.friends ? this.holds(s) : (s.comes ? BACK_SECONDS * 3 : SPARE_SECONDS) * 1000) && !(this.friends && s.id === 0)).sort((a, b) => a!.lostAt - b!.lostAt)[0];
      if (gone) { id = gone.id; this.remove(gone); }
    }
    if (id < 0) return this.refuse(connection, 'full');
    // A saved campaign goes on: whoever was there before gets his own things back, in whatever order the friends arrive.
    const own = this.continuing?.players.find(p => p.id > 0 && p.character === hello.character && this.slots[p.id] === null);
    if (own && id > 0) id = own.id;
    const original = this.continuing?.players.find(p => p.id === id);
    if (original) hello = { ...hello, character: original.character, habits: original.habits && [...original.habits] };
    const taken = new Set(this.slots.map((s) => s?.character));
    const character = hello.character && !taken.has(hello.character) ? hello.character : CHARACTERS.find((c) => !taken.has(c))!;
    const still: TimedInput = { ...STILL, seq: 0, yaw: 0, pitch: 0, weaponSlot: 0, view: 0 };
    const slot: Slot = {
      id, character, syncStart: hello.syncStart, name: hello.name || character[0].toUpperCase() + character.slice(1), token: randomBytes(18).toString('base64url'),
      link: null, lostAt: now, queue: [], last: still, lastSeq: -1, owed: 0, heardAt: now, away: false, stuck: 0, hopes: 0, spare: SPARE_STEPS, idle: 0, habits: hello.habits,
    };
    this.slots[id] = slot;
    this.connect(slot, connection);
    if (this.waiting) { this.roster(); return; }
    if (this.sim && !this.starting) {
      this.sim.join({ id, character, name: slot.name, habits: slot.habits });
      // Nobody has taken a step yet, so he begins with them.
      slot.loading = !!(slot.syncStart && this.loadingUntil);
      this.welcome(slot);
    } else await this.restart();
    this.roster();
  }

  /** The connection is gone. The body stays for a while. */
  drop(connection: number) {
    const slot = this.find(connection);
    if (!slot) return;
    slot.ready = false;
    // Changing mission reloads the page. The new socket gets the same seat and deadline.
    if (this.loadingUntil && slot.syncStart) slot.loading = true;
    slot.link = null;
    slot.lostAt = this.now();
    slot.queue.length = 0;
    this.lag.forget(slot.id);
    if (this.connected === 0) this.emptySince = this.now();
    this.roster();
  }

  message(connection: number, data: string | Uint8Array) {
    const slot = this.find(connection);
    if (!slot?.link) return;
    const link = slot.link, now = this.now();
    slot.heardAt = now;
    if (typeof data === 'string') {
      const heard = link.texts.take(now), m = heard ? parseText(data) : null;
      if (m?.t === 'loaded') {
        if (m.epoch === link.encoder.epoch) slot.loading = slot.comes = false;
        return;
      }
      if (m?.t === 'film') {
        if (m.epoch === link.encoder.epoch) { if (m.on) this.film?.by.add(slot.id); else this.film?.by.delete(slot.id); }
        return;
      }
      if (m?.t === 'skipped') { slot.skipped = true; return; }
      if (m?.t === 'leave' && this.friends && slot.id === 0) { this.close('room-closed'); return; }
      if (m?.t === 'leave') { this.remove(slot); this.out.close(connection, 1000, 'left'); return; }
      if (this.waiting) {
        if (m?.t === 'ready') slot.ready = m.ready;
        if (m?.t === 'choose' && !this.slots.some(s => s?.character === m.character)) {
          const label = (c: CharacterId) => c[0].toUpperCase() + c.slice(1);
          if (slot.name === label(slot.character)) slot.name = label(m.character);
          slot.character = m.character;
          slot.ready = false;
        }
        if (m?.t === 'begin' && slot.id === 0 && this.slots.every(s => !s?.link || s.id === 0 || s.ready)) {
          this.waiting = false;
          void this.restart();
        } else if (m) this.roster();
        // Whoever clicks fast is only not heard. Rubbish counts.
        else if (heard) this.mistake(slot);
        return;
      }
      // Only the longest-present player may change the mission.
      if (m?.t === 'mission') { if ((this.friends ? slot.id === 0 : slot === this.slots.find((s) => s?.link && !s.away)) && this.has(m.id)) { this.mission = m.id; void this.restart(); } return; }
      this.mistake(slot);
      return;
    }
    if (!link.packets.take(now)) { this.mistake(slot); return; }
    let packet;
    try { packet = decodeInput(data); } catch { this.mistake(slot); return; }
    if (packet.epoch !== link.encoder.epoch || this.loadingUntil || slot.loading) return;
    slot.comes = false;
    link.echo = { stamp: packet.stamp, at: now };
    if (packet.echo) {
      const rtt = ((Math.round(now) - packet.echo.stamp) & 0xffff) - packet.echo.held;
      if (rtt >= 0 && rtt < 5000) link.rtt += (rtt - link.rtt) * (link.rtt === 0 ? 1 : 0.1);
    }
    if (packet.ack) for (const event of link.encoder.acknowledge(packet.ack)) link.events.unshift({ event, tick: this.latest?.tick ?? 0, needed: true });
    for (const frame of packet.frames) {
      // A jump of more than a few minutes of play is not a real client.
      if (frame.seq <= slot.lastSeq || (slot.lastSeq >= 0 && frame.seq - slot.lastSeq > 20_000)) continue;
      if (slot.lastSeq >= 0) this.uneven.lost += frame.seq - slot.lastSeq - 1;
      slot.lastSeq = frame.seq;
      slot.queue.push(frame);
    }
    if (slot.queue.length > 60) slot.queue.splice(0, slot.queue.length - 60);
  }

  private next = -1;
  /**
   * Every tick that is due. Says when the next one is. After a short pause it makes up for all of them. A long one is left out, but
   * the players have played on at home: their steps from that time are theirs, or everybody who runs would be thrown back.
   */
  run(): number {
    const now = this.now(), length = 1000 / TICK_RATE;
    if (this.next < 0) this.next = now;
    if (now - this.next > LONG_PAUSE) {
      const missed = Math.min(MOST_MISSED, Math.floor((now - this.next) / length));
      // It was the room that was silent, not they.
      const gap = now - this.next;
      for (const slot of this.slots) if (slot) {
        if (slot.link) slot.owed += missed;
        else if (this.friends) slot.lostAt += gap;
        slot.heardAt += gap;
      }
      if (this.friends && !this.connected) this.emptySince += gap;
      this.next = now;
    }
    while (this.next <= now) {
      // One bad tick is one bad tick. Without this it would be the end of the room for everybody.
      try { this.step(); } catch (error) { this.fault('tick', error); }
      this.next += length;
    }
    return this.next;
  }

  private readonly faults = new Map<string, number>();
  /** Written down the first time, and every thousandth. A log that fills the disk is no help to anybody. */
  private fault(where: string, error: unknown) {
    const n = (this.faults.get(where) ?? 0) + 1;
    this.faults.set(where, n);
    if (n % 1000 === 1) console.error(`room ${this.code}: ${where} failed (${n}), it goes on:`, error);
  }

  /** One tick for everyone. */
  step() {
    const sim = this.sim, started = performance.now();
    if (this.friends) {
      for (const slot of this.slots) if (slot && !slot.link && this.now() - slot.lostAt > this.holds(slot)) {
        if (slot.id === 0) { this.close('room-closed'); return; }
        this.remove(slot);
      }
    }
    if (!sim || this.starting || this.connected === 0) return;
    const now = this.now();
    if (this.loadingUntil) {
      if (now < this.loadingUntil && this.slots.some(s => s?.loading && (s.link || now - s.lostAt < BACK_SECONDS * 1000))) {
        // The clients' silence timer is five seconds, even behind the loading screen.
        if (now >= this.nextLoadingPing) { this.roster(); this.nextLoadingPing = now + 1000; }
        return;
      }
      this.loadingUntil = 0;
      for (const s of this.slots) if (s?.link && !s.loading) s.heardAt = now;
    }
    for (const slot of this.slots) {
      if (!slot) continue;
      if (!slot.link && now - slot.lostAt > this.holds(slot)) { this.remove(slot); continue; }
      if (sim.away) this.presence(slot, sim, now);
    }
    // Nobody is here. The room waits, and nothing moves.
    if (!this.slots.some((s) => s && !s.away)) return;
    for (const slot of this.slots) {
      if (!slot || slot.away) continue;
      const { frame, moves } = this.nextInput(slot);
      if (slot.link) this.lag.look(slot.id, frame.view, (slot.link.rtt / 1000) * TICK_RATE + 6);
      const { view: _, ...input } = frame;
      sim.input(slot.id, input, moves);
    }
    let { snapshot, events } = this.tell(sim);
    // They all sit in the dark behind the last scene, and the mission itself is not over yet. Nobody has to wait for the rest of it.
    const ends = () => this.completed || events.some((e) => e.type === 'mission' && (e.phase === 'complete' || e.phase === 'restore'));
    for (let n = 1; n < HURRY && this.allSkipped() && !ends() && performance.now() - started < HURRY_MS; n++) {
      for (const slot of this.slots) if (slot && !slot.away) { const { view: _, ...input } = { ...slot.last, ...STILL }; sim.input(slot.id, input, [input]); }
      const more = this.tell(sim);
      snapshot = more.snapshot;
      events = [...events, ...more.events];
    }
    if (!this.completed && events.some(e => e.type === 'mission' && e.phase === 'complete')) {
      this.completed = true;
      this.persist();
      this.roster();
    } else if (this.journal && this.friends && !this.completed) {
      const checkpoint = sim.savedCheckpoint?.();
      if (checkpoint !== this.checkpoint) {
        this.checkpoint = checkpoint;
        this.persist();
      }
    }
    this.frame.update(snapshot);
    if (events.some((e) => e.type === 'mission' && e.phase === 'restore')) {
      // Walls are standing again and the dead are back, so everyone starts from a clean picture.
      if (sim.broken) this.broken = new Map(Object.entries(sim.broken()).map(([building, panels]) => [Number(building), new Set(panels)]));
      for (const slot of this.slots) if (slot?.link) { this.connect(slot, slot.link.connection); this.welcome(slot); }
    }
    for (const slot of this.slots) if (slot?.link) {
      // What one of them cannot be told must not keep it from the others.
      try { this.sendState(slot, slot.link, snapshot, events, now); } catch (error) { this.fault('telling ' + slot.id, error); slot.link.events = []; }
    }
    const ms = performance.now() - started, stat = this.stat;
    stat.ticks++; stat.total += ms; stat.max = Math.max(stat.max, ms);
  }

  private allSkipped() { return this.slots.every((s) => !s || s.away || s.skipped); }

  /** One tick of the mission, and what the room itself keeps of it. */
  private tell(sim: HostedSim) {
    const result = sim.tick();
    // The sim's own clock goes back when a checkpoint is restored. Players need one that never does. It also reuses its
    // event objects, and ours may wait in a queue.
    const snapshot = this.behind(onRoomClock(result.snapshot, ++this.tick)), events = structuredClone(result.events);
    this.runs(snapshot, events);
    this.latest = snapshot;
    this.lag.record(snapshot.tick, snapshot.soldiers, snapshot.vehicles);
    this.remember(events);
    // Said at the end of a mission. The next one in this room begins with it.
    for (const e of events) if (e.type === 'mission' && e.phase.startsWith('habits/')) for (const slot of this.slots) if (slot) slot.habits = habitsTold(e.phase, slot.id) ?? slot.habits;
    this.decide(events, result.snapshot.tick);
    return { snapshot, events };
  }

  /** The cue of a film is an event, and only who is here hears it. The snapshot says it to everybody for as long as somebody watches. */
  private runs(snapshot: Snapshot, events: SimEvent[]) {
    for (const e of events) if (e.type === 'mission') {
      if (e.phase === 'restore' || e.phase === 'complete') this.film = null;
      else if (e.phase.startsWith('film/')) this.film = { id: e.phase.slice(5), at: snapshot.tick, by: new Set(this.slots.flatMap((s) => (s?.link && !s.away ? [s.id] : []))) };
    }
    const { film } = this;
    if (!film) return;
    for (const id of film.by) { const s = this.slots[id]; if (!s?.link || s.away) film.by.delete(id); }
    if (film.by.size) snapshot.film = { id: film.id, at: film.at }; else this.film = null;
  }

  private persist() {
    const index = CAMPAIGN.indexOf(this.mission);
    if (!this.journal || !this.friends || index < 0) return;
    const next = this.completed ? CAMPAIGN[index + 1] : undefined;
    const players = this.slots.flatMap(s => s ? [{ id: s.id, character: s.character, name: s.name, habits: s.habits }] : []);
    try {
      this.journal.save({
        mission: next ?? this.mission, campaign: this.campaign, difficulty: this.difficulty, players,
        seed: next ? this.newSeed() : this.seed, told: this.completed ? [] : this.told,
        checkpoint: this.completed ? undefined : this.checkpoint, finished: this.completed && !next, build: this.build, act: this.completed ? undefined : this.sim?.act?.(),
      });
      this.unsaved = false;
    } catch (error) {
      // Said once, until it works again. The game goes on, and the next act tries it anew.
      const host = this.slots[0]?.link;
      if (!this.unsaved) { console.error('Could not save the host campaign', error); if (host) this.text(host.connection, { t: 'unsaved' }); }
      this.unsaved = true;
    }
  }

  private decide(events: SimEvent[], tick: number) {
    const said = events.filter((e) => e.type === 'mission');
    if (said.some((e) => e.phase === 'restore')) this.told = this.told.filter((t) => t.tick <= tick);
    for (const e of said) this.told.push({ signal: e.phase, tick });
    if (said.some((e) => e.phase === 'complete')) {
      this.decided = decided(this.told);
      this.campaign = merge(this.campaign, this.decided);
      this.told = [];
    }
  }

  /** Is he here? Whoever is not for three seconds is taken out, and put back beside a friend when his machine speaks again. */
  private presence(slot: Slot, sim: HostedSim, now: number) {
    const quiet = slot.loading || now - slot.heardAt > AWAY_SECONDS * 1000, silent = quiet || (slot.away && !slot.link);
    if (silent === slot.away) return;
    if (silent) { sim.away!(slot.id); this.lag.forget(slot.id); } else if (!sim.comeBack!(slot.id)) { slot.queue.length = 0; return; }
    slot.away = silent;
    // What he pressed while he was away belongs to a place where he no longer is.
    slot.queue.length = slot.owed = slot.idle = slot.stuck = 0;
    slot.last = { ...slot.last, ...STILL };
    this.roster();
  }

  /** Says of everybody whose line is stuck for how many ticks, so that his friends see him go on instead of stopping dead. */
  private behind(snapshot: Snapshot): Snapshot {
    const waits = (id: number) => { const s = this.slots[id]; return s?.link ? Math.min(s.stuck, GO_ON_TICKS) : 0; };
    if (!snapshot.players.some((p) => waits(p.id))) return snapshot;
    return {
      ...snapshot, players: snapshot.players.map((p) => (p.vehicle === null && waits(p.id) && !inOtherHands(p) ? { ...p, behind: waits(p.id) } : p)),
      vehicles: snapshot.vehicles.map((v) => (v.occupants.length && waits(v.occupants[0]) ? { ...v, behind: waits(v.occupants[0]) } : v)),
    };
  }

  stats(): RoomStats {
    const s = this.stat, now = this.now(), seconds = Math.max(0.001, (now - s.since) / 1000), connected = this.connected;
    const out = {
      tick: this.latest?.tick ?? 0, players: this.slots.filter(Boolean).length, connected, soldiers: this.latest?.soldiers.count ?? 0,
      tickMs: s.ticks ? s.total / s.ticks : 0, tickMaxMs: s.max, bytesPerPlayer: connected ? s.bytes / seconds / connected : 0, uneven: { ...this.uneven },
    };
    this.stat = { ticks: 0, total: 0, max: 0, bytes: 0, since: now };
    return out;
  }

  get expired() { return this.connected === 0 && this.now() - this.emptySince > Math.max(HOLD_SECONDS * 1000, ...this.slots.map((s) => (s ? this.holds(s) : 0))); }
  /** How long his place is kept without a line, in ms. */
  private holds(slot: Slot) { return (slot.comes ? COMES_SECONDS : HOLD_SECONDS) * 1000; }

  close(reason: Refusal) {
    this.closed = true;
    for (const slot of this.slots) if (slot?.link) this.refuse(slot.link.connection, reason);
    this.slots.fill(null);
  }

  private has(mission: string) { return isMissionId(mission) && (!this.missions?.size || this.missions.has(mission) || mission.startsWith('explore:')); }
  private find(connection: number) { return this.slots.find((s) => s?.link?.connection === connection) ?? null; }

  /** Builds the mission from the beginning with whoever is here. */
  private async start() {
    if (this.starting) { this.startAgain = true; return; }
    this.starting = true;
    const changing = !!this.sim;
    try {
      do {
        this.startAgain = false;
        this.seed = this.continuing?.seed ?? this.newSeed();
        const sim = await this.createSim({ mission: this.mission, difficulty: this.difficulty, campaign: this.campaign, seed: this.seed, players: this.members() });
        if (this.closed) return;
        this.sim = sim;
        // A new game begins with everybody in it.
        for (const slot of this.slots) if (slot) { slot.away = false; slot.heardAt = this.now(); }
        sim.lag = this.lag = new LagHistory();
      } while (this.startAgain);
      this.broken.clear();
      this.completed = false;
      this.told = this.continuing?.told ?? [];
      if (this.continuing?.checkpoint || this.continuing?.act) {
        const { checkpoint, act, build } = this.continuing;
        try {
          if (!checkpoint) throw new Error('Only the act name survived');
          if (this.build && build && build !== this.build) throw new Error('It was saved by another version');
          this.sim.loadCheckpoint?.(checkpoint);
          this.tick = Math.max(this.tick, checkpoint.state.time);
        } catch (error) {
          console.error(`room ${this.code}: this checkpoint cannot be used, looking for a safe entrance:`, error);
          const again = async () => { this.sim = await this.createSim({ mission: this.mission, difficulty: this.difficulty, campaign: this.campaign, seed: this.seed, players: this.members() }); this.sim.lag = this.lag; };
          if (checkpoint) await again();
          if (this.closed) return;
          // What was decided stays decided, and the clock begins anew.
          this.told = carried(this.told);
          if (act) try { this.sim.startAt?.(act); } catch (error) { console.error(`room ${this.code}: ${act} cannot begin by itself:`, error); await again(); }
        }
        if (this.sim.broken) this.broken = new Map(Object.entries(this.sim.broken()).map(([building, panels]) => [Number(building), new Set(panels)]));
      }
      this.continuing = undefined;
      this.checkpoint = this.sim.savedCheckpoint?.();
      this.persist();
      this.frame = new WorldFrame();
      this.latest = this.film = null;
      // Only the crew present for a group start changes the clock. Late arrivals never stop play.
      for (const slot of this.slots) if (slot) slot.loading = !!(slot.syncStart && (slot.link || this.now() - slot.lostAt < BACK_SECONDS * 1000) && (changing || this.friends));
      for (const slot of this.slots) if (slot) slot.comes = changing && !!slot.syncStart && !!slot.link;
      this.loadingUntil = this.slots.some(s => s?.loading) ? this.now() + 45_000 : 0;
      this.nextLoadingPing = 0;
    } finally { this.starting = false; }
    // While it was being built nobody could be heard.
    for (const slot of this.slots) if (slot?.link) { this.connect(slot, slot.link.connection); slot.heardAt = this.now(); this.welcome(slot); }
  }

  private members() { return this.slots.filter((s) => s !== null).map(({ id, character, name, habits }) => ({ id, character, name, habits })); }

  private async restart() {
    try { await this.start(); } catch (error) { console.error(`room ${this.code}: could not start ${this.mission}:`, error); this.close('server-error'); }
  }

  private connect(slot: Slot, connection: number) {
    const now = this.now(), before = slot.link?.connection === connection ? slot.link : null;
    this.epoch = (this.epoch + 1) & 255;
    slot.link = {
      connection, encoder: new SnapshotEncoder(this.epoch), interest: new Interest(), events: [], bytes: SAVED_BYTES, rtt: before?.rtt ?? 0, echo: null,
      // Inputs come 30 times a second, but a stalled line delivers several seconds of them at once.
      packets: before?.packets ?? new RateLimit(70, 400, now), texts: before?.texts ?? new RateLimit(1, 5, now), mistakes: before?.mistakes ?? 0, resync: false,
    };
    if (!before) { slot.lastSeq = -1; slot.heardAt = now; }
    slot.queue.length = 0;
    slot.owed = slot.idle = slot.stuck = 0;
    slot.skipped = false;
  }

  private welcome(slot: Slot) {
    const broken = Object.fromEntries([...this.broken].map(([building, panels]) => [building, [...panels]]));
    this.text(slot.link!.connection, {
      t: 'welcome', ...(slot.loading && { loading: true }), ...(this.completed && { completed: true, decided: this.decided }), ...(this.friends && { hostId: 0 }), code: this.code, token: slot.token, playerId: slot.id, epoch: slot.link!.encoder.epoch, tick: this.tick,
      mission: this.mission, seed: this.seed, roster: this.entries(), broken, campaign: this.campaign,
    });
  }
  private entries(): RosterEntry[] { return this.slots.filter((s) => s !== null).map((s) => ({ id: s.id, name: s.name, character: s.character, connected: s.link !== null && !s.away, ...(s.loading && this.loadingUntil && { loading: true }) })); }
  private roster() {
    const roster = this.entries();
    const ready = this.slots.flatMap(s => s?.ready ? [s.id] : []);
    for (const s of this.slots) if (s?.link) this.text(s.link.connection, this.waiting
      ? { t: 'lobby', playerId: s.id, token: s.token, code: this.code, mission: this.mission, roster, ready }
      : { t: 'roster', roster, ...(this.completed && { decided: this.decided }) });
  }
  private text(connection: number, message: ServerText) { this.out.send(connection, JSON.stringify(message)); }
  private refuse(connection: number, reason: Refusal) { this.text(connection, { t: 'refused', reason }); this.out.close(connection, CLOSE_REFUSED, reason); }

  private remove(slot: Slot) {
    this.slots[slot.id] = null;
    this.lag.forget(slot.id);
    this.sim?.leave(slot.id);
    if (this.connected === 0) this.emptySince = this.now();
    this.roster();
  }

  private mistake(slot: Slot) {
    if (++slot.link!.mistakes < 20) return;
    const { connection } = slot.link!;
    this.refuse(connection, 'bad-request');
    this.drop(connection);
  }

  /** What he does in this tick, and the steps he takes: usually one, none while his line is stuck, and several when it comes free. */
  private nextInput(slot: Slot): { frame: TimedInput; moves: TimedInput[] } {
    const { queue } = slot, { uneven } = this;
    if (slot.link) uneven.played++;
    slot.spare = Math.min(SPARE_STEPS, slot.spare + SPARE_PER_TICK);
    if (!queue.length) {
      slot.idle++;
      if (slot.idle <= WAIT_TICKS && slot.link) { slot.owed++; slot.stuck = slot.hopes > 0 ? slot.stuck + 1 : 1; slot.hopes = HOPE_TICKS; uneven.waited++; return { frame: slot.last, moves: [] }; }
      // He stands where he was, so what comes later still begins in the right place.
      slot.last = { ...slot.last, ...STILL };
      slot.stuck = 0;
      if (slot.link) slot.owed = Math.min(MOST_MISSED, slot.owed + 1);
      return { frame: slot.last, moves: [slot.last] };
    }
    const late = Math.min(slot.owed, Math.max(0, queue.length - 1 - CUSHION));
    slot.owed -= late;
    slot.idle = 0;
    let extra = queue.length - late > QUEUE_LIMIT ? Math.min(Math.floor(slot.spare), queue.length - late - QUEUE_TARGET) : 0;
    slot.spare -= extra;
    // The first packet after a gap often brings one step, and the next one all the others. Until then he is still behind.
    const left = slot.stuck - late - extra;
    slot.stuck = slot.hopes > 0 && left > (late ? CUSHION : 0) ? left : 0;
    slot.hopes--;
    const moves = queue.splice(0, 1 + late + extra);
    // More than he has a right to. A machine that slept a while sends it all at once.
    if (queue.length > QUEUE_LIMIT) { const lost = queue.splice(0, queue.length - QUEUE_TARGET); uneven.dropped += lost.length; moves.push(lost.reduce(fold)); }
    slot.last = moves.reduce(fold);
    return { frame: slot.last, moves };
  }

  private remember(events: SimEvent[]) {
    for (const e of events) {
      if (e.type === 'walls') {
        const known = this.broken.get(e.building) ?? new Set();
        for (const p of e.back) known.delete(p);
        for (const p of e.gone) known.add(p);
        this.broken.set(e.building, known);
        continue;
      }
      if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
      let panels = this.broken.get(e.building);
      if (!panels) this.broken.set(e.building, (panels = new Set()));
      if (e.type === 'panelBreak') panels.add(e.panel); else for (const p of e.panels) panels.add(p);
    }
  }

  private sendState(slot: Slot, link: Link, snapshot: Snapshot, events: SimEvent[], now: number) {
    const me = snapshot.players.find((p) => p.id === slot.id) ?? snapshot.players[0];
    if (!me) return;
    const tick = snapshot.tick;
    for (const event of events) {
      const worth = eventWorth(event, me.position);
      if (worth) link.events.push({ event, tick, needed: worth === 2 });
    }
    link.bytes = Math.min(SAVED_BYTES, link.bytes + BYTES_PER_TICK);
    if (link.encoder.blocked) {
      link.events = link.events.filter((e) => e.needed || tick - e.tick <= COSMETIC_TICKS);
      if (link.events.length > MAX_WAITING_EVENTS) { link.events = []; link.resync = true; }
      return;
    }
    if (link.resync) { this.connect(slot, link.connection); this.welcome(slot); return; }

    const budget = Math.max(300, Math.min(MAX_PACKET, link.bytes) - OVERHEAD);
    const chosen: SimEvent[] = [], waiting: Link['events'] = [];
    let used = 0;
    for (const e of link.events) {
      const size = eventSize(e.event);
      if (used + size <= budget * (e.needed ? 0.8 : 0.5) || chosen.length === 0) { chosen.push(e.event); used += size; }
      else if (e.needed || tick - e.tick <= COSMETIC_TICKS) waiting.push(e);
    }
    link.events = waiting;
    const echo: Echo | null = link.echo && { stamp: link.echo.stamp, held: Math.round(now - link.echo.at) };
    link.echo = null;
    const data = link.encoder.encode(this.frame, {
      tolerance: link.interest.update(me, snapshot.soldiers, this.sim!.viewDistance), budget, events: chosen,
      ref: me.position.map((v) => (Number.isFinite(v) ? Math.round(v) : 0)), stamp: Math.round(now) & 0xffff, echo,
    });
    link.bytes -= data.length + OVERHEAD;
    this.stat.bytes += data.length + OVERHEAD;
    this.out.send(link.connection, data);
  }
}

/** Two frames in one tick, for hands and weapons: the newest, and no button press or shot direction lost. */
function fold(a: TimedInput, b: TimedInput): TimedInput {
  const pressed = a.buttons & EDGES;
  const shot = a.buttons & Button.fire && !(b.buttons & Button.fire);
  return { ...b, buttons: b.buttons | pressed, ...(shot ? { yaw: a.yaw, pitch: a.pitch, view: a.view } : {}) };
}
