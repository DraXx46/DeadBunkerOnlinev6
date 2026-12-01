/* Servidor local para testar o cooperativo: serve o jogo (BunkerDosMortos) e o /ws com a MESMA lógica do servidor online
   (worker/src/index.js, que roda na Cloudflare). Precisa do pacote ws:
     mkdir -p /tmp/coopws && cd /tmp/coopws && npm init -y && npm install ws@8.18.0
     NODE_PATH=/tmp/coopws/node_modules node tests/dev/coop_server.mjs [pasta do jogo] [porta]
   O jogo aberto em http://127.0.0.1:<porta>/index.html conecta sozinho no /ws local (SERVER_WSS usa o host da página). */
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '..', '..');
const ROOT = path.resolve(process.argv[2] || path.join(repo, 'BunkerDosMortos')), PORT = +(process.argv[3] || 8810);
const req = createRequire(path.join(process.env.NODE_PATH || process.cwd(), 'x.js')); const { WebSocketServer } = req('ws');
/* cópia do servidor com as funções internas exportadas */
const src = fs.readFileSync(path.join(repo, 'worker', 'src', 'index.js'), 'utf8') + '\nexport { onMessage, removeClient, clients, pickTick };\n';
const tmp = path.join(os.tmpdir(), 'bunker_lobby_' + process.pid + '.mjs'); fs.writeFileSync(tmp, src); const L = await import(pathToFileURL(tmp).href);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((rq, res) => { let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(d); }); });
const wss = new WebSocketServer({ server: srv, path: '/ws' }); setInterval(L.pickTick, 250);
wss.on('connection', ws => { const client = { id: crypto.randomUUID(), ws, name: 'Sobrevivente', roomCode: null, presence: null, ready: false, role: 'player', messageWindow: Date.now(), messageCount: 0 };
  L.clients.set(client.id, client); ws.send(JSON.stringify({ type: 'welcome', id: client.id }));
  let q = Promise.resolve(); ws.on('message', (data, bin) => { const s = bin ? data : data.toString(); q = q.then(() => L.onMessage(client, ws, s)).catch(e => console.log('erro', e)); });
  let gone = false; const bye = () => { if (gone) return; gone = true; L.removeClient(client, 'disconnect'); }; ws.on('close', bye); ws.on('error', bye); });
srv.listen(PORT, '127.0.0.1', () => console.log('servidor local na porta', PORT));
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) {} });
