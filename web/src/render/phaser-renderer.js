import { image, spritePaths, visual } from '../core/content.js';
let PhaserPromise;
function recolor(img, palette) { const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height; const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0, 0, canvas.width, canvas.height), m = new Map(Object.entries(palette || {}).map(([a, b]) => [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)])); for (let i = 0; i < d.data.length; i += 4) {
    const k = d.data[i] << 16 | d.data[i + 1] << 8 | d.data[i + 2], v = m.get(k);
    if (v !== undefined) {
        d.data[i] = v >> 16;
        d.data[i + 1] = v >> 8 & 255;
        d.data[i + 2] = v & 255;
    }
} ctx.putImageData(d, 0, 0); return canvas; }
export class PhaserRenderer {
    async open(parent, stage, chars, getView, update, settings, spec) {
        const Phaser = (await (PhaserPromise ??= import('../../vendor/phaser.js'))).default;
        const paths = new Map();
        for (const c of chars.values())
            for (const p of spritePaths(c))
                paths.set(p, c);
        const [bg, images] = await Promise.all([image(stage.background), Promise.all([...paths].map(async ([path, c]) => ({ path, c, img: await image(path) })))]);
        const self = this;
        return new Promise((resolve, reject) => {
            class Arena extends Phaser.Scene {
                create() { try {
                    this.textures.addImage('stage', bg);
                    this.add.image(0, 0, 'stage').setOrigin(0).setDisplaySize(stage.width, stage.height);
                    for (const { path, c, img } of images) {
                        this.textures.addImage(path, img);
                        if (settings.palette && c.palettes?.[1])
                            this.textures.addCanvas(path + '#2', recolor(img, c.palettes[1]));
                    }
                    this.g = this.add.graphics().setDepth(1);
                    this.fore = this.add.graphics().setDepth(90);
                    this.actors = new Map();
                    this.labels = new Map();
                    this.objects = this.add.graphics().setDepth(3);
                    if (spec.family === 'platform') {
                        for (const [x, y, w] of stage.platforms) {
                            this.g.fillStyle(0x172e40, 1).fillRect(x, y, w, 7);
                            this.g.lineStyle(2, 0x61e7e2, 1).strokeRect(x, y, w, 2);
                        }
                    }
                    resolve(self);
                }
                catch (e) {
                    reject(e);
                } }
                update(_time, dt) { update(dt); const v = getView(); if (!v)
                    return; this.objects.clear(); this.fore.clear(); for (const c of v.chests || []) {
                    this.objects.fillStyle(c.open ? 0x455667 : 0xd18b37, 1).fillRoundedRect(c.x - 11, c.y - 13, 23, 13, 2);
                    this.objects.lineStyle(1, 0xffe1a2, 1).strokeRect(c.x - 11, c.y - 13, 23, 13);
                    this.objects.fillStyle(0xf9d991, 1).fillRect(c.x - 2, c.y - 8, 4, 4);
                } for (const o of v.orbs || [])
                    if (o.active) {
                        this.objects.fillStyle(0x71fff0, .2).fillCircle(o.x, o.y, 10);
                        this.objects.fillStyle(0xf3cd62, 1).fillCircle(o.x, o.y, 5);
                    } for (const [id, s] of this.actors)
                    if (!v.fighters.some(f => f.slot === id)) {
                        s.setVisible(false);
                        this.labels.get(id).setVisible(false);
                    } for (const f of v.fighters) {
                    const c = chars.get(f.char);
                    if (!c)
                        continue;
                    const a = visual(f, c);
                    const key = settings.palette && f.team % 2 === 0 && c.palettes?.[1] ? a.path + '#2' : a.path;
                    let s = this.actors.get(f.slot);
                    if (!s) {
                        s = this.add.image(0, 0, key).setOrigin(0);
                        this.actors.set(f.slot, s);
                        this.labels.set(f.slot, this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: stage.width > 400 ? '9px' : '7px', color: '#ffffff', backgroundColor: '#0d1923', padding: { x: 3, y: 1 } }).setOrigin(.5, 1).setDepth(50));
                    }
                    if (s.texture.key !== key)
                        s.setTexture(key);
                    const flip = f.facing < 0;
                    s.setFlipX(flip).setVisible(true).setDepth(f.life ? 10 + f.slot : 2);
                    const x = f.x + (flip ? a.axis[0] - s.width - a.offset[0] : a.offset[0] - a.axis[0]), y = stage.floor + f.y + a.offset[1] - a.axis[1];
                    s.setPosition(Math.round(x), Math.round(y));
                    s.setAlpha(f.life ? 1 : .65);
                    const label = this.labels.get(f.slot);
                    label.setText(`P${f.slot + 1}`).setPosition(f.x, y - 3).setVisible(f.life > 0 && v.fighters.length > 2);
                    if (v.tick - f.hurtAt < 5) {
                        this.fore.lineStyle(2, 0xffdb82, .9).strokeCircle(f.x, stage.floor + f.y - 45, 10 + (v.tick - f.hurtAt) * 2);
                    }
                } }
            }
            self.game = new Phaser.Game({ type: Phaser.CANVAS, parent, width: stage.width, height: stage.height, backgroundColor: '#101724', scene: Arena, pixelArt: true, roundPixels: true, banner: false, audio: { noAudio: true }, fps: { target: 60 }, input: { keyboard: false, mouse: false, touch: false, gamepad: false } });
        });
    }
    close() { this.game?.destroy(true); this.game = null; }
}
