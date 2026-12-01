import { loadMigrated, frameAt } from '../compat/mugen.js';
export const json = async (path) => { const r = await fetch(new URL(path, document.baseURI)); if (!r.ok)
    throw Error(`${path}: HTTP ${r.status}`); return r.json(); };
export const image = path => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(Error('Imagen no disponible: ' + path)); i.src = new URL(path, document.baseURI); });
export const bit = { left: 1, right: 2, up: 4, down: 8, a: 16, b: 32, x: 64, y: 128 };
export const baseSettings = { version: '0.2-preview', maxPlayers: 8, roundSeconds: 99, showNames: true, audio: true, volume: .55, difficulty: 'normal', chests: true, pause: 'host', touch: 'auto', touchLeft: 8, touchRight: 8, touchBottom: 5, palette: true };
export const catalog = { chars: [], stages: [], extras: [], loaded: new Map() };
export async function loadCatalog() { [catalog.chars, catalog.stages, catalog.extras] = await Promise.all([json('chars/index.json'), json('stages/index.json'), json('extras/index.json')]); return catalog; }
export async function character(id) { if (catalog.loaded.has(id))
    return catalog.loaded.get(id); const item = catalog.chars.find(x => x.id === id); if (!item)
    throw Error('Personaje no registrado: ' + id); const p = item.origin === 'mugen' ? loadMigrated(json, item.manifest) : json(item.manifest); const result = { ...await p, id, origin: item.origin }; catalog.loaded.set(id, result); return result; }
export async function stage(id) { const item = catalog.stages.find(x => x.id === id); if (!item)
    throw Error('Stage no registrado'); const s = await json(item.manifest); if (item.origin === 'mugen')
    s.background = item.manifest.replace(/[^/]+$/, '') + s.background; return { ...s, id, origin: item.origin, capabilities: item.capabilities, platforms: s.platforms || [], chests: s.chests || [] }; }
export function visual(f, c) { if (c.origin === 'mugen') {
    const a = frameAt(c.actions.get(f.anim) || c.actions.get(0), f.animAge || 0), sp = c.sprites.get(a.sprite.join(','));
    return { path: sp.path, axis: sp.axis, offset: a.offset };
} const anim = c.animations[f.anim] || c.animations.idle; let age = f.animAge || 0; let length = anim.reduce((n, a) => n + a[1], 0); age %= length; let name = anim[0][0]; for (const [n, t] of anim) {
    name = n;
    if (age < t)
        break;
    age -= t;
} return { path: `chars/${c.id}/sprites/${name}.png`, axis: c.axis, offset: [0, 0] }; }
export function spritePaths(c) { if (c.origin === 'mugen')
    return [...new Set([...c.actions.values()].flatMap(a => a.frames.map(f => c.sprites.get(f.sprite.join(',')).path)))]; return [...new Set(Object.values(c.animations).flat().map(a => `chars/${c.id}/sprites/${a[0]}.png`))]; }
