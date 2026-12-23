# Hosting

One Node process serves the game, its packs and the co-op rooms. Friends need a browser and a link. There are no accounts.

```sh
npm ci
node tools/pack/build.mjs     # builds the game and its packs into dist/
npm run server                # http://localhost:8080
```

Run the build again after changing the game, then restart the server.

**Friends need an `https://` address.** On plain `http://`, browsers turn off WebGPU, local storage and offline play. `localhost` is the only exception. Pick one of the three ways below, or send friends the folder download, which runs on their own `localhost`.

## A Mac at home, with a tunnel

A tunnel gives you an https address without touching the router. Keep the server running in one window and the tunnel in another.

With [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) (no account needed, new address each time):

```sh
brew install cloudflared
TRUST_PROXY=1 HOST=127.0.0.1 PACK_MBPS=20 npm run server
cloudflared tunnel --url http://localhost:8080
```

With [Tailscale](https://tailscale.com/kb/1223/funnel) (free account, address stays the same):

```sh
HOST=127.0.0.1 PACK_MBPS=20 npm run server
tailscale funnel 8080
```

Send friends the https address the tunnel prints. Stop the Mac from sleeping while you play with `caffeinate -s`, on mains power.

`PACK_MBPS` limits what downloads may use, so a friend installing does not make the others lag. Set it to about half your upload speed. A battle needs about 1.3 Mbit/s of upload for four players.

## A small VPS

One room needs about a tenth of a fast core, but small servers are slower and share theirs. Take 2 cores and 2 GB of memory for two or three rooms. Pick a location near the players: distance is the delay they will feel.

Build on your own computer, because the packs are made from files that are not in the repository. Then copy it over:

```sh
rsync -a --exclude node_modules --exclude refs --exclude data --exclude .git ./ you@server:/opt/king-of-marcos/
```

On the server, with Node 22.18 or newer:

```sh
cd /opt/king-of-marcos && npm ci --omit=dev
sudo useradd --system --no-create-home marcos
sudo cp server/king-of-marcos.service /etc/systemd/system/
sudo systemctl enable --now king-of-marcos
journalctl -u king-of-marcos -f
```

The service listens on the machine itself only. Put [Caddy](https://caddyserver.com/docs/install) in front, which gets the https certificate by itself. This is the whole `/etc/caddy/Caddyfile`:

```
play.example.com {
	reverse_proxy localhost:8080
}
```

### Docker instead

```sh
docker build -f server/Dockerfile -t king-of-marcos .
docker run -d --restart unless-stopped --name marcos -p 127.0.0.1:8080:8080 -e TRUST_PROXY=1 king-of-marcos
```

## The folder download

```sh
node tools/pack/build.mjs --zip --tier medium
```

This makes `dist/king-of-marcos-medium.zip` with the game, its packs and a launcher for Mac, Windows and Linux. The server also offers it at `/king-of-marcos-medium.zip`. Friends unzip it and open the Play file. They can play alone, or paste your link into Join. The folder must come from the same version of the game as the server.

On the same home network this needs no tunnel: friends with the folder can join at `192.168.x.x:8080` with the room code.

## Joining

Whoever presses Play in co-op gets a five-letter code. The link `https://your-address/?join=CODE` goes straight to that room. People can join and leave at any time. After a dropped connection the game reconnects by itself, and the server keeps the player's place for two minutes.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 8080 | |
| `HOST` | 0.0.0.0 | `127.0.0.1` when a tunnel or proxy is in front |
| `MAX_ROOMS` | cores minus one, at most 8 | Each room has its own thread |
| `TRUST_PROXY` | off | `1` reads visitor addresses from the proxy. Only set it when a proxy is in front, because visitors could otherwise fake them |
| `MAX_PER_ADDRESS` | 12 | Connections from one address |
| `ALLOWED_ORIGINS` | any | Comma-separated sites that may connect. Setting it shuts out the folder download unless `http://localhost:47391` is listed |
| `PACK_MBPS` | no limit | Shared by all downloads |
| `ROOM_MEMORY_MB` | 1024 | A room that needs more is closed |
| `TLS_CERT`, `TLS_KEY` | none | Certificate files, to serve https without a proxy |

`/healthz` answers with the number of rooms and players.
