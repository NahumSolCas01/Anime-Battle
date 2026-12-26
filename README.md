# Anime Battle

Juego de peleas 3 contra 3 con cartas, en 2.5D, para navegador y Android. Peleadores que parodian a personajes de anime, con nombres, colores y detalles propios. Todo está dibujado por código.

## [▶ Jugar la versión 2 en el navegador](https://nahumsolcas01.github.io/Anime-Battle/Anime-Battle-v2/)

[Versión 1](https://nahumsolcas01.github.io/Anime-Battle/Anime-Battle-v1/)

## Cómo jugar

- **Navegador, sin descargar nada:** abre https://nahumsolcas01.github.io/Anime-Battle/Anime-Battle-v2/.
- **Navegador, sin internet:** descarga el repositorio (Code → Download ZIP), descomprímelo y abre `Anime-Battle-v2/index.html` con doble clic. No necesita servidor.
- **Android 7 o posterior:** descarga `AnimeBattle-v0.2.0-android.apk` desde [Releases](https://github.com/NahumSolCas01/Anime-Battle/releases) y permite instalar apps de esa fuente.

## Actualizar desde la versión 1

Instala el APK nuevo encima del anterior, **sin desinstalar**: desinstalar borra la partida. Al abrir, el juego copia tu partida de la versión 1 y muestra cómo se llamaba y se veía cada peleador antes y ahora. La partida original no se modifica.

La partida se guarda en cada dispositivo por separado y con una copia de respaldo. En Ajustes puedes copiar un código para llevarla a otro teléfono.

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
- **Venta automática:** un peleador repetido en promoción 7 se vende al 75% de su precio. Una carta de habilidad se vende cuando el nivel más las cartas guardadas ya llegan a 10 (500 bronce, 1,000 plata, 1,500 oro).

## Ajustar el juego

Las reglas (EXP, monedas, niveles, precios, energía, torres y desafío) y los peleadores están en `Anime-Battle-v2/js/data.js`.

| Archivo de `Anime-Battle-v2` | Contenido |
| --- | --- |
| `js/data.js` | Peleadores, economía, torres y desafío |
| `js/save.js` | Partida, EXP, energía y sobres |
| `js/combat.js` | Motor de combate y rival |
| `js/draw.js` | Escenarios, clima y dibujo plano de respaldo |
| `js/gl.js`, `js/model.js` | Peleadores en 2.5D (WebGL) |
| `js/v1.js` | Nombres y diseños de la versión 1, para la comparación |
| `tools/` | Generadores de las imágenes de `img/` |
| `js/scene.js` | Pelea en pantalla, gestos y minijuegos |
| `js/ui.js` | Menús |

## Pruebas

```
node Anime-Battle-v2/tests/rules.js      # reglas del juego
node Anime-Battle-v2/tests/balance.js    # simula una partida y muestra la dificultad de cada torre
node Anime-Battle-v2/tests/e2e.js        # recorrido en navegador (necesita Playwright)
```

## Regenerar las imágenes

```
node Anime-Battle-v2/tools/arte.js      # fondos y escenarios
node Anime-Battle-v2/tools/cartas.js    # cartas; repetir si cambia el aspecto de un peleador
```

## Compilar el APK

```
node Anime-Battle-v2/apps/android/build.js    # Anime-Battle-v2/dist/android/*.apk (necesita SDK de Android 35 y JDK 17+)
```

Se firma con la clave de depuración del equipo. Para actualizar sin perder la partida, compila siempre con la misma clave (`ANIMEBATTLE_KEYSTORE`, `ANIMEBATTLE_KEYALIAS` y `ANIMEBATTLE_KEYPASS`).
