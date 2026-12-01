# MUWEB · Preview 0.2

**Mugens World — motor 2D modular**. Reconstrucción funcional sobre el HTML de Kung Fu Man (preview 0.1) recuperado de la conversación. No es una recuperación exacta de la v0.2 que se estaba elaborando en los chats anteriores.

## 1. Probar en Windows (sin instalar dependencias npm)

Requiere Node.js instalado. Descomprime este proyecto, ejecuta `INICIAR_HOST.bat` y abre `http://127.0.0.1:8080`. Alternativamente, desde la terminal de Visual Studio Code:

```bash
npm start
```

No hace falta `npm install` para este modo: Phaser está incluido como dependencia web recuperada, y el servidor usa módulos nativos de Node.js. No abras `web/index.html` por `file://`: la web necesita HTTP para cargar módulos y JSON.

En la pantalla de título pulsa **Presione Start**. Para empezar, selecciona **VS Pelea → Comenzar**. Se incluyen Kung Fu Man (migrado, autor Elecbyte) y Vigía (ejemplo nativo de MUWEB), así como Training Room y Ciudad Nexus. Los escenarios, sprites, sonidos y datos son archivos separados, no contenido comprimido en un único HTML.

**Controles predeterminados:** P1 WASD (movimiento/salto), J/K (puños), U/I (patadas). P2 flechas y teclado numérico 1/2/4/5. Esc pausa. Pueden configurarse cuatro perfiles de teclado y cuatro mandos estándar; la cantidad de dispositivos físicos reconocidos depende de navegador/SO. En móviles, controles táctiles automáticos con márgenes configurables; los botones permiten arrastre y pulsaciones simultáneas por diseño. Los controles también permiten navegar por menús (W/S, flechas, Enter/U, mando 1).

## 2. LAN: los invitados son puestos de control, no un modo independiente

1. En la PC anfitriona ejecuta el host y abre `http://127.0.0.1:8080`.
2. En MUWEB entra a **Opciones → Conexión LAN → Habilitar host**.
3. Comparte con tus invitados la URL `/guest.html` mostrada en pantalla. Todos deben estar en la misma red o en una VPN configurada por ellos.
4. Cada invitado escribe su nombre; en **Jugadores** o en la selección del modo puedes asignar su mando LAN, equipo y personaje. El límite de participantes en combate es ocho, de uno a cuatro por equipo; el servidor admite hasta siete sesiones invitadas además del anfitrión. Los invitados sin asiento no controlan un luchador. Un invitado que entra durante la partida deberá ser asignado antes de la siguiente partida.
5. El invitado carga los mismos archivos desde el servidor del host y dibuja su propia escena. No se envía video, ni se necesita copiar todo el proyecto a su equipo. El anfitrión calcula la simulación y envía snapshots, el invitado solo remite máscaras de entrada. Se intenta WebRTC directo con DataChannels; HTTP/SSE es el transporte alternativo. El motor apunta a 60 ticks/s; el envío de snapshots está limitado a 20 Hz en esta versión. No se ha medido la latencia real de extremo a extremo.

Si Windows pregunta por el firewall, permite el servidor solo en redes privadas de confianza. No abras el puerto en el router ni publiques el servidor LAN en Internet: es un prototipo de red local, no un servicio público endurecido. La pérdida de conexión elimina al luchador durante la partida sin detener a los demás. Se muestra la latencia estimada; tras cinco mediciones consecutivas superiores a 500 ms se elimina el luchador (parámetro experimental).

## 3. Publicar en GitHub Pages

Copia **todo el contenido de `web/`** a la raíz del repositorio/sitio o a la carpeta de publicación que configures. `index.html` debe quedar junto a `src/`, `vendor/`, `chars/`, `stages/`, `config/`, `extras/` y `sounds/`. No copies `desktop/` para el despliegue público. La versión estática detecta que no hay host local y desactiva la opción LAN. No requiere base de datos, CDN, ni servidor PHP.

Opcionalmente, si quieres retomar tu flujo de trabajo Vite, se incluye `vite.config.js`. Instala dependencias con `npm install` y usa `npm run dev:web` o `npm run build:web`. La configuración está preparada para copiar los catálogos y recursos dinámicos a `dist/`, pero no fue compilada aquí; para publicar ahora, la opción más directa es `web/` sin empaquetar.

## 4. Edición de escritorio (código preparado; instalador aún no compilado)

En Windows, ejecuta `INICIAR_ESCRITORIO.bat`. La primera vez instala Electron y las herramientas de empaquetado desde npm, luego abre la misma web dentro de una ventana de escritorio. Requiere Internet para instalar dependencias. También puedes ejecutar:

```bash
npm install
npm run desktop
npm run dist:win
```

`dist:win` está configurado para producir un instalador NSIS en `release/`. El código usa BrowserWindow con aislamiento de contexto y un servidor HTTP interno en el puerto 8080, sin barras del navegador; el icono de fullscreen y Salir actúan sobre la ventana. Cierra el servidor de `npm start` antes de lanzar Electron para que el puerto esté libre. No se generó ni comprobó un EXE de Windows en este entorno.

## 5. Personalización

- `web/chars/index.json`: catálogo unificado de luchadores. `origin: mugen` identifica un paquete convertido; `origin: native`, un paquete propio.
- `web/chars/vigia/character.json`: animaciones por nombre, propiedades y movimientos declarativos independientes de CNS/CMD/AIR.
- `web/chars/kfm/`: recursos convertidos del anterior preview, con grupos y elementos PNG, ejes, animaciones y lógica JSON.
- `web/stages/index.json`: catálogo unificado de escenarios y capacidades. Los modos consultan las capacidades para seleccionar escenarios compatibles.
- `web/config/game.json` y `controls.json`: valores predeterminados. Las modificaciones desde opciones se guardan por origen web en `localStorage`; borra los datos del sitio si necesitas volver a los valores de archivo. SQLite queda para una posible futura capa de persistencia del host, nunca para cada tick.
- `web/extras/index.json`: catálogo de artes, audio, videos y páginas de historieta. Incluye dos artes de muestra y un sonido; no incluye un video real ni una historieta real.

## 6. Estado de la entrega

- Motor de combate compartido: KFM convertido y personaje nativo; animaciones, colisiones, ataques, vida, energía, bloqueo elemental, CPU y variantes de paleta de KFM.
- Arcade simplificado (tres rivales), VS y seis eventos por familia (Battle Royale, Survival, Royal Rumble, Torneo simplificado de rondas sucesivas, Training, Watch). Arena de plataformas con vidas, daño acumulado y caídas. Aventura con hasta cuatro protagonistas, enemigos, cofres y salida; permite repetir la muestra hasta cinco etapas. Minijuego de recolección. No constituyen aún la implementación completa de las especificaciones de cada modo.
- Interfaz web de pantalla completa con HUD propio, sin screenpacks MUGEN, nombres configurables, configuración de jugadores y LAN global, pantalla de título y galería.
- No incluye todavía el migrador universal de WinMUGEN/MUGEN 1.0/1.1/IKEMEN GO, ni compatibilidad completa con sus controladores. Tampoco incluye un eje Z navegable, app Android nativa, rollback/predicción de red, objetos complejos, torneos completos, cinemáticas de personajes, o instalador compilado. Las futuras extensiones deben vivir en módulos del motor y en contenido nativo, no en una imitación rígida de MUGEN.

## 7. Pruebas

```bash
npm test
```

21 pruebas automatizadas aprobadas en Node.js 22: simulaciones de las familias de modos, ocho luchadores mixtos, daño, desconexión, cofres, orbes, API HTTP/SSE, siete invitados y liberación de sesiones. También se probó la interfaz y el render Phaser en Chromium con un entorno aislado en memoria (título, menú, selección, combate y plataformas). La política del navegador del entorno impidió navegar a localhost, por lo que **no** se verificó una sesión WebRTC real entre equipos ni el funcionamiento real de la ventana Electron. Tampoco se midieron FPS de hardware o latencia de red.

Consulta `docs/ARQUITECTURA.md` y `docs/PRUEBAS.md` para más detalles. El bundle Phaser conserva las licencias recuperadas en `web/vendor/LICENSES.json`. Los assets existentes de KFM y Training Room conservan su autoría original; revisa sus condiciones de redistribución antes de un lanzamiento público.
