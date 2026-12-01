# Arquitectura propuesta y aplicada en el preview

## Decisión principal: compatibilidad en el borde, motor propio en el centro

No se duplican motores para recursos migrados y nativos. Ambos producen entidades y animaciones que consume el mismo motor de simulación. El adaptador MUGEN se mantiene independiente; la ruta nativa define directamente parámetros, movimientos y animaciones por nombre. No se pretende que la ruta nativa aprenda o reproduzca la sintaxis CNS. Los recursos convertidos y nativos comparten catálogos; cada uno declara su origen y su manifiesto. Los originales sin convertir no son necesarios en ejecución y deberían mantenerse fuera del contenido publicado (por ejemplo en un directorio de trabajo del migrador).

```text
MUWEB-v02/
├─ web/                   # edición estática y núcleo reutilizable
│  ├─ index.html           # entrada del juego
│  ├─ guest.html           # entrada para invitados; exige host local
│  ├─ src/
│  │  ├─ core/            # catálogo, entradas, simulación y reglas
│  │  ├─ compat/          # adaptador MUGEN del preview 0.1
│  │  ├─ render/          # adaptador de presentación Phaser
│  │  ├─ net/             # conexión y transporte de entradas/snapshots
│  │  ├─ ui/              # estilos web y HUD
│  │  └─ main.js          # composición de UI, navegación y servicios
│  ├─ chars/              # kfm (mugen) y vigia (native)
│  ├─ stages/             # stage0 (mugen) y nexus (native)
│  ├─ config/             # JSON de preferencias por defecto y controles
│  ├─ extras/             # catálogo de galería
│  ├─ sounds/             # muestras comunes
│  └─ vendor/             # Phaser autocontenido + licencias
├─ desktop/               # host HTTP, Electron, preload aislado
├─ tests/                 # Node test runner
├─ docs/
├─ vite.config.js         # flujo de compilación opcional
└─ package.json
```

### Responsabilidades

| Archivo | Responsabilidad |
|---|---|
| `core/content.js` | Catálogos, carga asíncrona de recursos, resolución de animaciones nativas/migradas. |
| `compat/mugen.js` | Validación y compilación de un subconjunto de triggers, controladores, CMD y animaciones ya convertidas. Recuperado del bundle 0.1; nombres internos cortos son deuda técnica reconocida. |
| `core/match.js` | Estado, tick fijo, luchadores, colisión, CPU, reglas de cada modalidad y snapshot serializable. No depende del render. |
| `core/inputs.js` | Normalización de teclado, mando, toque y remoto en una máscara de ocho bits. |
| `render/phaser-renderer.js` | Representación visual de las entidades; sin autoridad sobre el resultado. Las imágenes se cargan antes de entrar a la arena y se reutilizan durante ella. |
| `net/lan.js` | WebRTC y fallback HTTP/SSE, secuencias de inputs y snapshots, medición orientativa de RTT. |
| `main.js` | Navegación, pantallas, persistencia de ajustes y conexión de servicios. En próximos sprints dividir pantallas en módulos y reglas en estrategias de modalidad. |
| `desktop/host.mjs` | Servir archivos, señalización y retransmisión de respaldo. No contiene simulación ni base de datos. |

### Ciclo de una batalla

```text
Teclado / Gamepad / Táctil / LAN
                  │
                  ▼
             Inputs (bits)
                  │
                  ▼
        Match.step() a 60 ticks/s objetivo
           ├─ adaptador MUGEN (solo migrados)
           ├─ máquina de estados nativa (propios)
           ├─ física, colisiones y reglas de modo
           └─ estado serializable / view()
                  │
       ┌──────────┴───────────┐
       ▼                      ▼
   Phaser + HUD web     Snapshot a invitados
                              │
                         Phaser + HUD web
```

### Contenido: catálogo y manifiestos

La clave `origin` se declara en los catálogos de `chars/` y `stages/`. Para publicar un personaje nativo, crea `chars/<id>/character.json`, sus sprites PNG y registra el paquete. Las propiedades `animations`, `moves`, `movement` e `interactions` definen acciones por nombre en vez de números mágicos. Los frames guardan duración en ticks. Para un recurso migrado, el migrador futuro debe transformar los archivos originales a JSON y PNG compatibles; el adaptador actual no lee `.sff`, `.air`, `.cmd`, `.cns` originales.

Los stages declaran capacidades (fight/platform/adventure/mini), dimensiones, suelo y elementos. La selección filtra según el modo. El escenario clásico solo soporta combate lineal; el nativo admite las cuatro familias en este prototipo. La futura lógica de stages deberá ser un sistema de entidades/eventos declarativos con validación y límites, no ejecución arbitraria de JavaScript de terceros.

### Diseño de carga y memoria

El HTML solo arranca módulos; Phaser se importa al entrar en la primera batalla. Los JSON y sprites se cargan cuando se requieren. El preview precarga ambos personajes de muestra para los modos que pueden invocar un rival y para probar coexistencia; en una biblioteca grande se debe restringir a roster y oleadas planificadas. Se conserva la caché de datos de personajes y se destruye la instancia de Phaser al abandonar la pelea. La recoloración exacta se realiza sobre texturas solo al crear la arena. Próximas mejoras: presupuesto y caché LRU de texturas/sonidos, perfilado de tiempo de frame, atlas opcionales generados para distribución sin perder PNG editables, sincronización por hashes, interpolación y WebGL si las mediciones justifican el cambio. Los 60 FPS no se garantizan por utilizar web.

### LAN y publicación

El host tiene autoridad; invitado solicita recursos de la misma URL y procesa la presentación local. WebRTC usa red local sin STUN/TURN externo en esta versión; el servidor intercambia ofertas/respuestas y reenvía mensajes si falla el canal directo. No se transmite video. No hay una base de datos de combate. Se admiten hasta ocho participantes de juego y hasta siete sesiones invitadas. Los perfiles persistentes residen en `localStorage`; se podría extraer un puerto de persistencia e implementar SQLite en el escritorio si hay requisitos futuros de datos complejos. La edición web estática no activa la opción LAN.

### Pendientes recomendados en orden

1. Recuperar el repositorio original si contiene código fuente adicional; comparar con esta reconstrucción antes de sustituirlo.
2. Probar y perfilar en PC Windows, dos equipos LAN y móvil. Corregir problemas de render, inputs, desconexiones y sincronización. Compilar instalador real.
3. Formalizar esquemas JSON y convertir el adaptador anterior a código TypeScript con nombres descriptivos y pruebas de conformidad por controlador.
4. Ampliar el motor de combate y el migrador SFF/AIR/CMD/CNS/DEF con corpus de chars y stages de las cuatro variantes objetivo. No migrar screenpacks, lifebars ni fonts.
5. Completar reglas específicas de las modalidades, torneos, Z-axis, objetos, scripts de etapas y cinemáticas. Modularizar UI y reglas mediante estrategias.
6. Android nativo: reutilizar el contrato JSON/PNG, no un segundo migrador. Implementar runtime propio o interoperabilidad común tras definir el protocolo y la semántica del contenido.
