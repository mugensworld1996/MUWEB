import { bit } from './content.js';
export class Inputs {
    constructor(controls) { this.controls = controls; this.keys = new Set(); this.edges = new Set(); this.touch = 0; this.remote = new Map(); this.remoteEdges = new Map(); this.capture = null; window.addEventListener('keydown', e => { if (this.capture) {
        e.preventDefault();
        const cb = this.capture;
        this.capture = null;
        cb(e.code);
        return;
    } if (e.target?.matches('input,select,textarea'))
        return; if (Object.values(this.controls).some(x => Object.values(x).includes(e.code)))
        e.preventDefault(); if (!this.keys.has(e.code))
        this.edges.add(e.code); this.keys.add(e.code); }); window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden)
        this.clear(); }); }
    clear() { this.keys.clear(); this.edges.clear(); this.touch = 0; }
    setRemote(id, mask) { const old = this.remote.get(id) || 0; this.remoteEdges.set(id, (this.remoteEdges.get(id) || 0) | (mask & ~old)); this.remote.set(id, mask); }
    removeRemote(id) { this.remote.delete(id); this.remoteEdges.delete(id); }
    pads() { return Array.from(navigator.getGamepads?.() || []).filter(Boolean); }
    sample(source) { if (source === 'touch')
        return this.touch; if (source.startsWith('guest')) {
        const n = Number(source.slice(5)), m = (this.remote.get(n) || 0) | (this.remoteEdges.get(n) || 0);
        this.remoteEdges.delete(n);
        return m;
    } if (source.startsWith('key')) {
        let m = 0;
        for (const [k, v] of Object.entries(this.controls[source] || {})) {
            if (this.keys.has(v) || this.edges.has(v))
                m |= bit[k];
            this.edges.delete(v);
        }
        return m;
    } if (source.startsWith('pad')) {
        const p = this.pads()[Number(source.slice(3)) - 1];
        if (!p)
            return 0;
        const b = i => p.buttons[i]?.pressed;
        return (b(14) || p.axes[0] < -.4 ? 1 : 0) | (b(15) || p.axes[0] > .4 ? 2 : 0) | (b(12) || p.axes[1] < -.4 ? 4 : 0) | (b(13) || p.axes[1] > .4 ? 8 : 0) | (b(0) ? 16 : 0) | (b(1) ? 32 : 0) | (b(2) ? 64 : 0) | (b(3) ? 128 : 0);
    } return 0; }
}
export function touchUI(root, inputs, settings) { const pointers = new Map(); root.innerHTML = `<div class="touch-group dpad"><button data-bit="4">▲</button><button data-bit="1">◀</button><button data-bit="2">▶</button><button data-bit="8">▼</button></div><div class="touch-group attacks"><button data-bit="64">X</button><button data-bit="128">Y</button><button data-bit="16">A</button><button data-bit="32">B</button></div>`; const update = () => { inputs.touch = [...pointers.values()].reduce((a, b) => a | b, 0); root.querySelectorAll('button').forEach(b => b.classList.toggle('held', !!(inputs.touch & Number(b.dataset.bit)))); }; root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-bit]'); if (!b)
    return; e.preventDefault(); root.setPointerCapture(e.pointerId); pointers.set(e.pointerId, +b.dataset.bit); update(); }); root.addEventListener('pointermove', e => { if (!pointers.has(e.pointerId))
    return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bit]'); pointers.set(e.pointerId, b && root.contains(b) ? +b.dataset.bit : 0); update(); }); for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(event, e => { pointers.delete(e.pointerId); update(); }); root.style.setProperty('--left', settings.touchLeft + '%'); root.style.setProperty('--right', settings.touchRight + '%'); root.style.setProperty('--bottom', settings.touchBottom + '%'); }
