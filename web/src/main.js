import { loadCatalog, catalog, json, character, stage, baseSettings, bit } from './core/content.js';
import { Inputs, touchUI } from './core/inputs.js';
import { Match, EVENTS } from './core/match.js';
import { PhaserRenderer } from './render/phaser-renderer.js';
import { Lan, capabilities } from './net/lan.js';
const app = document.querySelector('#app'), $ = s => document.querySelector(s), esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const readLocal = (k, f) => { try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
}
catch {
    return f;
} }, writeLocal = (k, v) => { try {
    localStorage.setItem(k, JSON.stringify(v));
}
catch { } };
let settings, inputs, cap, lan = null, match = null, renderer = null, currentSpec = null, view = null, screen = 'boot', menuIndex = 0, frame = 0, acc = 0, audioId = 0, guestSerial = -1, guestGeneration = 0, matchGeneration = 0, guestPending = null, guestOpening = false;
const guestNames = new Map(), badPing = new Map(), audio = new Map();
const isGuest = location.pathname.endsWith('/guest.html'), touchDevice = () => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const defaultSeats = () => Array.from({ length: 8 }, (_, i) => ({ slot: i, name: `Jugador ${i + 1}`, char: i % 2 ? 'vigia' : 'kfm', team: i % 2 + 1, source: i === 0 ? (touchDevice() ? 'touch' : 'key1') : i === 1 ? 'cpu' : 'off' }));
let seats;
const modes = [['Arcade', '01', 'fight', 'Cadena de enfrentamientos contra la CPU.'], ['VS Pelea', '02', 'fight', 'Combate clásico de uno a cuatro luchadores por equipo.'], ['Eventos de lucha', '03', 'fight', 'Battle Royale, Survival, Royal Rumble, Torneo, Training y Watch.'], ['Arena de plataformas', '04', 'platform', 'Saltos, plataformas, acumulación de daño y eliminación por caída.'], ['Eventos de plataformas', '05', 'platform', 'Seis modalidades adaptadas a la arena de plataformas.'], ['Aventura', '06', 'adventure', 'Cooperación, enemigos, cofres y salida del escenario.'], ['Minijuegos', '07', 'mini', 'Desafío de recolección de energía.'], ['Opciones', '08', 'options', 'Jugadores, conexión LAN, audio y preferencias de juego.'], ['Extras', '09', 'extras', 'Artes conceptuales, música, videos e historietas.'], ['Salir', '10', 'exit', 'Cerrar la edición de escritorio o volver al título.']];
const tools = () => `<div class="top-tools"><button class="ghost" id="full" aria-label="Pantalla completa" title="Pantalla completa / ventana">⛶</button></div>`;
function bindFull() { const el = $('#full'); if (el)
    el.onclick = async () => { try {
        if (window.muwebDesktop) {
            await window.muwebDesktop.toggleFull();
            return;
        }
        if (document.fullscreenElement)
            await document.exitFullscreen();
        else
            await document.documentElement.requestFullscreen();
    }
    catch (e) {
        notice('El navegador no permitió pantalla completa.');
    } }; }
function setScreen(name, html) { screen = name; app.innerHTML = html; bindFull(); if (!isGuest && lan && name !== 'battle')
    lan.publish({ serial: ++frame, phase: 'lobby', screen: name }, true); }
function notice(text) { const n = $('#notice'); if (n)
    n.textContent = text;
else
    console.info(text); }
function panel(name, title, description, body, back = mainMenu) { setScreen(name, `<section class="screen panel-screen">${tools()}<header class="panel-head"><button id="back" class="ghost" aria-label="Volver">‹</button><div><div class="kicker">MUWEB / ${esc(name)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div></header><div class="panel-body">${body}<p id="notice" class="notice" role="status"></p></div></section>`); $('#back').onclick = back; focusFirst(); }
function title() { setScreen('title', `<section class="screen title-screen">${tools()}<div class="title-inner"><div class="brand-overline">Mugens World presenta</div><h1 class="wordmark">MU<span>WEB</span></h1><div class="title-rule"></div><p class="tagline">2D fighting engine · sin límites de imaginación</p><button id="start" class="primary start">PRESIONE START</button></div><div class="title-foot"><span>PREVIEW 0.2 / 2026</span><span>LOCAL · HASTA 8 JUGADORES</span></div></section>`); $('#start').onclick = mainMenu; $('#start').focus({ preventScroll: true }); }
function mainMenu() { stopBattle(); setScreen('menu', `<section class="screen">${tools()}<div class="menu-shell"><div><div class="kicker">Selecciona un modo</div><div class="menu-logo">MU<span>WEB</span></div><nav class="menu-list">${modes.map((m, i) => `<button class="menu-item" data-menu="${i}"><small>${m[1]}</small><span>${esc(m[0])}</span>›</button>`).join('')}</nav></div><div class="feature"><div class="feature-art"><img src="chars/kfm/sprites/0/0.png" alt="Kung Fu Man"><img src="chars/vigia/sprites/idle0.png" alt="Vigía"></div><div class="kicker" id="feature-kicker"></div><h1 id="feature-title"></h1><p id="feature-desc"></p></div></div><div class="foot"><span>${cap?.hostKey ? 'EDICIÓN LOCAL · ' + (lan ? 'HOST ACTIVO' : 'LAN DISPONIBLE') : 'EDICIÓN WEB · OFFLINE'}</span><span>↑ ↓ MOVER &nbsp; ENTER / A CONFIRMAR</span></div></section>`); const select = i => { menuIndex = i; document.querySelectorAll('[data-menu]').forEach((b, j) => b.classList.toggle('selected', i === j)); $('#feature-kicker').textContent = 'MODO ' + modes[i][1]; $('#feature-title').textContent = modes[i][0]; $('#feature-desc').textContent = modes[i][3]; }; document.querySelectorAll('[data-menu]').forEach((b, i) => { b.onmouseenter = () => select(i); b.onfocus = () => select(i); b.onclick = () => choose(i); }); select(menuIndex); document.querySelector(`[data-menu="${menuIndex}"]`)?.focus({ preventScroll: true }); }
function choose(i) { const [name, , family] = modes[i]; if (family === 'options')
    return options(); if (family === 'extras')
    return extras(); if (family === 'exit') {
    if (window.muwebDesktop)
        return window.muwebDesktop.quit();
    return title();
} if (name.startsWith('Eventos'))
    return eventMenu(family); setup({ title: name, family, event: name === 'Arcade' ? 'Arcade' : name === 'Aventura' ? 'Aventura' : name === 'Minijuegos' ? 'Minijuegos' : 'VS' }); }
function eventMenu(family) { panel('eventos', family === 'fight' ? 'Eventos de lucha' : 'Eventos de plataformas', 'Selecciona la regla de enfrentamiento.', `<div class="grid">${EVENTS.map((e, i) => `<button class="block event" data-event="${esc(e)}"><div class="kicker">EVENTO 0${i + 1}</div><h2>${esc(e)}</h2><p class="muted">${['Todos contra todos', 'Supera cinco rivales', 'Ingresos escalonados al ring', 'Rondas sucesivas de eliminación', 'Practica con rival pasivo', 'Observa un combate de CPU'][i]}</p></button>`).join('')}</div>`); document.querySelectorAll('[data-event]').forEach(b => b.onclick = () => setup({ title: b.dataset.event, family, event: b.dataset.event }, () => eventMenu(family))); }
function sources() { return [['off', 'Vacío'], ['cpu', 'CPU'], ['touch', 'Táctil'], ...Array.from({ length: 4 }, (_, i) => ['key' + (i + 1), 'Teclado ' + (i + 1)]), ...Array.from({ length: 4 }, (_, i) => ['pad' + (i + 1), 'Mando ' + (i + 1)]), ...[...guestNames].map(([id, name]) => ['guest' + id, `LAN · ${name}`])]; }
function saveSeats() { writeLocal('muweb.seats', seats.map(s => ({ ...s, source: s.source.startsWith('guest') ? 'off' : s.source }))); }
function seatCards() { return `<div class="seats">${seats.map(s => `<div class="seat ${s.source === 'off' ? 'off' : ''}" data-seat="${s.slot}"><div class="row spread"><strong>P${s.slot + 1}</strong><small class="muted">EQUIPO ${s.team}</small></div><div class="portrait-row"><img src="${esc(catalog.chars.find(c => c.id === s.char)?.portrait)}" alt=""><div><b>${esc(catalog.chars.find(c => c.id === s.char)?.name)}</b><div class="muted">${s.char === 'kfm' ? 'MIGRADO' : 'NATIVO'}</div></div></div><input data-prop="name" aria-label="Nombre P${s.slot + 1}" value="${esc(s.name)}" maxlength="20"><select data-prop="source" aria-label="Control P${s.slot + 1}">${sources().map(([v, t]) => `<option value="${esc(v)}" ${s.source === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><select data-prop="char" aria-label="Personaje P${s.slot + 1}">${catalog.chars.map(c => `<option value="${c.id}" ${s.char === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><select data-prop="team" aria-label="Equipo P${s.slot + 1}"><option value="1" ${s.team === 1 ? 'selected' : ''}>Equipo 1</option><option value="2" ${s.team === 2 ? 'selected' : ''}>Equipo 2</option></select></div>`).join('')}</div>`; }
function bindSeats() { document.querySelectorAll('[data-seat]').forEach(el => { const s = seats[+el.dataset.seat]; el.querySelectorAll('[data-prop]').forEach(input => input.onchange = () => { const p = input.dataset.prop; s[p] = p === 'team' ? +input.value : input.value || `Jugador ${s.slot + 1}`; saveSeats(); el.classList.toggle('off', s.source === 'off'); if (p === 'char') {
    const c = catalog.chars.find(c => c.id === s.char);
    el.querySelector('img').src = c.portrait;
    el.querySelector('.portrait-row b').textContent = c.name;
    el.querySelector('.portrait-row .muted').textContent = c.origin === 'mugen' ? 'MIGRADO' : 'NATIVO';
} if (p === 'team')
    el.querySelector('.row small').textContent = 'EQUIPO ' + s.team; }); }); }
function setup(spec, back = mainMenu) { if (spec.event === 'Battle Royale' || spec.event === 'Royal Rumble' || spec.event === 'Torneo')
    for (let i = 2; i < 4; i++)
        if (seats[i].source === 'off')
            seats[i].source = 'cpu'; const valid = catalog.stages.filter(s => s.capabilities.includes(spec.family)); const selected = spec.family === 'fight' ? valid[0] : valid.find(s => s.id === 'nexus') || valid[0]; panel('selección', spec.title, 'Selecciona personajes, escenario y participantes. Los invitados LAN ocupan un puesto como cualquier mando.', `<div class="select-top"><div class="block"><h2>Escenario</h2><label class="field">Tipo compatible<select id="stage">${valid.map(s => `<option value="${s.id}" ${s.id === selected.id ? 'selected' : ''}>${esc(s.name)} · ${s.origin === 'mugen' ? 'Migrado' : 'Nativo'}</option>`).join('')}</select></label>${spec.family === 'adventure' ? '<label class="field">Etapas de aventura (repetición de la muestra)<select id="stages-count">' + [1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('') + '</select></label>' : ''}</div><div class="block"><h2>Reglas</h2><p class="muted">${spec.family === 'platform' ? '3 vidas por luchador · daño acumulado · caída fuera de la arena' : spec.family === 'adventure' ? 'Hasta 4 protagonistas · ↓ + A para abrir cofres' : 'Máximo 8 jugadores · 4 por equipo'}</p><button id="fill">Llenar cupos CPU</button> <button id="clear">Limpiar cupos</button></div></div>${seatCards()}<div class="row"><button id="launch" class="primary">COMENZAR</button><span class="muted">P1: WASD · J/K puños · U/I patadas</span></div>`, back); bindSeats(); $('#fill').onclick = () => { for (const s of seats)
    if (s.source === 'off')
        s.source = 'cpu'; setup(spec, back); }; $('#clear').onclick = () => { seats.forEach((s, i) => s.source = i === 0 ? (touchDevice() ? 'touch' : 'key1') : i === 1 ? 'cpu' : 'off'); if (['Battle Royale', 'Royal Rumble', 'Torneo'].includes(spec.event))
    seats[2].source = seats[3].source = 'cpu'; setup(spec, back); }; $('#launch').onclick = () => { try {
    const active = seats.filter(s => s.source !== 'off'), controls = active.filter(s => s.source !== 'cpu').map(s => s.source);
    if (new Set(controls).size !== controls.length)
        throw Error('Un mismo mando/teclado/invitado no puede ocupar dos cupos.');
    if (!active.length)
        throw Error('Selecciona al menos un participante.');
    if (spec.family === 'adventure' && !active.some(s => s.source !== 'cpu'))
        throw Error('Aventura requiere al menos un jugador.');
    if (spec.family === 'mini' && !active.some(s => s.source !== 'cpu'))
        throw Error('Minijuegos requiere al menos un jugador.');
    if (['fight', 'platform'].includes(spec.family)) {
        if (active.length < 2)
            throw Error('Selecciona dos o más luchadores.');
        if (!['Battle Royale', 'Royal Rumble', 'Torneo', 'Survival', 'Arcade'].includes(spec.event) && (!active.some(s => s.team === 1) || !active.some(s => s.team === 2)))
            throw Error('Cada equipo debe tener al menos un participante.');
        if ([1, 2].some(t => active.filter(s => s.team === t).length > 4))
            throw Error('Máximo cuatro jugadores por equipo.');
    }
    const count = +($('#stages-count')?.value || 1);
    let ss = seats.map(s => ({ ...s }));
    if (spec.family === 'adventure')
        ss = ss.filter(s => s.source !== 'off' && s.source !== 'cpu').slice(0, 4);
    startBattle({ ...spec, stage: $('#stage').value, seats: ss, adventureTotal: count, adventureIndex: 1 });
}
catch (e) {
    notice(e.message);
} }; }
function options() { panel('opciones', 'Opciones', 'Preferencias persistentes del motor. No se utiliza una base de datos durante el combate.', `<div class="grid"><button class="block" id="players"><h2>Jugadores</h2><p class="muted">Nombres, perfiles, mandos y personajes.</p></button><button class="block" id="keys"><h2>Controles</h2><p class="muted">Remapeo de cuatro perfiles de teclado.</p></button><button class="block" id="lan-menu" ${cap?.hostKey ? '' : 'disabled'}><h2>Conexión LAN</h2><p class="muted">${cap?.hostKey ? 'Habilitar anfitrión y recibir invitados.' : 'Solo disponible en MUWEB Host instalado.'}</p></button><button class="block" id="preferences"><h2>Preferencias de juego</h2><p class="muted">Audio, dificultad, HUD, pausa, cofres y táctil.</p></button></div>`); $('#players').onclick = () => panelPlayers(); $('#keys').onclick = keyOptions; $('#preferences').onclick = preferences; $('#lan-menu').onclick = lanOptions; }
function panelPlayers() { panel('jugadores', 'Configurar jugadores', 'Hasta ocho puestos compartidos entre teclado, mando, CPU y LAN.', seatCards(), options); bindSeats(); }
function keyOptions() { panel('controles', 'Configurar teclados', 'Pulsa un botón de asignación y después la nueva tecla. Los mandos usan el mapeo estándar del navegador.', `<div class="grid">${Object.entries(inputs.controls).map(([key, values]) => `<section class="block"><h2>${key.replace('key', 'Teclado ')}</h2><div class="control-table">${Object.entries(values).map(([a, v]) => `<button data-profile="${key}" data-action="${a}">${a.toUpperCase()} · ${esc(v.replace('Key', ''))}</button>`).join('')}</div></section>`).join('')}</div>`, options); document.querySelectorAll('[data-profile]').forEach(b => b.onclick = () => { notice('Presiona una tecla para ' + b.dataset.action); inputs.capture = code => { const duplicate = Object.entries(inputs.controls).some(([p, vals]) => Object.entries(vals).some(([a, v]) => v === code && (p !== b.dataset.profile || a !== b.dataset.action))); if (duplicate) {
    notice('Esa tecla ya está asignada.');
    return;
} inputs.controls[b.dataset.profile][b.dataset.action] = code; writeLocal('muweb.controls', inputs.controls); keyOptions(); }; }); }
function preferences() { const checkbox = (k, t) => `<label class="field inline">${t}<input type="checkbox" data-setting="${k}" ${settings[k] ? 'checked' : ''}></label>`; const select = (k, t, vals) => `<label class="field">${t}<select data-setting="${k}">${vals.map(([v, l]) => `<option value="${v}" ${settings[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`; const range = (k, t, min, max) => `<label class="field">${t}<input type="range" data-setting="${k}" min="${min}" max="${max}" step="${k === 'volume' ? '.05' : '1'}" value="${settings[k]}"></label>`; panel('preferencias', 'Preferencias de juego', 'Se guardan en el dispositivo y se pueden establecer por defecto desde config/game.json.', `<div class="grid"><div class="block"><h2>Combate</h2>${select('difficulty', 'Dificultad', [['easy', 'Fácil'], ['normal', 'Normal'], ['hard', 'Difícil']])}${checkbox('chests', 'Activar cofres')}${select('pause', 'Pausa al perder foco', [['host', 'Pausar partida local'], ['none', 'Continuar']])}${checkbox('showNames', 'Mostrar apodos de jugadores')}${checkbox('palette', 'Paletas alternativas compatibles')}</div><div class="block"><h2>Audio</h2>${checkbox('audio', 'Activar sonidos')}${range('volume', 'Volumen', 0, 1)}<h2>Táctil</h2>${select('touch', 'Mostrar controles', [['auto', 'Automático'], ['always', 'Siempre'], ['never', 'Nunca']])}${range('touchLeft', 'Margen izquierda', 0, 25)}${range('touchRight', 'Margen derecha', 0, 25)}${range('touchBottom', 'Margen inferior', 1, 25)}</div></div>`, options); document.querySelectorAll('[data-setting]').forEach(el => el.oninput = () => { settings[el.dataset.setting] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; writeLocal('muweb.settings', settings); }); }
function extras() { panel('extras', 'Galería MUWEB', 'Contenido complementario del proyecto; catálogo ampliable mediante JSON.', `<div class="grid">${catalog.extras.map(e => `<article class="block"><div class="kicker">${esc(e.type)}</div><h2>${esc(e.title)}</h2>${e.file ? (e.type === 'audio' ? `<audio controls preload="none" src="${esc(e.file)}" style="width:100%"></audio>` : e.type === 'video' ? `<video class="extra-media" controls src="${esc(e.file)}"></video>` : `<img class="extra-media" src="${esc(e.file)}" alt="${esc(e.title)}">`) : '<p class="muted">Sin recurso de muestra</p>'}<p class="muted">${esc(e.description)}</p></article>`).join('')}</div>`); }
function lanOptions() { if (!cap?.hostKey)
    return options(); panel('lan', 'Conexión LAN', 'Solo en la edición local. Los invitados acceden desde su navegador de PC o celular en la misma red.', `<div class="grid"><section class="block"><h2>Host · ${lan ? 'Activo' : 'Inactivo'}</h2><p class="muted">Hasta 7 invitados si solo hay 1 jugador local. Total de 8 puestos.</p><button id="host-toggle" class="primary">${lan ? 'CERRAR HOST' : 'HABILITAR HOST'}</button><div id="addresses" class="muted"></div></section><section class="block"><h2>Invitados</h2><div id="guests" class="guest-list"></div></section></div>`, options); $('#host-toggle').onclick = async () => { if (lan) {
    lan.close();
    lan = null;
    guestNames.clear();
    for (const s of seats)
        if (s.source.startsWith('guest'))
            s.source = 'off';
    lanOptions();
    return;
} try {
    const l = new Lan('host', { join(id, name) { guestNames.set(id, name); const s = seats.find(s => s.source === 'off') || seats.find(s => s.source === 'cpu'); if (s) {
            s.source = 'guest' + id;
            s.name = name;
        } updateGuestList(); if (screen === 'selección')
            notice('Invitado conectado. Vuelve a abrir la selección para asignar su puesto.'); l.publish({ serial: ++frame, phase: 'lobby' }, true); }, leave(id) { guestNames.delete(id); inputs.removeRemote(id); for (const s of seats)
            if (s.source === 'guest' + id)
                s.source = 'off'; match?.disconnect(id); updateGuestList(); }, input(id, mask) { inputs.setRemote(id, mask); }, notice, ping(id, ms) { if (ms > 500)
            badPing.set(id, (badPing.get(id) || 0) + 1);
        else
            badPing.set(id, 0); if (badPing.get(id) >= 5) {
            match?.disconnect(id);
            badPing.set(id, 0);
        } updateGuestList(); }, closed() { if (lan === l) {
            lan = null;
            guestNames.clear();
            for (const s of seats)
                if (s.source.startsWith('guest'))
                    s.source = 'off';
            if (screen === 'lan')
                lanOptions();
        } } });
    await l.open('Host', cap.hostKey || '');
    lan = l;
    lanOptions();
}
catch (e) {
    notice(e.message);
} }; updateGuestList(); }
function updateGuestList() { if (screen !== 'lan')
    return; const a = $('#addresses'), g = $('#guests'); if (!a || !g)
    return; a.innerHTML = lan ? `<p>Enlaces de invitado (misma red):</p>${lan.addresses.map(a => `<p><a style="color:#77ede0" href="${esc(a + '/guest.html')}" target="_blank" rel="noopener">${esc(a + '/guest.html')}</a></p>`).join('')}` : ''; g.innerHTML = guestNames.size ? [...guestNames].map(([id, name]) => `<div><span class="status-dot"></span>${esc(name)} · LAN ${id} · ${lan?.ping.get(id) ?? '—'} ms</div>`).join('') : '<p class="muted">No hay invitados conectados.</p>'; }
function stopBattle() { matchGeneration++; renderer?.close(); renderer = null; match = null; view = null; currentSpec = null; inputs?.clear(); }
async function startBattle(spec, remote = false) { stopBattle(); const generation = matchGeneration; currentSpec = spec; setScreen('battle', `<div class="game"><div class="arena" id="arena"></div><div class="hud" id="hud"></div><div class="battle-message" id="battle-message"></div><div class="battle-label" id="battle-label">${esc(spec.title)} · ${remote ? 'INVITADO LAN' : 'MUWEB'}</div><div class="battle-tools"><button id="full" aria-label="Pantalla completa">⛶</button>${remote ? '<button id="leave">Salir LAN</button>' : '<button id="pause">Ⅱ Pausa</button><button id="menu">Menú</button>'}</div><div class="touch" id="touch"></div><div class="overlay" id="overlay"><div class="dialog"><h2 id="overlay-title">Preparando arena</h2><p id="overlay-desc" class="muted">Cargando solo los recursos de este combate.</p><button id="resume" class="primary" hidden>Continuar</button><button id="return" hidden>Menú</button></div></div></div>`); bindFull(); touchUI($('#touch'), inputs, settings); $('#touch').classList.toggle('active', settings.touch === 'always' || settings.touch === 'auto' && touchDevice()); if (remote)
    $('#leave').onclick = () => { lan?.close(); guestLobby(); };
else {
    $('#pause').onclick = togglePause;
    $('#menu').onclick = mainMenu;
    $('#return').onclick = mainMenu;
    $('#resume').onclick = () => { if (match?.winner !== null) {
        if (spec.family === 'adventure' && match.winner === 'Misión completada' && spec.adventureIndex < spec.adventureTotal)
            return startBattle({ ...spec, adventureIndex: spec.adventureIndex + 1 });
        return startBattle(spec);
    } togglePause(); };
} try {
    const ids = new Set([...spec.seats.filter(s => s.source !== 'off').map(s => s.char), 'kfm', 'vigia']);
    const [s, cs] = await Promise.all([stage(spec.stage), Promise.all([...ids].map(async (id) => [id, await character(id)]))]);
    if (generation !== matchGeneration)
        return;
    const chars = new Map(cs);
    if (!remote) {
        match = new Match(spec, chars, s, settings);
        view = match.view();
    }
    else if (guestPending?.view)
        view = guestPending.view;
    renderer = new PhaserRenderer();
    acc = 0;
    audioId = 0;
    await renderer.open($('#arena'), s, chars, () => view, dt => { if (generation !== matchGeneration)
        return; if (!remote) {
        acc = Math.min(acc + dt, 100);
        while (acc >= 1000 / 60) {
            acc -= 1000 / 60;
            match.step(src => inputs.sample(src));
        }
        view = match.view();
        if (lan)
            lan.publish({ serial: ++frame, phase: 'battle', generation, spec, view });
    }
    else if (lan) {
        const input = inputs.sample('key1') | inputs.sample('pad1') | inputs.touch;
        lan.input(input);
    } if (view) {
        drawHUD(view, spec, chars, remote);
        playSounds(view);
    } }, settings, spec);
    if (generation !== matchGeneration)
        return;
    $('#overlay').hidden = true;
    if (remote && guestPending?.view)
        view = guestPending.view;
}
catch (e) {
    console.error(e);
    $('#overlay-title').textContent = 'No se pudo abrir la arena';
    $('#overlay-desc').textContent = e.message;
    $('#return').hidden = false;
    $('#return').onclick = remote ? guestLobby : mainMenu;
} }
let hudSignature = '', lastMessage = '';
function drawHUD(v, spec, chars, remote) { const hud = $('#hud'); if (!hud)
    return; const signature = v.fighters.map(f => f.slot + ':' + f.char + ':' + f.team + ':' + f.name).join('|'); if (hud.dataset.sig !== signature) {
    hud.dataset.sig = signature;
    const group = arr => arr.map(f => `<div class="hud-player" id="hud-${f.slot}"><div class="names"><span>${settings.showNames ? esc(f.name) + ' · ' : ''}${esc(chars.get(f.char)?.name || f.char)}</span><small id="ping-${f.slot}"></small></div><div class="life"><i></i></div><div class="energy"><i></i></div><div class="mini-stats"></div></div>`).join('');
    const sorted = v.fighters.slice().sort((a, b) => a.slot - b.slot);
    const left = spec.event === 'Battle Royale' || spec.event === 'Royal Rumble' ? sorted.filter((_, i) => i % 2 === 0) : sorted.filter(f => f.team === 1);
    const right = sorted.filter(f => !left.includes(f));
    hud.innerHTML = `<div class="hud-team">${group(left)}</div><div class="timer" id="timer">99</div><div class="hud-team right">${group(right)}</div>`;
} $('#timer').textContent = String(Math.max(0, Math.ceil(v.timeLeft / 60))).padStart(2, '0'); for (const f of v.fighters) {
    const el = $('#hud-' + f.slot);
    if (!el)
        continue;
    el.querySelector('.life i').style.width = (100 * f.life / f.maxLife) + '%';
    el.querySelector('.energy i').style.width = (100 * f.power / f.maxPower) + '%';
    el.querySelector('.mini-stats').textContent = spec.family === 'platform' ? `${f.stocks} ♥ · ${Math.round(f.damage)}%` : spec.family === 'mini' || spec.family === 'adventure' ? `${f.score} ✦` : '';
    const p = lan?.ping.get(Number(f.source.slice(5)));
    el.querySelector('small').textContent = f.source.startsWith('guest') ? `▂▅▇ ${p === undefined ? 'LAN' : p + 'ms'}` : '';
} $('#battle-message').textContent = v.message || ''; const ov = $('#overlay'); if (v.winner !== null || v.paused) {
    ov.hidden = false;
    $('#overlay-title').textContent = v.winner !== null ? `RESULTADO · ${v.winner}` : 'PAUSA';
    $('#overlay-desc').textContent = v.winner !== null ? spec.family === 'adventure' ? `Etapa ${spec.adventureIndex} / ${spec.adventureTotal}` : 'Fin de la partida' : 'Partida detenida por el anfitrión';
    if (!remote) {
        $('#resume').hidden = false;
        $('#resume').textContent = v.winner !== null ? (spec.family === 'adventure' && spec.adventureIndex < spec.adventureTotal && v.winner === 'Misión completada' ? 'Siguiente etapa' : 'Revancha') : 'Continuar';
        $('#return').hidden = false;
    }
}
else
    ov.hidden = true; }
function playSounds(v) { for (const s of v.sounds || []) {
    if (s.id <= audioId)
        continue;
    audioId = s.id;
    if (settings.audio && s.clip) {
        if (!audio.has(s.clip))
            audio.set(s.clip, new Audio(s.clip));
        const a = audio.get(s.clip).cloneNode();
        a.volume = settings.volume;
        a.play().catch(() => { });
    }
} }
function togglePause() { if (!match || match.winner !== null)
    return; match.paused = !match.paused; inputs.clear(); view = match.view(); }
function guestLobby() { stopBattle(); lan = null; guestGeneration = 0; guestSerial = -1; guestPending = null; guestOpening = false; setScreen('guest', `<section class="screen title-screen">${tools()}<div class="dialog"><div class="kicker">MUWEB / LAN</div><h2>Invitado</h2><p class="muted">Conéctate al anfitrión de la misma red.</p><label class="field">Apodo<input id="guest-name" value="Invitado" maxlength="20"></label><button id="join" class="primary" ${cap ? '' : 'disabled'}>CONECTAR</button><p id="notice" class="muted">${cap ? 'En espera de conexión.' : 'La sala LAN requiere MUWEB Host.'}</p></div></section>`); $('#join').onclick = async () => { try {
    const l = new Lan('guest', { view: receiveGuest, notice, closed() { if (lan === l)
            guestLobby(); } });
    await l.open($('#guest-name').value);
    lan = l;
    guestWaiting();
}
catch (e) {
    notice(e.message);
} }; }
function guestWaiting() { if (screen === 'battle')
    stopBattle(); setScreen('guest-wait', `<section class="screen title-screen">${tools()}<div class="dialog"><div class="kicker">LAN · CONECTADO</div><h2>Esperando al host</h2><p class="muted">Tu puesto se asigna desde el anfitrión. Cuando comience una partida, aparecerá aquí.</p><button id="disconnect">Desconectar</button><p id="notice" class="muted">Conexión establecida.</p></div></section>`); $('#disconnect').onclick = () => { lan?.close(); guestLobby(); }; }
function receiveGuest(packet) { if (packet.serial <= guestSerial)
    return; guestSerial = packet.serial; if (packet.phase !== 'battle') {
    if (screen === 'battle')
        guestWaiting();
    return;
} guestPending = packet; if (packet.generation !== guestGeneration) {
    guestGeneration = packet.generation;
    guestOpening = true;
    startBattle(packet.spec, true).then(() => { guestOpening = false; if (guestPending?.view)
        view = guestPending.view; });
}
else
    view = packet.view; }
function focusFirst() { document.querySelector('.panel-body button:not([disabled]), .panel-body select')?.focus({ preventScroll: true }); }
function menuNav(delta) { const els = [...document.querySelectorAll(screen === 'menu' ? '[data-menu]' : 'button:not([disabled]):not([hidden]),select:not([disabled])')].filter(e => e.offsetParent !== null); if (!els.length)
    return; const i = els.indexOf(document.activeElement); els[(i + delta + els.length) % els.length].focus({ preventScroll: true }); }
window.addEventListener('keydown', e => { if (inputs?.capture || e.target?.matches('input,select,textarea'))
    return; if (screen === 'battle') {
    if (e.code === 'Escape' && !isGuest && !e.repeat)
        togglePause();
    return;
} if (e.repeat && ['Enter', 'Space'].includes(e.code))
    return; if (screen === 'title' && ['Enter', 'Space', 'KeyU'].includes(e.code)) {
    e.preventDefault();
    mainMenu();
    return;
} if (['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW'].includes(e.code)) {
    e.preventDefault();
    menuNav(['ArrowDown', 'KeyS'].includes(e.code) ? 1 : -1);
}
else if (e.code === 'Enter' || e.code === 'KeyU') {
    if (document.activeElement?.tagName === 'BUTTON') {
        e.preventDefault();
        document.activeElement.click();
    }
}
else if (e.code === 'Escape') {
    e.preventDefault();
    if (screen === 'menu')
        title();
    else
        $('#back')?.click();
} });
let lastPad = 0;
function navLoop() { if (inputs) {
    const m = inputs.sample('pad1');
    if (screen !== 'battle') {
        const p = m & ~lastPad;
        if (p & 4)
            menuNav(-1);
        if (p & 8)
            menuNav(1);
        if (p & (16 | 64)) {
            if (screen === 'title')
                mainMenu();
            else
                document.activeElement?.click?.();
        }
        if (p & 32)
            $('#back')?.click();
        const g = inputs.pads()[0];
        if (g?.buttons[9]?.pressed && screen === 'title')
            mainMenu();
    }
    lastPad = m;
} requestAnimationFrame(navLoop); }
document.addEventListener('visibilitychange', () => { if (document.hidden && match && !lan && settings?.pause === 'host' && !match.paused && match.winner === null)
    togglePause(); });
async function boot() { const [_, cfg, controls, c] = await Promise.all([loadCatalog(), json('config/game.json'), json('config/controls.json'), capabilities()]); cap = c; settings = { ...baseSettings, ...cfg, ...readLocal('muweb.settings', {}) }; seats = readLocal('muweb.seats', defaultSeats()); if (!Array.isArray(seats) || seats.length !== 8)
    seats = defaultSeats(); inputs = new Inputs(readLocal('muweb.controls', controls)); navLoop(); isGuest ? guestLobby() : title(); }
boot().catch(e => { console.error(e); app.innerHTML = `<div class="boot" style="font-size:20px">No se pudo iniciar MUWEB: ${esc(e.message)}. Ejecuta el servidor local o publica web/ en GitHub Pages.</div>`; });
