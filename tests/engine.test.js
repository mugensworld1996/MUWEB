import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadMigrated } from '../web/src/compat/mugen.js';
import { Match, EVENTS } from '../web/src/core/match.js';
import { baseSettings } from '../web/src/core/content.js';
const read = async (p) => JSON.parse(await readFile(new URL('../web/' + p, import.meta.url), 'utf8'));
const kfm = { ...await loadMigrated(read, 'chars/kfm/def.json'), id: 'kfm', origin: 'mugen' }, vigia = { ...await read('chars/vigia/character.json'), id: 'vigia', origin: 'native' };
const chars = new Map([['kfm', kfm], ['vigia', vigia]]);
const stage = { ...await read('stages/nexus/stage.json'), id: 'nexus' };
const seats = Array.from({ length: 8 }, (_, i) => ({ slot: i, source: i === 0 ? 'key1' : 'cpu', char: i % 2 ? 'vigia' : 'kfm', name: `Jugador ${i + 1}`, team: i % 2 + 1 }));
function make(family, event, ss = seats) { return new Match({ family, event, seats: ss }, chars, stage, { ...baseSettings, roundSeconds: 99 }); }
for (const family of ['fight', 'platform'])
    for (const event of ['VS', ...(family === 'fight' ? ['Arcade'] : []), ...EVENTS])
        test(`${family} / ${event}`, () => { const m = make(family, event); for (let i = 0; i < 1200; i++)
            m.step(() => i % 120 < 60 ? 2 : i % 120 === 75 ? 64 : 0); const v = m.view(); assert(v.tick > 0); assert(v.fighters.every(f => Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.life))); assert(v.fighters.length <= 8); assert.doesNotThrow(() => JSON.stringify(v)); });
test('ocho luchadores, mismo runtime con origen mixto', () => { const m = make('fight', 'VS'); assert.equal(m.fighters.length, 8); assert.equal(m.fighters[0].char, 'kfm'); assert.equal(m.fighters[1].char, 'vigia'); const x = m.fighters[0].x; for (let i = 0; i < 10; i++)
    m.step(() => 2); assert(m.fighters[0].x > x); m.paused = true; const tick = m.tick; m.step(() => 2); assert.equal(tick, m.tick); });
test('ataque nativo aplica daño al migrado', () => { const ss = [{ ...seats[0], source: 'cpu' }, { ...seats[1], source: 'key1' }], m = make('fight', 'Training', ss); m.fighters[0].x = 200; m.fighters[1].x = 230; const initial = m.fighters[0].life; for (let i = 0; i < 35; i++)
    m.step(() => i === 0 ? 128 : 0); assert(m.fighters[0].life < initial); });
test('desconexión elimina al invitado', () => { const m = make('fight', 'VS', [seats[0], { ...seats[1], source: 'guest1' }, seats[2], seats[3]]); m.disconnect(1); assert.equal(m.fighters[1].life, 0); m.step(() => 0); assert.equal(m.winner, null); });
test('aventura abre cofre con ↓ + A', () => { const m = make('adventure', 'Aventura', [seats[0]]); m.fighters[0].x = m.chests[0].x; m.fighters[0].life = 500; m.step(() => 24); assert(m.chests[0].open); assert(m.fighters[0].life > 500); });
test('minijuego permite recoger energía', () => { const m = make('mini', 'Minijuegos', [seats[0]]); m.fighters[0].x = m.orbs[0].x; m.step(() => 0); assert(m.fighters[0].score >= 1); });
