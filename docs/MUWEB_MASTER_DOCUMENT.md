# MUWEB - Documento Maestro del Proyecto

## Información General

Nombre del proyecto:

MUWEB

Significado:

MUWEB = Mugen Web

Autor:

Mugen's World

Propósito:

Crear un motor de videojuegos 2D para navegador inspirado en la filosofía de MUGEN, utilizando tecnologías modernas como TypeScript, Phaser y HTML5.

MUWEB NO busca ser un clon de MUGEN.

MUWEB busca ser una evolución moderna del concepto de MUGEN.

---

# Filosofía del Proyecto

MUWEB se basa en un principio fundamental:

Separar completamente el motor del contenido.

El motor debe ser genérico.

Los personajes, escenarios, sonidos, interfaces e intros deben existir como contenido externo y modificable.

La filosofía es similar a la de MUGEN:

- Copiar una carpeta.
- Ejecutar el juego.
- El contenido aparece automáticamente.

No se requiere recompilar el motor para agregar contenido.

---

# Objetivos Principales

1. Motor completamente modificable.
2. Soporte para mods.
3. Open Source.
4. Compatible con GitHub Pages.
5. Sin necesidad de backend.
6. Ejecutable desde navegador.
7. Posibilidad futura de exportación como aplicación de escritorio.
8. Inspirado en MUGEN pero sin sus limitaciones históricas.

---

# Tecnologías Elegidas

Lenguaje:

TypeScript

Motor gráfico:

Phaser 3

Bundler:

Vite

Editor:

Visual Studio Code

Control de versiones:

Git

Repositorio:

GitHub

Hosting:

GitHub Pages

---

# Arquitectura General

El proyecto se divide en dos grandes áreas:

Motor

Contenido

---

# Motor

El motor contiene toda la lógica del sistema.

Ubicación:

src/

El motor incluye:

- Renderizado
- Escenas
- Animaciones
- Estados
- Colisiones
- Física
- Input
- Audio
- IA
- Gestión de recursos

---

# Contenido

El contenido nunca debe vivir dentro del motor.

Ubicación:

chars/
stages/
sounds/
screenpacks/

El contenido puede modificarse sin recompilar.

---

# Estructura Actual

MUWEB/

chars/
docs/
public/
screenpacks/
sounds/
src/
stages/

README.md
package.json
vite.config.ts
index.html

---

# Estructura del Motor

src/

Game.ts

engine/
scenes/
systems/
ui/
assets/

---

# engine/

Núcleo del motor.

Contendrá:

Character
AnimationPlayer
StateMachine
Projectile
FightEngine
StageManager

---

# scenes/

Escenas principales.

BootScene
SplashScene
MainMenuScene
SelectScene
FightScene

---

# systems/

Sistemas globales.

InputSystem
CollisionSystem
AudioSystem
ResourceLoader

---

# ui/

Elementos de interfaz.

Lifebars
Menus
Loading Screens
Select Screens

---

# assets/

Recursos internos del motor.

Logo interno
Fuentes
Elementos visuales del sistema

---

# Screenpacks

Los Screenpacks representan la apariencia visual completa del motor.

Inspirado en los Screenpacks de MUGEN.

Ubicación:

screenpacks/

Ejemplo:

screenpacks/

default/
classic/
modern/

---

# Elementos de un Screenpack

Logo
Intro
Main Menu
Character Select
Fight UI
Lifebars
Game Over
Victory Screens

---

# Sistema de Intro

MUWEB soportará dos tipos de intro.

Tipo 1:

Video

intro.mp4

Tipo 2:

Intro programable

intro.json

Esto permitirá intros simples o completamente personalizadas.

---

# Personajes

Ubicación:

chars/

Ejemplo:

chars/

raziel/
scorpion/
goku/

Cada personaje será una carpeta autocontenida.

---

# Estructura Tentativa de Personaje

chars/

raziel/

character.json

animations.json

states.json

commands.json

sprites/

---

# Sustitución de Formatos de MUGEN

MUGEN

.sff
.air
.cns
.cmd
.def

MUWEB

PNG
JSON
TypeScript

---

# Estados

MUWEB conservará la filosofía de estados numéricos.

Ejemplo:

0 = Idle

20 = Walk

40 = Jump Start

50 = Jump

100 = Light Punch

200 = Heavy Punch

1000 = Special Move

---

# Modos de Juego Oficiales

MUWEB no estará limitado a un único estilo de combate.

---

## Classic Mode

Inspirado en:

Street Fighter
King of Fighters
MUGEN

Características:

Movimiento horizontal
Combate tradicional
1 vs 1

---

## Arena Mode

Inspirado en:

Final Fight
Cadillacs and Dinosaurs
Streets of Rage

Características:

Movimiento horizontal
Movimiento en profundidad
Arriba y abajo
Sensación pseudo 3D

---

## Platform Mode

Inspirado en:

Super Smash Bros

Características:

Plataformas
Caídas
Múltiples niveles de altura

---

## Adventure Mode

Inspirado en:

Metal Slug
Final Fight
Arcades clásicos

Características:

Mapas largos
Enemigos múltiples
Progresión por zonas
Jefes

---

# Escenarios Interactivos

MUWEB permitirá escenarios interactivos.

Ejemplos:

Objetos destruibles
Barriles
Vehículos
Trampas

Inspirado en:

Mortal Kombat
Injustice

---

# Escenarios Destructibles

Los escenarios podrán cambiar.

Ejemplos:

Romper una pared
Destruir un puente
Caer a otra zona

Inspirado en:

Marvel Super Heroes

---

# Plataformas

Los escenarios podrán contener plataformas.

Objetivo:

Permitir estilos de juego tipo Smash Bros.

---

# Sistema de Jugadores

MUGEN fue diseñado para dos jugadores.

MUWEB será diseñado desde el inicio para múltiples jugadores.

Arquitectura:

players[]

No:

player1
player2

---

# Límite Objetivo

Hasta 8 jugadores simultáneos.

Ejemplos:

1 vs 1

2 vs 2

4 vs 4

1 vs 7

Todos contra todos

Cooperativo

---

# Inteligencia Artificial

La IA será modular.

Cada personaje podrá definir comportamientos específicos.

---

# Online

No es prioridad inicial.

MUWEB debe funcionar completamente sin internet.

El online podrá añadirse en futuras versiones.

---

# Compatibilidad

Objetivo principal:

PC

Navegadores modernos

Chrome
Edge
Firefox

---

# Dispositivos Móviles

No prioritario.

Podrá evaluarse posteriormente.

---

# Exportación Futura

PWA

Electron

Capacitor

---

# Firma del Proyecto

MUWEB fue creado por:

Mugen's World

Autor principal:

Jairo CV

La autoría debe conservarse en:

README
CREDITS
AUTHORS
Pantalla About
Documentación oficial

---

# Versión Inicial

MUWEB 0.0.1

Objetivo:

Mostrar:

Logo MW

PRESS ENTER

Al presionar ENTER:

NOW LOADING...

Sin personajes.

Sin combate.

Sin IA.

Solo validar la arquitectura base.

---

# Visión a Largo Plazo

Construir un motor 2D moderno, extensible y orientado a la comunidad, capaz de ejecutar múltiples estilos de juego utilizando una misma arquitectura central.

MUWEB no pretende ser una copia de MUGEN.

MUWEB pretende ser la evolución moderna de la filosofía que hizo grande a MUGEN.
