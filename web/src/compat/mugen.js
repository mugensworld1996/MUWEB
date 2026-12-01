// Adaptador recuperado de MUWEB 0.1. Subconjunto CMD/AIR/CNS, no intérprete MUGEN completo.
var e = { left: 1, right: 2, up: 4, down: 8, a: 16, b: 32, x: 64, y: 128 }, t = e => e[0] + `,` + e[1], n = new Set([`F`, `B`, `U`, `D`, `a`, `b`, `x`, `y`]);
function r(e) { let t = e.split(`,`).map(e => e.trim().split(`+`).map(e => e.trim())); for (let e of t)
    for (let t of e)
        if (!n.has(t.replace(/^\//, ``)))
            throw Error(`CMD: entrada sin soporte «` + t + `»`); return t; }
function i(t, n) { switch (t) {
    case `F`: return n.facing === 1 ? e.right : e.left;
    case `B`: return n.facing === 1 ? e.left : e.right;
    case `U`: return e.up;
    case `D`: return e.down;
    case `a`: return e.a;
    case `b`: return e.b;
    case `x`: return e.x;
    case `y`: return e.y;
    default: throw Error(`Token CMD desconocido: ` + t);
} }
function a(t, n, r, a) { let o = r & ~t.input; t.input = r; let s = n => n & ~(e.left | e.right) | (n & i(`F`, t) ? e.right : 0) | (n & i(`B`, t) ? e.left : 0), c = t.history; c.push({ held: s(r), pressed: s(o) }), c.length > 60 && c.shift(); for (let r of n) {
    let n = c.length - 1, o = Math.max(0, c.length - r.time), s = !0;
    for (let a = r.steps.length - 1; a >= 0; a--) {
        let l = r.steps[a], u = () => l.every(r => { let a = r.startsWith(`/`), o = a ? r.slice(1) : r, s = o === `F` ? e.right : o === `B` ? e.left : i(o, t); return !!(c[n][a ? `held` : `pressed`] & s); });
        if (a !== r.steps.length - 1)
            for (; n >= o && !u();)
                n--;
        if (n < o || !u()) {
            s = !1;
            break;
        }
        n--;
    }
    s && (t.until[r.name] = a + r.buffer - 1);
} }
function o(e, t) { if (!e || typeof e != `object` || Array.isArray(e))
    throw Error(t + `: se esperaba un objeto`); return e; }
function s(e, t) { if (!Array.isArray(e))
    throw Error(t + `: se esperaba una lista`); return e; }
function c(e, t) { if (typeof e != `string` || !e.length)
    throw Error(t + `: se esperaba texto`); return e; }
function l(e, t, n = -1e6, r = 1e6) { if (typeof e != `number` || !Number.isSafeInteger(e) || e < n || e > r)
    throw Error(t + `: entero fuera de rango`); return e; }
function u(e, t) { if (typeof e != `boolean`)
    throw Error(t + `: se esperaba true o false`); return e; }
function d(e, t) { if (typeof e != `number` || !Number.isFinite(e) || Math.abs(e) > 1e6)
    throw Error(t + `: número inválido`); return e; }
function f(e, t) { let n = s(e, t); if (n.length !== 2)
    throw Error(t + `: se esperaban dos componentes`); return [l(n[0], t), l(n[1], t)]; }
function p(e, t, n) { for (let r of Object.keys(e))
    if (!t.includes(r))
        throw Error(n + `: parámetro sin soporte «` + r + `»`); }
function m(e, t, n) { if (!t.includes(e))
    throw Error(n + `: se esperaba ` + t.join(`/`)); return e; }
function h(e, t) { let n = c(t, e); if (!n.split(`/`).every(e => /^[\w.-]+$/.test(e) && e !== `.` && e !== `..`))
    throw Error(e + `: ruta de contenido inválida «` + n + `»`); return e.substring(0, e.lastIndexOf(`/`) + 1) + n; }
function g(e, t, n) { switch (t) {
    case `=`: return e === n;
    case `!=`: return e !== n;
    case `>`: return e > n;
    case `>=`: return e >= n;
    case `<`: return e < n;
    case `<=`: return e <= n;
    default: throw Error(`Comparador desconocido ` + t);
} }
function _(e, t, n) { let r = c(e, n).trim(); if (r === `1`)
    return () => !0; if (r === `0`)
    return () => !1; if (/^hitover$/i.test(r))
    return e => e.age >= e.stun; if (/^!?ctrl$/i.test(r))
    return e => r[0] === `!` ? !e.ctrl : e.ctrl; let i = /^command\s*(!=|=)\s*"([^"]+)"$/i.exec(r); if (i) {
    let [, e, t] = i;
    return (n, r) => (n.until[t] ?? -1) >= r == (e === `=`);
} if (i = /^(statetype|movetype)\s*(!=|=)\s*([SCAIH])$/i.exec(r), i) {
    let [, e, t, n] = i;
    return r => (e.toLowerCase() === `statetype` ? r.stateType : r.moveType) === n.toUpperCase() == (t === `=`);
} if (i = /^(time|stateno|life|power|pos y|vel y|var\(\d+\)|animelem|animtime)\s*(>=|<=|!=|=|<|>)\s*(-?\d+)$/i.exec(r), i) {
    let [, e, r, a] = i, o = e.toLowerCase(), s = Number(a), c = { time: `age`, stateno: `state`, life: `life`, power: `power`, "pos y": `y`, "vel y": `vy` };
    if (o in c)
        return e => g(e[c[o]], r, s);
    if (o.startsWith(`var`)) {
        let e = l(Number(o.slice(4, -1)), n, 0, 59);
        return t => g(t.vars[e], r, s);
    }
    if (o === `animelem` && (r !== `=` || s < 1))
        throw Error(n + `: AnimElem admite = n, con n positivo`);
    return e => { let n = t.get(e.anim).frames; if (o === `animtime`) {
        let t = n.some(e => e.time === -1) ? 1 / 0 : n.reduce((e, t) => e + t.time, 0);
        return g(e.animAge - t, r, s);
    } return s <= n.length && e.animAge === n.slice(0, s - 1).reduce((e, t) => e + t.time, 0); };
} throw Error(n + `: trigger sin soporte «` + r + `»`); }
function v(e, t, n) { let r = o(e, n), i = c(r.type, n), a = Object.keys(r).filter(e => e === `triggerall` || /^trigger[1-9]\d*$/.test(e)), d = e => (Array.isArray(r[e]) ? s(r[e], n) : [r[e]]).map(e => _(e, t, n)), m = `triggerall` in r ? d(`triggerall`) : [], h = a.filter(e => e !== `triggerall`).map(d); if (!h.length || h.some(e => !e.length))
    throw Error(n + `: falta un grupo triggerN`); let g, v = []; switch (i) {
    case `ChangeState`:
    case `ChangeAnim`:
    case `LifeSet`:
    case `LifeAdd`:
    case `PowerSet`:
    case `PowerAdd`:
        v = [`value`], g = { type: i, value: l(r.value, n) };
        break;
    case `CtrlSet`:
        v = [`value`], g = { type: i, value: u(r.value, n) };
        break;
    case `PlaySnd`:
        v = [`value`], g = { type: i, value: f(r.value, n) };
        break;
    case `VelSet`:
    case `VelAdd`:
    case `PosSet`:
    case `PosAdd`:
        if (v = [`x`, `y`], r.x === void 0 && r.y === void 0)
            throw Error(n + `: faltan x o y`);
        g = { type: i, x: r.x === void 0 ? void 0 : l(r.x, n), y: r.y === void 0 ? void 0 : l(r.y, n) };
        break;
    case `VarSet`:
    case `VarAdd`:
        v = [`v`, `value`], g = { type: i, v: l(r.v, n, 0, 59), value: l(r.value, n) };
        break;
    case `HitDef`: {
        v = [`damage`, `pausetime`, `ground.hittime`];
        let e = typeof r.damage == `number` ? [l(r.damage, n, 0), 0] : f(r.damage, n);
        if (e.some(e => e < 0))
            throw Error(n + `: damage debe ser positivo`);
        let t = f(r.pausetime ?? [0, 0], n);
        if (t.some(e => e < 0))
            throw Error(n + `: pausetime negativo`);
        g = { type: i, damage: e, pause: t, stun: l(r[`ground.hittime`] ?? 11, n, 0, 600) };
        break;
    }
    case `Turn`:
    case `Null`:
        g = { type: i };
        break;
    default: throw Error(n + `: controlador sin soporte «` + i + `»`);
} return p(r, [`type`, ...a, ...v], n), { effect: g, test: (e, t) => m.every(n => n(e, t)) && h.some(n => n.every(n => n(e, t))) }; }
function y(e, t) { return s(e, t).map(e => { let n = s(e, t); if (n.length !== 4)
    throw Error(t + `: Clsn necesita cuatro coordenadas`); let [r, i, a, o] = n.map(e => l(e, t)); return [Math.min(r, a), Math.min(i, o), Math.max(r, a), Math.max(i, o)]; }); }
function b(e, t, n, r) { if (e.has(t))
    throw Error(r + `: identificador duplicado ` + t); e.set(t, n); }
async function x(e, n) { let i = o(await e(n), n), a = o(i.files, n), g = async (t) => e(h(n, t)), [_, x, S, C, w, T] = await Promise.all([g(a.sprite), g(a.anim), g(a.cmd), g(a.cns), g(a.sound), Promise.all(s(a.st, n).map(async (e) => ({ path: h(n, e), data: await g(e) })))]), E = new Map, D = h(n, a.sound); for (let e of s(w, D)) {
    let n = o(e, D), r = t([l(n.group, D), l(n.element, D)]);
    if (E.has(r))
        throw Error(D + `: sonido duplicado ` + r);
    E.set(r, h(D, n.file));
} let O = new Map, k = o(_, n); for (let e of s(k.groups, n)) {
    let r = o(e, n), i = l(r.group, n);
    for (let e of s(r.elements, n)) {
        let r = o(e, n), s = l(r.element, n), c = t([i, s]);
        if (O.has(c))
            throw Error(n + `: sprite duplicado ` + c);
        O.set(c, { group: i, element: s, axis: f(r.axis, n), path: h(h(n, a.sprite), r.file) });
    }
} let A = new Map; for (let [e, r] of Object.entries(o(x, n))) {
    let i = h(n, a.anim) + ` · Action ` + e, c = o(r, i), u = s(c.frames, i).map(e => { let n = o(e, i); p(n, [`sprite`, `time`, `offset`, `clsn1`, `clsn2`], i); let r = f(n.sprite, i), a = l(n.time, i, -1); if (a === 0 || !O.has(t(r)))
        throw Error(i + `: tiempo o referencia de sprite inválidos`); return { sprite: r, time: a, offset: f(n.offset, i), clsn1: y(n.clsn1, i), clsn2: y(n.clsn2, i) }; });
    if (!u.length)
        throw Error(i + `: animación vacía`);
    b(A, l(Number(e), i), { frames: u, loopstart: l(c.loopstart, i, 0, u.length - 1) }, i);
} let j = s(S, n).map(e => { let t = o(e, n); return { name: c(t.name, n), steps: r(c(t.command, n)), time: l(t.time, n, 1, 60), buffer: l(t[`buffer.time`], n, 1, 60) }; }), M = [], N = new Map; for (let { data: e, path: t } of T) {
    let n = o(e, t), r = (e, t) => s(e, t).map((e, n) => v(e, A, t + ` #` + (n + 1)));
    M.push(...r(n.global, t + ` · State -1`));
    for (let e of s(n.states, t)) {
        let n = o(e, t), i = l(n.statedef, t), a = t + ` · State ` + i;
        p(n, [`statedef`, `type`, `movetype`, `physics`, `anim`, `ctrl`, `velset`, `controllers`], a);
        let c = l(n.anim, a);
        if (!A.has(c))
            throw Error(a + `: no existe Action ` + c);
        let f = n.velset === void 0 ? void 0 : s(n.velset, a);
        if (f && f.length !== 2)
            throw Error(a + `: velset necesita dos componentes`);
        b(N, i, { id: i, anim: c, type: m(n.type, [`S`, `C`, `A`], t), movetype: m(n.movetype, [`I`, `A`, `H`], t), physics: m(n.physics, [`S`, `C`, `A`, `N`], t), ctrl: u(n.ctrl, t), velset: f ? [d(f[0], t), d(f[1], t)] : void 0, controllers: r(n.controllers, a) }, t);
    }
} for (let e of [0, 5e3, 5110])
    if (!N.has(e))
        throw Error(n + `: falta el estado común ` + e); for (let { effect: e } of [...M, ...[...N.values()].flatMap(e => e.controllers)]) {
    if (e.type === `ChangeState` && !N.has(e.value) || e.type === `ChangeAnim` && !A.has(e.value))
        throw Error(n + `: referencia inválida en ` + e.type + ` ` + e.value);
    if (e.type === `PlaySnd` && !E.has(t(e.value)))
        throw Error(D + `: muestra ausente ` + e.value.join(`,`));
} let P = s(k.palettes ?? [{}], n).map(e => { let t = Object.entries(o(e, n)); if (t.some(([e, t]) => !/^#[\da-f]{6}$/i.test(e) || typeof t != `string` || !/^#[\da-f]{6}$/i.test(t)))
    throw Error(n + `: paleta inválida`); return Object.fromEntries(t); }), F = o(C, n); return { name: c(i.name, n), sprites: O, actions: A, commands: j, sounds: E, states: N, globals: M, palettes: P, life: l(F.life, n, 1), power: l(F.power, n, 1), gravity: d(F.gravity, n) }; }
function T(e, t) { let n = e.frames; for (let e of n) {
    if (e.time === -1 || t < e.time)
        return e;
    t -= e.time;
} let r = n.slice(e.loopstart), i = r.reduce((e, t) => e + t.time, 0); t %= i; for (let e of r) {
    if (t < e.time)
        return e;
    t -= e.time;
} return n[n.length - 1]; }
function E(e, t) { let [n, r, i, a] = t, o = e.x + e.facing * n, s = e.x + e.facing * i; return [Math.min(o, s), e.y + r, Math.max(o, s), e.y + a]; }
function D(e, t) { return e[0] <= t[2] && e[2] >= t[0] && e[1] <= t[3] && e[3] >= t[1]; }
var O = (e, t, n) => Math.max(t, Math.min(n, e)), k = e => Math.round(e * 256) / 256;
function A(e, t, n) { let r = n.states.get(t); e.state = t, e.age = 0, e.anim = r.anim, e.animAge = 0, e.ctrl = r.ctrl, e.hit = null, e.stateType = r.type, e.moveType = r.movetype, r.velset && ([e.vx, e.vy] = r.velset); }
function M(e, t) { e.soundEvents.push({ id: ++e.soundSequence, clip: t }), e.soundEvents.length > 16 && e.soundEvents.shift(); }
function N(e, t, n, r) { for (let i of e) {
    if (!i.test(t, n.tick))
        continue;
    let e = i.effect;
    switch (e.type) {
        case `ChangeState`: return A(t, e.value, r.char), !0;
        case `ChangeAnim`:
            t.anim = e.value, t.animAge = 0;
            break;
        case `CtrlSet`:
            t.ctrl = e.value;
            break;
        case `VelSet`:
            t.vx = e.x ?? t.vx, t.vy = e.y ?? t.vy;
            break;
        case `VelAdd`:
            t.vx += e.x ?? 0, t.vy += e.y ?? 0;
            break;
        case `PosSet`:
            t.x = e.x === void 0 ? t.x : r.stage.width / 2 + e.x, t.y = e.y ?? t.y;
            break;
        case `PosAdd`:
            t.x += (e.x ?? 0) * t.facing, t.y += e.y ?? 0;
            break;
        case `Turn`:
            t.facing = t.facing === 1 ? -1 : 1;
            break;
        case `LifeSet`:
            t.life = O(e.value, 0, r.char.life);
            break;
        case `LifeAdd`:
            t.life = O(t.life + e.value, 0, r.char.life);
            break;
        case `PowerSet`:
            t.power = O(e.value, 0, r.char.power);
            break;
        case `PowerAdd`:
            t.power = O(t.power + e.value, 0, r.char.power);
            break;
        case `VarSet`:
            t.vars[e.v] = e.value;
            break;
        case `VarAdd`:
            t.vars[e.v] += e.value;
            break;
        case `HitDef`:
            t.hit = { damage: e.damage, pause: e.pause, stun: e.stun, targets: [] };
            break;
        case `Null`: break;
        case `PlaySnd`:
            M(n, r.char.sounds.get(e.value.join(`,`)));
            break;
    }
} return !1; }
export { x as loadMigrated, T as frameAt, E as worldBox, D as overlap, A as enterState, a as readCommands, N as applyControllers };
