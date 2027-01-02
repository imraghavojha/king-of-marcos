import { CAMPAIGN } from '../../../content/missions/index.ts';
import { TITLES } from '../../../content/missions/titles.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import { DIFFICULTIES, keep, save, standsAt } from '../core/save.ts';
import { lastRoom, parseInvite } from '../core/transport.ts';
import { codeField } from './code.ts';
import { dates, el, go, pages, pick } from './dom.ts';

interface Game { code: string; address: string; port: number; blocked?: string }
/** Where the app opens a game (server/lan.ts). */
const GAME_PORT = 43870;
const address = (game: Game) => `${game.address}:${game.port}`;
const url = (game: Game) => `ws://${address(game)}/ws`;
const join = (code: string, server: string) => go({ join: code, server });
export async function localGame<T>(path: 'host' | 'nearby' | 'continue'): Promise<T | null> {
  try {
    const response = await fetch('/friends/' + path, { headers: { 'x-kom': 'friends' }, cache: 'no-store' });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}

function choices<T extends string>(items: readonly T[], current: T, choose: (value: T) => void) {
  const row = el('div', 'row');
  for (const item of items) {
    const button = pick(item[0].toUpperCase() + item.slice(1), () => {
      choose(item);
      for (const other of row.children) {
        other.classList.toggle('on', other === button);
        other.setAttribute('aria-pressed', String(other === button));
      }
    }, item === current);
    row.append(button);
  }
  return row;
}

/** Whoever has opened the game takes it away from the others when he goes. */
export function closing(back: () => void, leave: () => void) {
  const no = pick('Back', back); no.dataset.back = '';
  return el('div', 'menu', el('p', '', 'This ends the game for your friends.'), no, pick('Close game', leave));
}

/** `typed`: he comes back from a code that did not work. */
export function friends(screen: HTMLElement, home: () => void, typed?: string | null) {
  const turn = pages(screen), show = (page: string, ...nodes: (Node | null)[]) => turn(page, el('div', 'menu', ...nodes));
  const who = () => choices(CHARACTERS, save.character, character => keep({ character }));
  const open = async (day?: string) => {
    const kept = await localGame<string>('continue');
    let chosen = day ?? standsAt();
    const begin = () => go({ host: chosen, lobby: '1' }), start = pick('Open my game', () => {
      if (!kept || !TITLES[kept]) return begin();
      show('lose', el('p', '', `You lose your checkpoint in ${TITLES[kept].place}.`), pick('Back', () => void open(chosen)), pick('Open my game', begin));
    });
    show('open', dates(CAMPAIGN.map((id) => ({ id, words: [TITLES[id].date, TITLES[id].place] })), chosen, (id) => { chosen = id; }, () => start), who(), choices(DIFFICULTIES, save.difficulty, difficulty => keep({ difficulty })),
      start, pick('Back', menu));
  };
  const browse = () => {
    const list = el('div', 'days', 'Looking for games nearby…');
    let games: Game[] = [], previous = '', wanted = '', since = 0;
    const code = codeField((text) => {
      const invite = parseInvite(text);
      if (!invite) return 'That code does not look right.';
      if (invite.url) {
        const url = new URL(invite.url);
        // An address without its port is one of ours: nobody runs this game on the port of web pages.
        if (!url.port && /^ws:/.test(invite.url)) url.port = String(GAME_PORT);
        return join(invite.code, url.href);
      }
      wanted = invite.code; since = Date.now();
      const found = games.find(g => g.code === wanted);
      if (found) return join(found.code, url(found));
      code.say('Looking for ' + wanted + '…', true);
    });
    code.input.oninput = () => { wanted = ''; };
    if (typed) { code.input.value = typed; typed = null; }
    show('join', list, code.node, who(), code.join, pick('Back', menu));
    const refresh = async () => {
      if (!list.isConnected) return;
      games = await localGame<Game[]>('nearby') ?? [];
      if (!list.isConnected) return;
      const found = games.find(g => g.code === wanted);
      if (found) return join(found.code, url(found));
      if (wanted && Date.now() - since > 6000) {
        code.say(`No game ${wanted} is open on this network. Each time a game is opened it has a new code. Friends elsewhere need the whole invite.`);
        wanted = '';
      }
      const key = JSON.stringify(games);
      if (previous !== key) {
        previous = key;
        list.replaceChildren(...games.map(g => pick(g.code + '   ' + address(g), () => join(g.code, url(g)))));
        if (!games.length) list.textContent = 'Looking for games nearby…';
      }
      setTimeout(refresh, 1000);
    };
    void refresh();
  };
  const menu = () => {
    const room = lastRoom();
    const resume = el('div'), rejoin = el('div');
    if (room) {
      // A host may have closed the entire app. Its old private port is not an invite.
      if (room.url === `ws://${location.host}/ws`) {
        void localGame<Game>('host').then(game => {
          if (game?.code === room.code) rejoin.append(pick('Rejoin ' + room.code, () => go({ join: room.code })));
        });
      } else rejoin.append(pick('Rejoin ' + room.code, () => join(room.code, room.url)));
    }
    void localGame<string>('continue').then(mission => {
      if (!mission || !CAMPAIGN.includes(mission)) return;
      resume.append(pick('Continue · ' + TITLES[mission].place, () => go({ host: mission, lobby: '1', continue: '1' })));
    });
    show('friends', rejoin, resume,
      pick('Open my game', () => void open()), pick('Join', browse), pick('Back', home));
  };
  if (typed) browse(); else menu();
}

export function firewallHelp(system: string, port: number) {
  if (system === 'darwin') return 'Your Mac is keeping friends out. Press Allow for King of Marcos Helper. In System Settings → Network → Firewall → Options, allow incoming connections for King of Marcos and its Helper. Also check Privacy & Security → Local Network.';
  if (system === 'win32') return 'Windows is keeping friends out. Open Windows Defender Firewall → Allow an app → Change settings. Check Private for King of Marcos on your home network.';
  return `Friends cannot reach this game. In your firewall, allow TCP port ${port} for play and UDP port 43871 for discovery on your home network.`;
}

/** `first`: nobody has come yet, and he is told how they do. */
export function invitation(code: string, first = true) {
  const target = new URLSearchParams(location.search).get('server');
  const server = target && new URL(target).host !== location.host ? target : null;
  const label = el('div', '', code);
  let link = server ? `${new URL(server).host} ${code}` : `${location.origin}/?join=${code}`;
  const far = el('div', 'far'), elsewhere = pick('Friends outside this network', () => { far.hidden = !far.hidden; elsewhere.setAttribute('aria-expanded', String(!far.hidden)); });
  far.hidden = true; elsewhere.setAttribute('aria-expanded', 'false');
  const explain = (here: string, port: number) => far.replaceChildren(
    el('p', '', `1. In your router’s port forwarding settings, forward TCP port ${port} to ${here} on the same port. Allow the game through this computer’s firewall.`),
    el('p', '', `2. Find your public IPv4 address on the router’s Internet or WAN page. Your friend chooses Join and types the following, replacing 203.0.113.7 with that address.`),
    el('strong', '', `203.0.113.7:${port} ${code}`),
    el('p', '', '3. If your provider shares one public address across homes, port forwarding may be unavailable. Friends on a private network you already share can use your address there instead.'),
    el('p', '', 'Share the address and code only with friends. Remove the forwarding rule when you finish.'));
  const copy = pick('Copy invite', () => {
    if (!navigator.clipboard) { label.textContent = link; return; }
    void navigator.clipboard.writeText(link).then(() => { copy.textContent = 'Copied'; }, () => { label.textContent = link; });
  });
  const near = el('div', 'near', 'Friends on this network: Play with friends, then Join. If this computer asks, allow connections.');
  const warning = el('div', 'host-warning');
  warning.role = 'status';
  warning.hidden = near.hidden = elsewhere.hidden = true;
  if (server) label.textContent = link;
  else {
    copy.disabled = true;
    let shown = '';
    const refresh = async () => {
      const game = await localGame<Game>('host');
      if (!label.isConnected || label.closest('[hidden]')) return;
      if (!game || game.code !== code) { copy.disabled = false; return; }
      if (shown !== JSON.stringify(game)) {
        shown = JSON.stringify(game);
        const offline = game.address.startsWith('127.');
        copy.disabled = !game.port || offline;
        link = address(game) + ' ' + code;
        label.textContent = !game.port ? 'Could not open a network port.' : code + '   ·   ' + address(game);
        warning.hidden = !game.blocked && !offline;
        warning.textContent = offline ? 'This address works only on this computer. Join a home network to invite friends.' : game.blocked ? firewallHelp(game.blocked, game.port) + ' This message clears when the connection works.' : '';
        elsewhere.hidden = !game.port; near.hidden = !game.port || !first;
        far.hidden = !game.port || elsewhere.getAttribute('aria-expanded') !== 'true';
        if (game.port) explain(game.address, game.port);
      }
      setTimeout(refresh, 1000);
    };
    void refresh();
  }
  return el('div', 'invite', label, warning, near, copy, elsewhere, far);
}

export function waitingRoom(ui: HTMLElement) {
  const screen = el('div', 'screen shade');
  screen.style.backgroundColor = '#10100f';
  let invite: HTMLElement | undefined, asking = false, left: HTMLElement | undefined;
  let latest = () => {};
  return {
    hide: () => screen.remove(),
    show(state: import('../core/net-protocol.ts').Lobby, send: (action: import('../core/net-protocol.ts').LobbyAction) => void) {
      latest = () => this.show(state, send);
      if (asking) return;
      const { roster, ready, playerId, code, mission } = state;
      const host = playerId === 0, me = roster.find(p => p.id === playerId)!;
      const allReady = roster.every(p => p.id === 0 || !p.connected || ready.includes(p.id));
      const seats = el('div', 'row seats');
      for (const character of CHARACTERS) {
        const player = roster.find(p => p.character === character);
        const status = !player ? '' : !player.connected ? 'Away' : !player.id ? 'Host' : ready.includes(player.id) ? 'Ready' : 'Choosing';
        const label = character[0].toUpperCase() + character.slice(1);
        const button = pick(label, () => { if (player !== me) send({ t: 'choose', character }); }, character === me.character);
        button.disabled = !!player && player !== me;
        const owner = player?.name && player.name !== label ? player.name + ' · ' : '';
        seats.append(el('div', '', button, el('div', '', owner + (player === me ? 'You · ' : '') + status)));
      }
      const ok = ready.includes(playerId);
      const action = host ? pick(allReady ? 'Start game' : 'Waiting for friends…', () => send({ t: 'begin' }))
        : pick(ok ? 'Cancel ready' : 'Ready', () => send({ t: 'ready', ready: !ok }));
      action.disabled = host && !allReady;
      const out = () => { send({ t: 'leave' }); location.search = ''; };
      // Escape and B: one step back. Whoever is ready is not any more, and after that he goes.
      const leave = pick(host ? 'Close game' : 'Leave', () => {
        if (!host || !roster.some((p) => p.id && p.connected)) return out();
        asking = true; const ask = closing(() => { asking = false; latest(); }, out);
        screen.replaceChildren(ask); ask.querySelector<HTMLElement>('.pick')!.focus();
      });
      const opener = roster.find((p) => p.id === 0), starts = ok && opener ? el('p', '', `${opener.name || opener.character[0].toUpperCase() + opener.character.slice(1)} starts the game.`) : null;
      if (!host && ok) action.dataset.back = ''; else leave.dataset.back = '';
      const title = TITLES[mission];
      const heading = el('h2', '', title ? title.date + '   ·   ' + title.place : mission);
      // Someone reading the port instructions should not lose their place when a friend clicks Ready.
      const scroll = screen.firstElementChild?.scrollTop ?? 0;
      const first = !screen.isConnected;
      invite ??= invitation(code);
      invite.classList.toggle('known', roster.length > 1);
      const was = document.activeElement instanceof HTMLElement && screen.contains(document.activeElement) ? document.activeElement : null, place = !was ? action : was.closest('.seats') ? 'seats' : invite.contains(was) ? was : was === left ? leave : action;
      left = leave;
      const menu = el('div', 'menu', heading, invite, seats, starts, action, leave);
      screen.replaceChildren(menu);
      if (first) ui.append(screen);
      menu.scrollTop = scroll;
      // The light stays where he had it, whoever comes, goes or is ready.
      const to = place === 'seats' ? seats.querySelector<HTMLElement>('.on') : place;
      to?.focus({ preventScroll: true });
      if (to === action && !invite.querySelector('[aria-expanded=true]')) action.scrollIntoView({ block: 'nearest' });
    },
  };
}
