const api = async (op, body = {}) => { const r = await fetch('/api/' + op, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const d = await r.json(); if (!r.ok)
    throw Error(d.error || 'Error LAN'); return d; };
export async function capabilities() { try {
    const r = await fetch('/api/capabilities', { cache: 'no-store' });
    if (!r.ok)
        return null;
    const d = await r.json();
    return d.muwebHost === true ? d : null;
}
catch {
    return null;
} }
export class Lan {
    constructor(role, hooks) { this.role = role; this.hooks = hooks; this.peers = new Map(); this.pending = new Map(); this.closed = false; this.sequence = 0; this.lastMask = -1; this.lastInput = 0; this.lastPublish = 0; this.ping = new Map(); this.guestIds = new Set(); }
    async open(name = 'Jugador', key = '') { const d = await api(this.role === 'host' ? 'host' : 'join', { name, key }); this.id = d.id; this.token = d.token; this.addresses = d.addresses; this.stream = new EventSource(`/api/events?id=${this.id}&token=${this.token}`); this.stream.onmessage = e => { try {
        this.event(JSON.parse(e.data)).catch(err => this.hooks.notice?.(err.message));
    }
    catch { } }; this.stream.onerror = () => { this.hooks.notice?.('Conexión LAN interrumpida'); this.close(); }; window.addEventListener('pagehide', () => this.close(), { once: true }); this.heartbeat = setInterval(() => { this.relay('ping', { at: performance.now() }); }, 1500); return d; }
    async relay(type, body, to) { if (this.closed || !this.token)
        return; try {
        await api('relay', { id: this.id, token: this.token, to, type, body });
    }
    catch (err) {
        if (!this.closed)
            this.hooks.notice?.(err.message);
    } }
    async event(e) { if (this.closed)
        return; switch (e.type) {
        case 'joined':
            this.pending.delete(e.from);
            this.guestIds.add(e.from);
            this.hooks.join?.(e.from, e.body.name);
            if (this.role === 'host')
                await this.offer(e.from);
            break;
        case 'left':
            this.pending.delete(e.from);
            this.ping.delete(e.from);
            this.guestIds.delete(e.from);
            this.peers.get(e.from)?.pc.close();
            this.peers.delete(e.from);
            this.hooks.leave?.(e.from);
            break;
        case 'closed':
            this.hooks.notice?.('El host cerró la sala');
            this.close();
            break;
        case 'offer':
            if (typeof RTCPeerConnection === 'undefined')
                return;
            {
                const p = this.peer(e.from);
                await p.pc.setRemoteDescription(e.body);
                await p.pc.setLocalDescription(await p.pc.createAnswer());
                await this.ice(p.pc);
                await this.relay('answer', p.pc.localDescription, e.from);
            }
            break;
        case 'answer': {
            const p = this.peers.get(e.from);
            if (p)
                await p.pc.setRemoteDescription(e.body);
            break;
        }
        default: this.receive(e.from, e.type, e.body);
    } }
    peer(id) { if (this.peers.has(id))
        return this.peers.get(id); const pc = new RTCPeerConnection({ iceServers: [] }), p = { pc, control: null, view: null }; this.peers.set(id, p); const setup = ch => { if (ch.label === 'control')
        p.control = ch;
    else if (ch.label === 'view')
        p.view = ch;
    else
        return; ch.onmessage = e => { try {
        const d = JSON.parse(e.data);
        this.receive(id, d.type, d.body);
    }
    catch { } }; ch.onopen = () => this.hooks.notice?.('WebRTC directo · canal ' + ch.label); }; pc.ondatachannel = e => setup(e.channel); if (this.role === 'host') {
        setup(pc.createDataChannel('control', { ordered: true }));
        setup(pc.createDataChannel('view', { ordered: false, maxRetransmits: 0 }));
    } return p; }
    ice(pc) { return new Promise(resolve => { if (pc.iceGatheringState === 'complete')
        return resolve(); const done = () => { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', check); resolve(); }; const check = () => { if (pc.iceGatheringState === 'complete')
        done(); }; const t = setTimeout(done, 2200); pc.addEventListener('icegatheringstatechange', check); }); }
    async offer(id) { if (typeof RTCPeerConnection === 'undefined')
        return; try {
        const p = this.peer(id);
        await p.pc.setLocalDescription(await p.pc.createOffer());
        await this.ice(p.pc);
        await this.relay('offer', p.pc.localDescription, id);
    }
    catch {
        this.hooks.notice?.('WebRTC no disponible · transporte LAN HTTP/SSE');
    } }
    send(id, type, body, view = false) { const ch = this.peers.get(id)?.[view ? 'view' : 'control']; if (ch?.readyState === 'open') {
        if (ch.bufferedAmount < 64000)
            ch.send(JSON.stringify({ type, body }));
        return;
    } return this.relay(type, body, id); }
    receive(from, type, body) { if (this.role === 'host' && !this.guestIds.has(from) && type !== 'pong')
        return; if (type === 'input' && this.role === 'host' && Number.isInteger(body.mask) && body.mask >= 0 && body.mask <= 255) {
        const p = this.pending.get(from) || 0;
        if (body.seq > p) {
            this.pending.set(from, body.seq);
            this.hooks.input?.(from, body.mask);
        }
    } if (type === 'view' && this.role === 'guest' && from === 0)
        this.hooks.view?.(body); if (type === 'ping')
        this.send(from, 'pong', body); if (type === 'pong') {
        const ms = Math.max(0, Math.round(performance.now() - body.at));
        this.ping.set(from, ms);
        this.hooks.ping?.(from, ms);
    } }
    input(mask) { const now = performance.now(); if (mask === this.lastMask && now - this.lastInput < 350)
        return; this.lastMask = mask; this.lastInput = now; this.send(0, 'input', { seq: ++this.sequence, mask }); }
    publish(view, force = false) { const now = performance.now(); if (!force && now - this.lastPublish < 50)
        return; this.lastPublish = now; for (const id of this.guestIds)
        this.send(id, 'view', view, true); }
    close() { if (this.closed)
        return; this.closed = true; clearInterval(this.heartbeat); this.stream?.close(); for (const p of this.peers.values())
        p.pc.close(); if (this.token)
        navigator.sendBeacon('/api/leave', JSON.stringify({ id: this.id, token: this.token })); this.hooks.closed?.(); }
}
