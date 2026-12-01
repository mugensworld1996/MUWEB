import { bit } from './content.js';
import { frameAt, worldBox, overlap, enterState, readCommands, applyControllers } from '../compat/mugen.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = x => Math.round(x * 256) / 256;
const moveKey = m => m & bit.y ? 'y' : m & bit.b ? 'b' : m & bit.x ? 'x' : m & bit.a ? 'a' : null;
export const EVENTS = ['Battle Royale', 'Survival', 'Royal Rumble', 'Torneo', 'Training', 'Watch'];
export class Match {
    constructor(spec, characters, stage, settings) { this.spec = spec; this.characters = characters; this.stage = stage; this.settings = settings; this.tick = 0; this.timeLeft = (spec.event === 'Training' || spec.event === 'Watch' ? 999 : settings.roundSeconds) * 60; this.winner = null; this.paused = false; this.sounds = []; this.soundSequence = 0; this.fighters = []; this.phase = 1; this.queue = []; this.message = '¡LUCHA!'; this.noticeUntil = 100; this.chests = settings.chests && spec.family === 'adventure' ? stage.chests.map(([x, y]) => ({ x, y, open: false })) : []; this.orbs = spec.family === 'mini' ? Array.from({ length: 10 }, (_, i) => ({ x: 50 + i * (stage.width - 100) / 9, y: stage.floor - 16 - (i % 3) * 21, active: true })) : []; this.platform = spec.family === 'platform'; this.ffa = ['Battle Royale', 'Royal Rumble'].includes(spec.event); this.spawnInitial(); }
    spawnInitial() { let seats = this.spec.seats.filter(s => s.source !== 'off'); if (this.spec.event === 'Watch')
        seats = seats.map(s => ({ ...s, source: 'cpu' })); if (this.spec.family === 'adventure') {
        seats = seats.slice(0, 4).map(s => ({ ...s, team: 1 }));
        seats.push({ slot: 8, source: 'cpu', char: 'vigia', name: 'Centinela', team: 2 }, { slot: 9, source: 'cpu', char: 'kfm', name: 'Guardián', team: 2 });
    } if (this.spec.family === 'mini')
        seats = seats.filter(s => s.source !== 'cpu').slice(0, 8); if (['Survival', 'Arcade'].includes(this.spec.event)) {
        const hero = seats.find(s => s.source !== 'cpu') || seats[0];
        seats = [hero, { slot: hero.slot === 1 ? 0 : 1, source: 'cpu', char: 'vigia', team: hero.team === 1 ? 2 : 1, name: 'Rival 1' }];
    } if (this.spec.event === 'Royal Rumble' || this.spec.event === 'Torneo') {
        this.queue = seats.slice(2);
        seats = seats.slice(0, 2);
    } seats.forEach((s, i) => this.spawn(s, i)); }
    spawn(s, i = 0) { const c = this.characters.get(s.char), team = this.ffa ? s.slot + 1 : s.team, facing = i % 2 === 0 ? 1 : -1, spawn = this.stage.spawns[s.team === 2 ? 1 : 0] ?? this.stage.width / 2; const f = { slot: s.slot, source: s.source, team, char: s.char, name: s.name, facing, x: clamp(spawn + (s.team === 2 ? 1 : -1) * Math.floor(i / 2) * 28, ...this.stage.bounds), y: 0, vx: 0, vy: 0, state: 0, age: 0, anim: c.origin === 'mugen' ? 0 : 'idle', animAge: 0, ctrl: true, stateType: 'S', moveType: 'I', life: c.life, maxLife: c.life, power: 0, maxPower: c.power, vars: Array(60).fill(0), input: 0, history: [], until: {}, hit: null, hurtAt: -100, freeze: 0, stun: 0, score: 0, stocks: 3, damage: 0, grounded: true, move: null, interactUntil: 0 }; if (c.origin === 'mugen')
        enterState(f, 0, c); this.fighters.push(f); return f; }
    sound(clip) { this.sounds.push({ id: ++this.soundSequence, clip }); if (this.sounds.length > 12)
        this.sounds.shift(); }
    notify(msg) { this.message = msg; this.noticeUntil = this.tick + 100; }
    nearest(f) { return this.fighters.filter(x => x !== f && x.life > 0 && x.team !== f.team).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; }
    cpu(f) { if (this.spec.event === 'Training')
        return 0; const t = this.nearest(f); if (!t)
        return 0; const dist = t.x - f.x; const pace = this.settings.difficulty === 'easy' ? 82 : this.settings.difficulty === 'hard' ? 29 : 49; let m = Math.abs(dist) > 36 ? (dist > 0 ? 2 : 1) : ((this.tick + f.slot * 9) % pace === 1 ? 128 : (this.tick + f.slot * 9) % pace === 20 ? 64 : 0); if (this.platform && t.y < f.y - 28 && this.tick % 47 === 0)
        m |= 4; return m; }
    nativeAnim(f, name) { if (f.anim !== name) {
        f.anim = name;
        f.animAge = 0;
    } }
    nativeStep(f, c, mask) { if (f.interactUntil > this.tick) {
        f.vx = 0;
        f.input = mask;
        f.ctrl = false;
        this.nativeAnim(f, 'interact');
        return;
    } const pressed = mask & ~f.input; f.input = mask; if (f.stun > 0) {
        f.stun--;
        this.nativeAnim(f, 'hurt');
        f.vx *= .8;
        return;
    } if (f.move) {
        const move = f.move;
        if (f.age === move.start)
            f.hit = { damage: [move.damage, 0], pause: [4, 6], stun: move.stun, targets: [], range: move.range };
        if (f.age >= move.start + move.active)
            f.hit = null;
        if (f.age >= move.duration) {
            f.move = null;
            f.ctrl = true;
            f.hit = null;
        }
        else
            return;
    } f.ctrl = true; const key = moveKey(pressed); if (key) {
        f.move = c.moves[key];
        f.age = 0;
        f.ctrl = false;
        f.vx = 0;
        this.nativeAnim(f, f.move.animation);
        f.animAge = 0;
        f.power = clamp(f.power + 25, 0, c.power);
        return;
    } if (f.grounded && pressed & 4) {
        f.vy = c.movement.jump;
        f.grounded = false;
    } f.vx = ((mask & 2 ? 1 : 0) - (mask & 1 ? 1 : 0)) * c.movement.speed * f.facing; this.nativeAnim(f, !f.grounded ? 'jump' : mask & 8 ? 'crouch' : f.vx ? 'walk' : 'idle'); if (mask & 8 && f.grounded)
        f.vx = 0; }
    migrateStep(f, c, mask) { readCommands(f, c.commands, mask, this.tick); const r = { char: c, stage: this.stage, skin: { hitSound: 'sounds/common/5/0.wav' } }; applyControllers(c.globals, f, this, r); for (let i = 0; applyControllers(c.states.get(f.state).controllers, f, this, r); i++)
        if (i >= 15)
            throw Error('Bucle de estado MUGEN'); }
    // Compatibility controller emits soundEvents using this alias.
    get soundEvents() { return this.sounds; }
    hurt(f, c, amount, attack, guard) { f.life = clamp(f.life - amount, 0, c.life); f.damage += amount / 10; f.hurtAt = this.tick; if (this.platform && !guard) {
        f.vx = -Math.min(11, 2 + f.damage * .08);
        f.vy = -Math.min(9, 2 + f.damage * .04);
        f.grounded = false;
        f.life = c.life;
    } if (!guard) {
        f.stun = attack.stun;
        if (c.origin === 'mugen') {
            const vx = f.vx, vy = f.vy;
            enterState(f, f.life ? 5000 : 5110, c);
            if (this.platform) {
                f.vx = vx;
                f.vy = vy;
            }
        }
        else {
            f.move = null;
            f.ctrl = false;
            f.hit = null;
            this.nativeAnim(f, f.life ? 'hurt' : 'ko');
            if (!this.platform)
                f.vx = -1.2;
        }
    } }
    boxes(f, c, attack) { if (c.origin === 'mugen') {
        const frame = frameAt(c.actions.get(f.anim), f.animAge);
        return (attack ? frame.clsn1 : frame.clsn2).map(b => worldBox(f, b));
    } if (attack)
        return f.hit ? [worldBox(f, [5, -70, f.hit.range || 45, -19])] : []; return [worldBox(f, [-14, -88, 15, 0])]; }
    step(sample) {
        if (this.paused || this.winner !== null)
            return;
        this.tick++;
        this.timeLeft--;
        const frozen = new Set();
        for (const f of this.fighters) {
            if (!f.life)
                continue;
            const c = this.characters.get(f.char), t = this.nearest(f);
            if (f.ctrl && t && t.x !== f.x)
                f.facing = t.x > f.x ? 1 : -1;
            let m = f.source === 'cpu' ? this.cpu(f) : sample(f.source);
            if (f.source !== 'cpu' && f.source !== 'off' && this.spec.family === 'adventure' && m & 8 && m & 16) {
                const chest = this.chests.find(x => !x.open && Math.abs(x.x - f.x) < 37);
                if (chest) {
                    chest.open = true;
                    f.life = Math.min(f.maxLife, f.life + 180);
                    f.score++;
                    this.notify(`${f.name} encontró energía`);
                    if (c.origin === 'native') {
                        f.interactUntil = this.tick + 18;
                        f.move = null;
                        f.hit = null;
                        this.nativeAnim(f, 'interact');
                    }
                }
            }
            if (f.freeze > 0) {
                f.freeze--;
                frozen.add(f.slot);
                continue;
            }
            const previous = f.y;
            c.origin === 'mugen' ? this.migrateStep(f, c, m) : this.nativeStep(f, c, m);
            f.x = round(f.x + f.vx * f.facing);
            if (!this.platform)
                f.x = clamp(f.x, ...this.stage.bounds);
            else
                f.x = clamp(f.x, -90, this.stage.width + 90);
            f.y = round(f.y + f.vy);
            const gravity = c.origin === 'mugen' ? c.gravity : c.movement.gravity;
            const floors = [...(this.platform ? this.stage.platforms.map(([x, y, w]) => ({ x, y: y - this.stage.floor, w })) : []), { x: this.platform ? this.stage.bounds[0] : -1000, y: 0, w: this.platform ? this.stage.bounds[1] - this.stage.bounds[0] : 3000 }];
            let landed = false;
            for (const p of floors) {
                if (f.x < p.x || f.x > p.x + p.w || f.vy < 0)
                    continue;
                if (previous <= p.y + .01 && f.y >= p.y) {
                    f.y = p.y;
                    f.vy = 0;
                    landed = true;
                    break;
                }
            }
            f.grounded = landed;
            if (!landed)
                f.vy = round(f.vy + gravity);
            else if (c.origin === 'mugen' && f.state === 41)
                enterState(f, 0, c);
            if (this.platform && (f.y > 120 || f.x < -70 || f.x > this.stage.width + 70)) {
                f.stocks--;
                this.notify(`${f.name} perdió una vida`);
                if (f.stocks <= 0)
                    f.life = 0;
                else {
                    f.x = this.stage.width / 2;
                    f.y = -95;
                    f.vx = f.vy = 0;
                    f.damage = 0;
                    f.freeze = 30;
                    if (c.origin === 'mugen')
                        enterState(f, 0, c);
                    else {
                        f.move = null;
                        f.stun = 0;
                        this.nativeAnim(f, 'idle');
                    }
                }
            }
        }
        const hits = [];
        if (this.spec.family !== 'mini')
            for (const f of this.fighters) {
                if (!f.life || !f.hit || frozen.has(f.slot))
                    continue;
                const c = this.characters.get(f.char), boxes = this.boxes(f, c, true);
                for (const o of this.fighters) {
                    if (!o.life || o.team === f.team || f.hit.targets.includes(o.slot))
                        continue;
                    const oc = this.characters.get(o.char);
                    if (boxes.some(a => this.boxes(o, oc, false).some(b => overlap(a, b)))) {
                        f.hit.targets.push(o.slot);
                        const guard = o.ctrl && !!(o.input & (o.facing === 1 ? 1 : 2));
                        hits.push([f, o, oc, f.hit, guard]);
                    }
                }
            }
        for (const f of this.fighters)
            if (f.life && !frozen.has(f.slot)) {
                f.age++;
                f.animAge++;
            }
        for (const [f, o, c, h, guard] of hits) {
            f.freeze = Math.max(f.freeze, h.pause[0]);
            o.freeze = Math.max(o.freeze, h.pause[1]);
            this.hurt(o, c, h.damage[guard ? 1 : 0], h, guard);
            if (!guard)
                this.sound('sounds/common/5/0.wav');
        }
        if (this.spec.family === 'mini')
            for (const o of this.orbs)
                if (o.active) {
                    const f = this.fighters.find(f => f.life && Math.abs(f.x - o.x) < 20 && Math.abs(this.stage.floor + f.y - 27 - o.y) < 35);
                    if (f) {
                        o.active = false;
                        f.score++;
                        this.notify(`${f.name} +1`);
                    }
                }
        this.rules();
    }
    rules() {
        const alive = this.fighters.filter(x => x.life > 0), teams = [...new Set(alive.map(x => x.team))], event = this.spec.event;
        if (event === 'Training') {
            for (const f of this.fighters)
                if (f.life === 0 || f.life < f.maxLife * .2) {
                    f.life = f.maxLife;
                    f.stocks = 3;
                    f.damage = 0;
                    f.x = this.stage.spawns[f.team === 2 ? 1 : 0];
                    f.y = 0;
                    const c = this.characters.get(f.char);
                    if (c.origin === 'mugen')
                        enterState(f, 0, c);
                    else
                        this.nativeAnim(f, 'idle');
                }
            return;
        }
        if (this.spec.family === 'mini') {
            if (!this.orbs.some(o => o.active) || this.timeLeft <= 0)
                this.winner = this.fighters.reduce((a, b) => b.score > a.score ? b : a).name;
            return;
        }
        if (this.spec.family === 'adventure') {
            if (!alive.some(f => f.team === 1))
                this.winner = 'Misión fallida';
            else if (!alive.some(f => f.team === 2)) {
                this.message = '¡Avanza hacia la salida!';
                this.noticeUntil = this.tick + 2;
                if (alive.some(f => f.team === 1 && f.x > this.stage.exit - 35))
                    this.winner = 'Misión completada';
            }
            return;
        }
        if (['Survival', 'Arcade'].includes(event)) {
            const total = event === 'Arcade' ? 3 : 5;
            if (alive.some(f => f.source !== 'cpu') && !alive.some(f => f.source === 'cpu') && this.phase < total) {
                const dead = this.fighters.find(f => f.source === 'cpu');
                this.fighters = this.fighters.filter(f => f !== dead);
                this.phase++;
                const hero = alive[0];
                hero.life = event === 'Arcade' ? hero.maxLife : Math.min(hero.maxLife, hero.life + 160);
                this.spawn({ slot: dead.slot, team: dead.team, char: this.phase % 2 ? 'kfm' : 'vigia', source: 'cpu', name: `Rival ${this.phase}` }, 1);
                this.notify(`${event === 'Arcade' ? 'RONDA' : 'OLEADA'} ${this.phase}/${total}`);
                return;
            }
        }
        if (event === 'Royal Rumble' && this.queue.length && (this.tick % 480 === 0 || alive.length < 2)) {
            const s = this.queue.shift();
            this.spawn(s, this.fighters.length);
            this.notify(`${s.name} entra al ring`);
            return;
        }
        if (event === 'Torneo' && teams.length < 2 && this.queue.length && alive.length) {
            const next = this.queue.shift(), champ = alive[0];
            this.fighters = [champ];
            champ.life = champ.maxLife;
            champ.stocks = 3;
            champ.damage = 0;
            champ.x = this.stage.spawns[0];
            champ.team = 1;
            this.spawn({ ...next, team: 2 }, 1);
            this.notify('SIGUIENTE RONDA');
            return;
        }
        if (teams.length <= 1 || this.timeLeft <= 0) {
            const scores = {};
            for (const f of this.fighters)
                scores[f.team] = (scores[f.team] || 0) + (this.platform ? f.stocks * 1000 - f.damage : f.life);
            const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
            this.winner = !sorted.length || sorted[0][1] === sorted[1]?.[1] ? 'Empate' : this.ffa ? this.fighters.find(f => f.team === +sorted[0][0])?.name || 'Ganador' : `Equipo ${sorted[0][0]}`;
        }
    }
    disconnect(id) { const src = 'guest' + id; this.queue = this.queue.filter(f => f.source !== src); for (const f of this.fighters)
        if (f.source === src) {
            f.life = 0;
            f.stocks = 0;
            f.source = 'off';
            f.hit = null;
            const c = this.characters.get(f.char);
            if (c.origin === 'mugen')
                enterState(f, 5110, c);
            else
                this.nativeAnim(f, 'ko');
            this.notify(`${f.name} · desconexión / derrota`);
        } }
    view() { return { tick: this.tick, timeLeft: this.timeLeft, winner: this.winner, paused: this.paused, message: this.tick < this.noticeUntil ? this.message : '', phase: this.phase, sounds: this.sounds, chests: this.chests, orbs: this.orbs, fighters: this.fighters.map(({ slot, source, team, char, name, facing, x, y, anim, animAge, life, maxLife, power, maxPower, hurtAt, damage, stocks, score }) => ({ slot, source, team, char, name, facing, x, y, anim, animAge, life, maxLife, power, maxPower, hurtAt, damage, stocks, score })) }; }
}
