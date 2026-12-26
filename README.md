# Anime Battle

Juego de peleas 3 contra 3 con cartas, en 2D, para navegador y Android. Peleadores que parodian a personajes de anime, con nombres, colores y detalles propios. Todo está dibujado por código.

## [▶ Jugar en el navegador](https://nahumsolcas01.github.io/Anime-Battle/Anime-Battle-v1/)

## Cómo jugar

- **Navegador, sin descargar nada:** abre https://nahumsolcas01.github.io/Anime-Battle/Anime-Battle-v1/.
- **Navegador, sin internet:** descarga el repositorio (Code → Download ZIP), descomprímelo y abre `Anime-Battle-v1/index.html` con doble clic. No necesita servidor.
- **Android 7 o posterior:** descarga `AnimeBattle-v0.1.0-android.apk` desde [Releases](https://github.com/NahumSolCas01/Anime-Battle/releases) y permite instalar apps de esa fuente.

La partida se guarda en cada dispositivo por separado.

| Acción | Táctil | Teclado |
| --- | --- | --- |
| Golpe ligero (hasta 4) | Tocar | J |
| Golpe fuerte o remate | Deslizar | K |
| Bloquear | Dos dedos o botón Bloquear | L o espacio |
| Especiales | Botones 1, 2 y 3 | 1, 2 y 3 |
| Cambiar peleador | Tocar su retrato | Q y E |
| Pausa | Botón superior | Esc |

## Contenido

- 36 peleadores: 14 de oro, 14 de plata, 7 de bronce y Hagon, exclusivo del desafío. Cada uno con pasiva y 3 especiales.
- **Historia:** 15 torres de 7 peleas en 3 capítulos.
- **Desafío:** 5 módulos de 10 peleas en fácil, medio y difícil.
- **Survivor:** rondas sin fin; la vida no se recupera. Cobras al retirarte y pierdes todo si caes.
- **Tienda:** 5 sobres y peleadores sueltos.

## Ajustar el juego

Las reglas (EXP, monedas, niveles, precios, energía, torres y desafío) y los peleadores están en `Anime-Battle-v1/js/data.js`.

| Archivo de `Anime-Battle-v1` | Contenido |
| --- | --- |
| `js/data.js` | Peleadores, economía, torres y desafío |
| `js/save.js` | Partida, EXP, energía y sobres |
| `js/combat.js` | Motor de combate y rival |
| `js/draw.js` | Dibujo de peleadores y escenarios |
| `js/scene.js` | Pelea en pantalla, gestos y minijuegos |
| `js/ui.js` | Menús |

## Pruebas

```
node Anime-Battle-v1/tests/rules.js      # reglas del juego
node Anime-Battle-v1/tests/balance.js    # simula una partida y muestra la dificultad de cada torre
node Anime-Battle-v1/tests/e2e.js        # recorrido en navegador (necesita Playwright)
```

## Compilar el APK

```
node Anime-Battle-v1/apps/android/build.js    # Anime-Battle-v1/dist/android/*.apk (necesita SDK de Android 35 y JDK 17+)
```

Se firma con la clave de depuración del equipo. Para actualizar sin perder la partida, compila siempre con la misma clave (`ANIMEBATTLE_KEYSTORE`, `ANIMEBATTLE_KEYALIAS` y `ANIMEBATTLE_KEYPASS`).
