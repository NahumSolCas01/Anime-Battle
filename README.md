# Anime Battle

Juego de peleas 3 contra 3 con cartas, en 2D, para navegador y Android. Personajes, nombres, técnicas y escenarios originales, dibujados por código.

## Cómo jugar

- **Navegador, sin instalar nada:** descarga el repositorio (Code → Download ZIP), descomprímelo y abre `index.html` con doble clic. No necesita servidor ni internet.
- **Android 7 o posterior:** instala `AnimeBattle-v0.1.0-android.apk`.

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

- 36 peleadores: 14 de oro, 14 de plata, 7 de bronce y Gael, exclusivo del desafío. Cada uno con pasiva y 3 especiales.
- **Historia:** 15 torres de 7 peleas en 3 capítulos.
- **Desafío:** 5 módulos de 10 peleas en fácil, medio y difícil.
- **Survivor:** rondas sin fin; la vida no se recupera. Cobras al retirarte y pierdes todo si caes.
- **Tienda:** 5 sobres y peleadores sueltos.

## Ajustar el juego

Las reglas (EXP, monedas, niveles, precios, energía, torres y desafío) y los peleadores están en `js/data.js`.

| Archivo | Contenido |
| --- | --- |
| `js/data.js` | Peleadores, economía, torres y desafío |
| `js/save.js` | Partida, EXP, energía y sobres |
| `js/combat.js` | Motor de combate y rival |
| `js/draw.js` | Dibujo de peleadores y escenarios |
| `js/scene.js` | Pelea en pantalla, gestos y minijuegos |
| `js/ui.js` | Menús |

## Pruebas

```
node tests/rules.js      # reglas del juego
node tests/balance.js    # simula una partida y muestra la dificultad de cada torre
node tests/e2e.js        # recorrido en navegador (necesita Playwright)
```

## Compilar el APK

```
node apps/android/build.js    # dist/android/*.apk (necesita SDK de Android 35 y JDK 17+)
```

Se firma con la clave de depuración del equipo. Para actualizar sin perder la partida, compila siempre con la misma clave (`ANIMEBATTLE_KEYSTORE`, `ANIMEBATTLE_KEYALIAS` y `ANIMEBATTLE_KEYPASS`).
