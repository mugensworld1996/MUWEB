# Verificación de la reconstrucción

Entorno: Node.js 22.16.0, Chromium disponible en Linux. Fecha: 01/12/2026.

## Verificado

- `node --check` en todos los módulos JS/MJS/CJS de aplicación, servidor y pruebas.
- `npm test`: 21/21 pruebas aprobadas. El runner simula hasta 1200 ticks en los modos de las dos familias, incluyendo Arcade, verifica estado finito y serialización; verifica ocho luchadores, inputs, pausa, daño nativo a migrado, eliminación de invitado, interacción con cofre y orbes. Ver `tests/`.
- Prueba del servidor real por HTTP con sesiones SSE: acceso a archivos, autenticación del host, siete invitados, rechazo del octavo, transmisión de máscara de entrada a host, control de roles y reutilización de cupo al desconectar. No mide RTT ni usa WebRTC real.
- Chromium: prueba aislada en memoria, usando exactamente los módulos de aplicación y Phaser (transformación de módulos para el entorno de prueba) y los recursos originales del paquete. Se verificó pantalla de título, menú, selección, creación de canvas, actualización de HUD/tiempo, controles de teclado básicos y arena de plataformas. Audio simulado. La ejecución fue en un único navegador y no prueba el despliegue HTTP real en Chromium.

## No verificado

- El Chromium del entorno rechazó localhost (`ERR_BLOCKED_BY_ADMINISTRATOR`). No se pudo probar la navegación HTTP real del navegador, la conexión WebRTC de dos clientes físicos, ni la sincronización de extremo a extremo. Las pruebas HTTP de Node y de interfaz aislada son independientes; no sustituyen dicha prueba.
- No se instaló Electron ni se generó un instalador de Windows. Los scripts y configuración NSIS son entregables fuente, no binarios compilados.
- No se compiló Vite. Se entrega también la edición estática de módulos ES sin Vite para su publicación.
- No se midieron FPS en equipos de gama baja, latencia, consumo RAM o CPU, ni se probaron mandos físicos, multitáctil en teléfono real o una aplicación Android.

## Reproducir en Windows

1. `npm test` para reproducir las 21 pruebas.
2. `npm start`, abrir http://127.0.0.1:8080, verificar VS KFM/Vigía y Arena de plataformas, probar ambos perfiles de teclado y los mandos.
3. En Preferencias, habilitar controles táctiles Siempre o usar un teléfono. Verificar pulsación simultánea, arrastre y márgenes.
4. Habilitar host desde Opciones. Usar un segundo navegador en otra PC o móvil, asignar su cupo, iniciar VS. Verificar input y estado, cambiar de modo sin cerrar la sala y desconectar. Repetir hasta ocho luchadores con una combinación de mandos/teclados/invitados. Registrar ping y uso de CPU/RAM. No publicar el host en Internet.
5. `npm install`, `npm run desktop`, probar pantalla completa/ventana y Salir. `npm run dist:win` para producir y probar instalador.
