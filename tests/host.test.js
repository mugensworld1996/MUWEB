import test from 'node:test';
import assert from 'node:assert/strict';
import { startHost } from '../desktop/host.mjs';
test('host HTTP: archivos, siete invitados, señalización, liberación y rechazo', async () => { const h = await startHost({ port: 0, bind: '127.0.0.1' }), base = `http://127.0.0.1:${h.port}`; const post = async (path, data) => { const r = await fetch(base + '/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return { status: r.status, body: await r.json() }; }; const streams = []; try {
    assert.equal((await fetch(base + '/')).status, 200);
    assert.equal((await fetch(base + '/vendor/phaser.js')).status, 200);
    const cap = await (await fetch(base + '/api/capabilities')).json();
    assert.equal(cap.muwebHost, true);
    assert.equal((await post('host', { key: 'incorrecta' })).status, 403);
    const host = (await post('host', { key: cap.hostKey })).body;
    assert.equal(host.id, 0);
    const connect = async (m) => { const r = await fetch(`${base}/api/events?id=${m.id}&token=${m.token}`); assert.equal(r.status, 200); const reader = r.body.getReader(); streams.push(reader); await reader.read(); return reader; };
    const hostReader = await connect(host);
    const guests = [];
    for (let i = 1; i <= 7; i++) {
        const r = await post('join', { name: 'P' + i });
        assert.equal(r.status, 200);
        assert.equal(r.body.id, i);
        guests.push(r.body);
        await connect(r.body);
    }
    assert.equal((await post('join', { name: 'extra' })).status, 409);
    const joined = await hostReader.read();
    assert.match(new TextDecoder().decode(joined.value), /joined/);
    assert.equal((await post('relay', { ...guests[0], type: 'input', body: { seq: 1, mask: 16 } })).status, 200);
    let received = '';
    for (let i = 0; i < 12 && !received.includes('\"mask\":16'); i++) {
        const c = await hostReader.read();
        received += new TextDecoder().decode(c.value);
    }
    assert.match(received, /\"mask\":16/);
    assert.equal((await post('relay', { ...guests[0], type: 'view', body: {} })).status, 403);
    assert.equal((await post('leave', guests[0])).status, 200);
    assert.equal((await post('join', { name: 'nuevo' })).body.id, 1);
    assert.equal((await post('leave', host)).status, 200);
}
finally {
    for (const r of streams)
        await r.cancel().catch(() => { });
    h.close();
} });
