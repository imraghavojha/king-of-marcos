import { CAMPAIGN } from '../../../content/missions/index.ts';
import { TITLES } from '../../../content/missions/titles.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import { DIFFICULTIES, keep, save } from '../core/save.ts';
import { lastRoom, parseInvite } from '../core/transport.ts';
import { el, pick } from './dom.ts';

interface Game { code: string; address: string; port: number; blocked?: string }
/** Where the app opens a game (server/lan.ts). */
const GAME_PORT = 43870;
const address = (game: Game) => `${game.address}:${game.port}`;
const url = (game: Game) => `ws://${address(game)}/ws`;
const go = (query: Record<string, string>) => { location.search = new URLSearchParams(query).toString(); };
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

export function friends(screen: HTMLElement, home: () => void) {
  const show = (...nodes: (Node | null)[]) => {
    screen.replaceChildren(el('div', 'menu', ...nodes));
    screen.querySelector<HTMLElement>('input, .pick')?.focus({ preventScroll: true });
  };
  const who = () => choices(CHARACTERS, save.character, character => keep({ character }));
  const open = () => {
    const list = el('div', 'days');
    let chosen = CAMPAIGN.findLast(id => save.done.includes(id)) ?? CAMPAIGN[0];
    if (save.done.includes(chosen)) chosen = CAMPAIGN[CAMPAIGN.indexOf(chosen) + 1] ?? chosen;
    for (const id of CAMPAIGN) {
      const button = pick('', () => {
        chosen = id;
        for (const other of list.children) {
          other.classList.toggle('on', other === button);
          other.setAttribute('aria-pressed', String(other === button));
        }
      }, chosen === id);
      button.append(el('span', '', TITLES[id].date), el('span', '', TITLES[id].place));
      list.append(button);
    }
    show(list, who(), choices(DIFFICULTIES, save.difficulty, difficulty => keep({ difficulty })),
      pick('Open my game', () => go({ host: chosen, lobby: '1' })), pick('Back', menu));
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
  const browse = () => {
    const list = el('div', 'days', 'Looking for games nearby…');
    const input = el('input'), warning = el('div');
    Object.assign(input, { type: 'text', maxLength: 200, spellcheck: false, autocomplete: 'off', ariaLabel: 'Code or address and code', placeholder: 'Room code' });
    warning.role = 'alert';
    let games: Game[] = [], previous = '', wanted = '', since = 0;
    const enter = () => {
      const invite = parseInvite(input.value);
      if (!invite) { warning.textContent = 'Enter five letters or digits, or the address followed by the code.'; return; }
      if (invite.url) {
        const url = new URL(invite.url);
        // An address without its port is one of ours: nobody runs this game on the port of web pages.
        if (!url.port && /^ws:/.test(invite.url)) url.port = String(GAME_PORT);
        return join(invite.code, url.href);
      }
      wanted = invite.code; since = Date.now();
      const found = games.find(g => g.code === wanted);
      if (found) return join(found.code, url(found));
      warning.textContent = 'Looking for ' + wanted + '…';
    };
    input.oninput = () => { wanted = ''; warning.textContent = ''; };
    input.onkeydown = e => { if (e.key === 'Enter') enter(); };
    show(list, el('div', '', 'Enter a code or an address and code, e.g. 192.168.1.8:45000 ABCDE'), input, warning, who(), pick('Join', enter), pick('Back', menu));
    const refresh = async () => {
      if (!list.isConnected) return;
      games = await localGame<Game[]>('nearby') ?? [];
      if (!list.isConnected) return;
      const found = games.find(g => g.code === wanted);
      if (found) return join(found.code, url(found));
      if (wanted && Date.now() - since > 6000) {
        warning.textContent = `No game with the code ${wanted} on this network. Check the letters, or enter the address on the host’s screen and then the code.`;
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
    show(rejoin, resume,
      pick('Open my game', open), pick('Join', browse), pick('Back', home));
  };
  menu();
}

export function firewallHelp(system: string, port: number) {
  if (system === 'darwin') return 'Your Mac is keeping friends out. Press Allow for King of Marcos Helper. In System Settings → Network → Firewall → Options, allow incoming connections for King of Marcos and its Helper. Also check Privacy & Security → Local Network.';
  if (system === 'win32') return 'Windows is keeping friends out. Open Windows Defender Firewall → Allow an app → Change settings. Check Private for King of Marcos on your home network.';
  return `Friends cannot reach this game. In your firewall, allow TCP port ${port} for play and UDP port 43871 for discovery on your home network.`;
}

export function invitation(code: string) {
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
  const near = el('div', '', 'Friends on this network choose Play with friends, then Join. Press Allow if asked about incoming connections or local network access.');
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
        near.hidden = elsewhere.hidden = !game.port;
        far.hidden = !game.port || elsewhere.getAttribute('aria-expanded') !== 'true';
        if (game.port) explain(game.address, game.port);
      }
      setTimeout(refresh, 1000);
    };
    void refresh();
  }
  return el('div', '', label, warning, near, copy, elsewhere, far);
}

export function waitingRoom(ui: HTMLElement) {
  const screen = el('div', 'screen shade');
  screen.style.backgroundColor = '#10100f';
  let invite: HTMLElement | undefined;
  return {
    hide: () => screen.remove(),
    show(state: import('../core/net-protocol.ts').Lobby, send: (action: import('../core/net-protocol.ts').LobbyAction) => void) {
      const { roster, ready, playerId, code, mission } = state;
      const host = playerId === 0, me = roster.find(p => p.id === playerId)!;
      const allReady = roster.every(p => p.id === 0 || !p.connected || ready.includes(p.id));
      const seats = el('div', 'row');
      for (const character of CHARACTERS) {
        const player = roster.find(p => p.character === character);
        const status = !player ? '' : !player.connected ? 'Away' : !player.id ? 'Host' : ready.includes(player.id) ? 'Ready' : 'Choosing';
        const label = character[0].toUpperCase() + character.slice(1);
        const button = pick(label, () => send({ t: 'choose', character }), character === me.character);
        button.disabled = !!player;
        const owner = player && player.name !== label ? player.name + ' · ' : '';
        seats.append(el('div', '', button, el('div', '', owner + (player === me ? 'You · ' : '') + status)));
      }
      const ok = ready.includes(playerId);
      const action = host ? pick(allReady ? 'Start game' : 'Waiting for friends…', () => send({ t: 'begin' }))
        : pick(ok ? 'Cancel ready' : 'Ready', () => send({ t: 'ready', ready: !ok }));
      action.disabled = host && !allReady;
      const leave = pick(host ? 'Close game' : 'Leave', () => { send({ t: 'leave' }); location.search = ''; });
      const title = TITLES[mission];
      const heading = el('h2', '', title ? title.date + '   ·   ' + title.place : mission);
      // Someone reading the port instructions should not lose their place when a friend clicks Ready.
      const scroll = screen.firstElementChild?.scrollTop ?? 0;
      const first = !screen.isConnected;
      invite ??= invitation(code);
      const menu = el('div', 'menu', heading, invite, seats, action, leave);
      screen.replaceChildren(menu);
      if (first) ui.append(screen);
      menu.scrollTop = scroll;
      if (!action.disabled && (first || !invite.querySelector('[aria-expanded=true]'))) action.focus({ preventScroll: true });
    },
  };
}
