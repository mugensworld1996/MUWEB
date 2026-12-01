import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
const root = fileURLToPath(new URL('../web/', import.meta.url)), token = () => randomBytes(24).toString('hex');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg' };
export async function startHost({ port = 8080, bind = '0.0.0.0' } = {}) {
    const members = new Map();
    const hostKey = token();
    let server;
    const addresses = () => Object.values(os.networkInterfaces()).flat().filter(x => x?.family === 'IPv4' && !x.internal).map(x => `http://${x.address}:${server.address().port}`);
    const local = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const auth = (id, t) => { const m = members.get(+id); return m && m.token === t ? m : null; };
    const send = (id, msg) => { const m = members.get(id); if (!m)
        return; if (m.stream && !m.stream.destroyed) {
        if (m.stream.writableLength < 128000)
            m.stream.write(`data: ${JSON.stringify(msg)}\n\n`);
    }
    else if (msg.type !== 'view' && m.pending.length < 60)
        m.pending.push(msg); };
    function leave(id) { const m = members.get(id); if (!m)
        return; members.delete(id); clearTimeout(m.timer); m.stream?.end(); if (id === 0) {
        for (const g of [...members.keys()]) {
            send(g, { type: 'closed', from: 0 });
            const x = members.get(g);
            clearTimeout(x.timer);
            x.stream?.end();
            members.delete(g);
        }
    }
    else
        send(0, { type: 'left', from: id, body: {} }); }
    const reply = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    const body = async (req) => { let n = 0, parts = []; for await (const c of req) {
        n += c.length;
        if (n > 98304)
            throw Error('Tamaño inválido');
        parts.push(c);
    } return JSON.parse(Buffer.concat(parts).toString() || '{}'); };
    server = http.createServer(async (req, res) => { try {
        const url = new URL(req.url, 'http://localhost'), p = url.pathname;
        if (p.startsWith('/api/')) {
            if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
                return reply(res, 403, { error: 'Origen no permitido' });
            if (p === '/api/capabilities' && req.method === 'GET')
                return reply(res, 200, { muwebHost: true, hostKey: local(req) ? hostKey : undefined, addresses: addresses() });
            if (p === '/api/events' && req.method === 'GET') {
                const m = auth(url.searchParams.get('id'), url.searchParams.get('token'));
                if (!m)
                    return reply(res, 403, { error: 'Sesión inválida' });
                clearTimeout(m.timer);
                m.stream?.end();
                res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
                res.write(': connected\n\n');
                m.stream = res;
                for (const e of m.pending)
                    send(m.id, e);
                m.pending = [];
                const heart = setInterval(() => { if (!res.destroyed)
                    res.write(': heartbeat\n\n'); }, 10000);
                res.on('close', () => { clearInterval(heart); if (m.stream === res) {
                    m.stream = null;
                    m.timer = setTimeout(() => leave(m.id), 2500);
                } });
                return;
            }
            if (req.method !== 'POST')
                return reply(res, 405, { error: 'Método no permitido' });
            const d = await body(req);
            if (p === '/api/host' || p === '/api/join') {
                let id = 0;
                if (p.endsWith('host')) {
                    if (!local(req) || d.key !== hostKey)
                        return reply(res, 403, { error: 'Host solo en PC local' });
                    if (members.has(0))
                        return reply(res, 409, { error: 'Ya existe un host' });
                }
                else {
                    if (!members.has(0))
                        return reply(res, 409, { error: 'El host no está habilitado' });
                    for (let i = 1; i < 8; i++)
                        if (!members.has(i)) {
                            id = i;
                            break;
                        }
                    if (!id)
                        return reply(res, 409, { error: 'Sala llena' });
                }
                const m = { id, token: token(), pending: [], stream: null, name: String(d.name || 'Invitado').slice(0, 20) };
                members.set(id, m);
                m.timer = setTimeout(() => { if (!m.stream)
                    leave(id); }, 10000);
                if (id)
                    send(0, { type: 'joined', from: id, body: { name: m.name } });
                return reply(res, 200, { id, token: m.token, addresses: addresses() });
            }
            const m = auth(d.id, d.token);
            if (!m)
                return reply(res, 403, { error: 'Sesión inválida' });
            if (p === '/api/leave') {
                leave(m.id);
                return reply(res, 200, { ok: true });
            }
            if (p === '/api/relay') {
                const allowed = m.id === 0 ? ['offer', 'view', 'ping', 'pong'] : ['answer', 'input', 'ping', 'pong'];
                if (!allowed.includes(d.type))
                    return reply(res, 403, { error: 'Mensaje no permitido' });
                const targets = m.id === 0 ? (d.to === undefined ? [...members.keys()].filter(i => i !== 0) : [+d.to].filter(i => i !== 0)) : [0];
                for (const id of targets)
                    send(id, { type: d.type, from: m.id, body: d.body });
                return reply(res, 200, { ok: true });
            }
            return reply(res, 404, { error: 'Ruta no encontrada' });
        }
        if (!['GET', 'HEAD'].includes(req.method)) {
            res.writeHead(405);
            return res.end();
        }
        const requested = decodeURIComponent(p === '/' ? '/index.html' : p), target = path.resolve(root, '.' + requested);
        if (!target.startsWith(path.resolve(root) + path.sep)) {
            res.writeHead(403);
            return res.end();
        }
        const st = await stat(target).catch(() => null);
        if (!st?.isFile()) {
            res.writeHead(404);
            return res.end('Archivo no encontrado');
        }
        const bytes = await readFile(target);
        res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Content-Length': bytes.length, 'X-Content-Type-Options': 'nosniff' });
        res.end(req.method === 'HEAD' ? undefined : bytes);
    }
    catch (e) {
        if (!res.headersSent)
            reply(res, 400, { error: 'Solicitud inválida' });
        else
            res.end();
    } });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, bind, resolve); });
    return { server, port: server.address().port, addresses: addresses(), close: () => { for (const id of [...members.keys()])
            leave(id); server.close(); } };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const h = await startHost({ port: Number(process.env.PORT || 8080) });
    console.log(`MUWEB Host: http://127.0.0.1:${h.port}`);
    for (const a of h.addresses)
        console.log('Invitados: ' + a + '/guest.html');
    process.on('SIGINT', () => { h.close(); process.exit(); });
}
