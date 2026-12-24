// Peleadores, reglas de economía, torres y desafío. Todos los números del juego que se pueden ajustar están aquí.
'use strict';
const TIERS = { b: { name: 'Bronce', color: '#C4743F' }, s: { name: 'Plata', color: '#A9BACB' }, g: { name: 'Oro', color: '#F0B400' } };
const FACTIONS = {
  sol: { name: 'Estirpe Solar', stage: 'mesa' }, velo: { name: 'Valle del Velo', stage: 'bambu' }, umbra: { name: 'Guardia Umbral', stage: 'luna' },
  foso: { name: 'El Foso', stage: 'foso' }, ring: { name: 'Ring Central', stage: 'ring' }, sello: { name: 'Orden del Sello', stage: 'santuario' }, cero: { name: 'Liga Cero', stage: 'ruinas' },
};

const RULES = {
  // EXP y monedas: la primera torre va de `start` en adelante sumando `step` por pelea. Cada torre siguiente empieza en la media (redondeada) de la anterior.
  exp: { start: 1000, step: 1000 }, coins: { start: 300, step: 300 },
  // Costo de subir de nivel: el primero cuesta 1000 y se multiplica según el nivel al que se sube (hasta 5, de 6 a 10, de 11 a 30).
  levelBase: 1000, maxLevel: 30, levelMult: { b: [1.7, 1.4, 1.1], s: [2, 1.7, 1.4], g: [2, 1.7, 1.5] },
  maxPromo: 7, maxSpecial: 10, specialUnlock: [1, 5, 20],
  maxEnergy: 10, energyMinutes: 5,
  // Copia de un peleador que ya está en promoción 7: se devuelve en monedas
  dupeCoins: { b: 2500, s: 8000, g: 30000 },
  packs: {
    b: { name: 'Sobre de bronce', price: 7500, desc: '1 peleador de bronce y 2 cartas de habilidad especial' },
    s: { name: 'Sobre de plata', price: 25000, desc: '1 peleador de plata y 2 cartas de habilidad especial' },
    g: { name: 'Sobre de oro', price: 100000, desc: '1 peleador de oro y 2 cartas de habilidad especial' },
    c: { name: 'Consumibles', price: 15000, desc: '3 cartas de habilidad especial y de 1,000 a 100,000 monedas' },
    e: { name: 'Energía', price: 10000, desc: '5 cartas de energía. Cada una llena las 10 barras de un peleador' },
  },
  starters: ['pepo', 'justo', 'beto'],
};

// sp: [nombre, animación, minijuego, golpes, efecto]. Animaciones: beam, rush, slam, multi, blade, burst
// fx: burn/bleed (daño por segundo como fracción del ataque), stun, drain (barras), heal (fracción de vida), atk (mejora), weak (baja ataque), guard (reduce daño)
const F = (id, name, title, fac, tier, price, hp, atk, passive, sp, look) => ({ id, name, title, fac, tier, price, hp, atk, passive, sp, look });
const FIGHTERS = [
  // Estirpe Solar
  F('kairo', 'Kairo', 'Puño del amanecer', 'sol', 'g', 350000, 2150, 205, ['lowRage', .35, 'Con menos de 50% de vida, su ataque sube 35%.'],
    [['Palma de aurora', 'beam', 'taps', 6, {}], ['Paso de luz', 'rush', 'swipes', 7, { stun: 1.2 }], ['Amanecer total', 'beam', 'taps', 12, { burn: .35 }]],
    { b: 'm', sk: '#B97A50', hair: ['trenza', '#F3EBDD'], top: ['chaleco', '#0E8C8C', '#FFC93C'], bot: ['ancho', '#F6EFE0'], ft: '#7A4A2B', wraps: '#FFC93C', acc: ['faja'], st: 'gi', au: '#FFC93C' }),
  F('vorth', 'Vorth', 'Príncipe sin trono', 'sol', 'g', 260000, 1980, 212, ['koRage', .2, 'Gana 20% de ataque por cada compañero caído.'],
    [['Lanza carmesí', 'beam', 'timing', 4, {}], ['Lluvia de orgullo', 'multi', 'taps', 9, { burn: .25 }], ['Eclipse real', 'burst', 'taps', 6, { stun: 1.5 }]],
    { b: 'm', sk: '#D9A077', hair: ['cresta', '#6B1330'], top: ['armadura', '#39304F', '#C9A24B'], bot: ['ceñido', '#1E1A2B'], ft: '#C9A24B', gl: '#C9A24B', acc: ['capaCorta:#7E1836', 'barba'], st: 'gi', au: '#D0325A' }),
  F('umbaru', 'Umbaru', 'Guardián de jade', 'sol', 's', 85000, 1720, 142, ['regen', .008, 'Recupera 0.8% de vida por segundo mientras pelea.'],
    [['Taladro de jade', 'beam', 'timing', 3, {}], ['Raíces del templo', 'burst', 'swipes', 4, { stun: 1.4 }], ['Coloso de piedra', 'slam', 'taps', 3, { guard: .3 }]],
    { b: 'l', sk: '#6FB4A0', hair: ['cuernos', '#E9E2CF'], top: ['tunica', '#5B2E6B', '#E9E2CF'], bot: ['ancho', '#3E2250'], ft: '#C58A3A', acc: ['hombreras:#8A7F70'], st: 'gi', au: '#55E0A8' }),
  F('kelvar', 'Zar Kelvar', 'Emperador de escarcha', 'sol', 's', 90000, 1480, 160, ['specialUp', .25, 'Sus especiales hacen 25% más daño.'],
    [['Aguja helada', 'beam', 'timing', 1, { bleed: .3 }], ['Corona de astillas', 'multi', 'swipes', 8, { weak: .2 }], ['Invierno eterno', 'burst', 'taps', 5, { stun: 1.6 }]],
    { b: 's', sk: '#C9E4F2', hair: ['calvo', '#27508F'], top: ['armadura', '#27508F', '#EAF7FF'], bot: ['ceñido', '#EAF7FF'], ft: '#27508F', acc: ['coronaHielo', 'capa:#27508F'], st: 'float', au: '#8FE3FF' }),
  F('pepo', 'Pepo Brasa', 'Monje de la fogata', 'sol', 'b', 15000, 1080, 92, ['allyFaction', .15, 'Los compañeros de Estirpe Solar ganan 15% de ataque.'],
    [['Disco de brasas', 'beam', 'timing', 2, { burn: .2 }], ['Destello cegador', 'burst', 'taps', 2, { stun: 1.6 }], ['Hoguera mayor', 'beam', 'taps', 8, { burn: .3 }]],
    { b: 's', sk: '#E3AC80', hair: ['mecha', '#E2592B'], top: ['chaleco', '#A33B22', '#F4D8A0'], bot: ['ancho', '#5B3323'], ft: '#2F2430', wraps: '#F4D8A0', acc: ['cuentas'], st: 'gi', au: '#FF7A2E' }),
  // Valle del Velo
  F('remo', 'Remo Vendaval', 'Mil ecos de viento', 'velo', 'g', 280000, 2250, 190, ['revive', .3, 'Una vez por pelea, se levanta con 30% de vida al caer.'],
    [['Remolino en mano', 'rush', 'taps', 5, {}], ['Mil ecos', 'multi', 'taps', 10, {}], ['Ojo del ciclón', 'burst', 'swipes', 9, { atk: .25 }]],
    { b: 'm', sk: '#C98A5C', hair: ['revuelto', '#2F8F6B'], top: ['chamarra', '#F2F2EA', '#2F8F6B'], bot: ['normal', '#25435A'], ft: '#25435A', wraps: '#EDE6D6', acc: ['bufanda:#E94F37'], st: 'gi', au: '#7DF0C0' }),
  F('ilan', 'Ilan Corvo', 'Filo de tormenta', 'velo', 'g', 270000, 1850, 222, ['crit', .22, '22% de probabilidad de golpe crítico.'],
    [['Garra de trueno', 'rush', 'timing', 3, { stun: .8 }], ['Llama nocturna', 'beam', 'swipes', 5, { burn: .4 }], ['Juicio de tormenta', 'slam', 'timing', 7, { stun: 1.6 }]],
    { b: 'm', sk: '#EBC3A2', hair: ['lacioLargo', '#23283F'], top: ['tunica', '#4A4E86', '#DAD5F2'], bot: ['ancho', '#23283F'], ft: '#1A1C2B', wp: 'sable', acc: ['parche'], st: 'sword', au: '#8C7BFF' }),
  F('hollin', 'Maestro Hollín', 'El que copia sombras', 'velo', 's', 80000, 1500, 150, ['evade', .16, 'Esquiva 16% de los golpes básicos.'],
    [['Humo cortante', 'blade', 'swipes', 4, {}], ['Pacto de sabuesos', 'multi', 'timing', 6, { bleed: .25 }], ['Relámpago gris', 'rush', 'taps', 4, { stun: 1.3 }]],
    { b: 'm', sk: '#DDB08C', hair: ['copete', '#59606B'], top: ['chaleco', '#3C4A40', '#8E9C7B'], bot: ['normal', '#2A3038'], ft: '#1C2026', gl: '#2A3038', acc: ['mascaraBoca:#2A3038', 'mangas:#2A3038'], st: 'gi', au: '#B8C4D0' }),
  F('noctis', 'Noctis Vael', 'Tejedor de pesadillas', 'velo', 's', 82000, 1420, 158, ['weaken', .15, 'Los rivales que pelean contra él pierden 15% de ataque.'],
    [['Polvo de polilla', 'burst', 'swipes', 3, { weak: .25 }], ['Sueño rojo', 'multi', 'timing', 6, { drain: 1 }], ['Noche de tres lunas', 'burst', 'swipes', 8, { stun: 2 }]],
    { b: 's', sk: '#D8BBA8', hair: ['coleta', '#3A1D2E'], top: ['abrigo', '#2B1B2F', '#B33951'], bot: ['normal', '#1B1420'], ft: '#1B1420', acc: ['ojeras', 'polillas'], st: 'loose', au: '#E0405E' }),
  F('dalia', 'Dalia Roble', 'Puño medicinal', 'velo', 'b', 16000, 1120, 90, ['koHeal', .2, 'Al caer, cura 20% de vida a sus compañeros.'],
    [['Golpe de tronco', 'slam', 'timing', 1, { stun: .8 }], ['Savia viva', 'burst', 'taps', 2, { heal: .15 }], ['Bosque que cae', 'slam', 'taps', 4, { stun: 1.5 }]],
    { b: 's', f: 1, sk: '#A86F49', hair: ['bob', '#D8637E'], top: ['chaleco', '#7A2E43', '#F0D9C0'], bot: ['normal', '#40302C'], ft: '#2B2020', gl: '#40302C', acc: ['flor'], st: 'gi', au: '#FF9BB5' }),
  // Guardia Umbral
  F('kael', 'Kael Medianoche', 'Guardia de dos mundos', 'umbra', 'g', 290000, 2020, 208, ['comboUp', .04, 'Cada golpe seguido suma 4% de daño, hasta 40%.'],
    [['Media luna', 'blade', 'swipes', 3, {}], ['Máscara rota', 'rush', 'taps', 7, { atk: .3 }], ['Última campanada', 'blade', 'timing', 5, { bleed: .4 }]],
    { b: 'm', sk: '#E8BC95', hair: ['picosCortos', '#D9D4E8'], top: ['abrigo', '#1F2440', '#5C7CFA'], bot: ['ancho', '#1F2440'], ft: '#E9E2D0', wp: 'mandoble', acc: ['mediaMascara'], st: 'sword', au: '#5C7CFA' }),
  F('espejo', 'Lord Espejo', 'Nada es lo que ves', 'umbra', 'g', 300000, 1950, 200, ['reflect', .2, 'Devuelve 20% del daño de los golpes básicos.'],
    [['Reflejo falso', 'blade', 'swipes', 3, { weak: .2 }], ['Ataúd de cristal', 'burst', 'timing', 4, { stun: 1.6 }], ['Mundo invertido', 'multi', 'swipes', 12, { drain: 2 }]],
    { b: 'm', sk: '#EBC7A6', hair: ['peinadoAtras', '#7B5234'], top: ['abrigo', '#F3F1F8', '#9E7BD6'], bot: ['normal', '#E6E1F0'], ft: '#3C2F55', wp: 'espada', acc: ['monoculo'], st: 'loose', au: '#C9A7FF' }),
  F('nieve', 'Nieve Aras', 'Guardia de la helada', 'umbra', 's', 78000, 1450, 148, ['stunHeavy', .25, '25% de probabilidad de congelar al rival con un golpe fuerte.'],
    [['Danza de escarcha', 'blade', 'swipes', 4, {}], ['Flor de hielo', 'burst', 'timing', 2, { stun: 1.8 }], ['Avalancha blanca', 'beam', 'taps', 8, { weak: .3 }]],
    { b: 's', f: 1, sk: '#F0CDB2', hair: ['corto', '#37506B'], top: ['tunica', '#DDEBF5', '#37506B'], bot: ['ancho', '#37506B'], ft: '#EDEDED', wp: 'espada', acc: ['aretes'], st: 'sword', au: '#BDEBFF' }),
  F('ciro', 'Duque Ciro', 'Hojas de otoño', 'umbra', 's', 88000, 1550, 146, ['startPower', 1, 'Empieza la pelea con 1 barra de poder.'],
    [['Hoja suelta', 'blade', 'timing', 2, {}], ['Mil hojas', 'multi', 'taps', 12, { bleed: .3 }], ['Otoño final', 'multi', 'swipes', 14, { bleed: .4 }]],
    { b: 'm', sk: '#E5BE9C', hair: ['lacioLargo', '#5A3A22'], top: ['abrigo', '#8C3B1B', '#F0C36A'], bot: ['ancho', '#3B2418'], ft: '#2A1A12', wp: 'espada', acc: ['broche'], st: 'loose', au: '#FF9A3C' }),
  F('brann', 'Brann Látigo', 'Espada de eslabones', 'umbra', 'b', 17000, 1000, 100, ['allyFaction', .15, 'Los compañeros de Guardia Umbral ganan 15% de ataque.'],
    [['Eslabón largo', 'blade', 'swipes', 3, {}], ['Mordida de hierro', 'rush', 'taps', 5, { bleed: .2 }], ['Serpiente de acero', 'beam', 'taps', 7, { stun: 1 }]],
    { b: 'l', sk: '#9C6240', hair: ['rastas', '#2A1B18'], top: ['desnudo', '#9C6240', '#C8452E'], bot: ['ancho', '#2D2A33'], ft: '#C9B79A', wp: 'cadena', acc: ['marcas:#C8452E', 'faja'], st: 'sword', au: '#FF5B4A' }),
  // El Foso
  F('ogaro', 'Ogaro', 'La bestia mayor', 'foso', 'g', 320000, 2300, 214, ['guardBreak', .5, 'Sus golpes atraviesan la mitad del bloqueo.'],
    [['Zarpazo', 'rush', 'timing', 2, { bleed: .25 }], ['Rugido de guerra', 'burst', 'taps', 2, { atk: .35 }], ['Espalda del ogro', 'slam', 'taps', 5, { stun: 1.6 }]],
    { b: 'xl', sk: '#A8623C', hair: ['melena', '#8E1F1A'], top: ['desnudo', '#A8623C', '#5F2A1B'], bot: ['ancho', '#2A2224'], ft: null, wraps: '#3A2A28', acc: ['cicatrices', 'pieles'], st: 'brawl', au: '#FF3B2F' }),
  F('teo', 'Teo Colmillo', 'Heredero del foso', 'foso', 'g', 240000, 2050, 200, ['powerGain', .3, 'Llena sus barras de poder 30% más rápido.'],
    [['Colmillo bajo', 'rush', 'swipes', 4, {}], ['Sombra de mantis', 'multi', 'swipes', 8, {}], ['Latido extremo', 'rush', 'taps', 12, { atk: .3 }]],
    { b: 'm', sk: '#D49A6E', hair: ['rapado', '#A8552A'], top: ['desnudo', '#D49A6E', '#8C4A2E'], bot: ['corto', '#235B4E'], ft: null, wraps: '#F0EDE4', acc: ['cicatrices'], st: 'brawl', au: '#FF8A5B' }),
  F('granito', 'Don Granito', 'Un solo puñetazo', 'foso', 's', 75000, 1850, 138, ['tough', .15, 'Recibe 15% menos daño.'],
    [['Apretón', 'slam', 'timing', 1, { bleed: .35 }], ['Puño de cantera', 'rush', 'timing', 1, { stun: 1.5 }], ['Derrumbe', 'slam', 'taps', 3, { stun: 1.8 }]],
    { b: 'xl', sk: '#D7A27B', hair: ['peinadoAtras', '#1D1A1F'], top: ['saco', '#F4F1EC', '#2B7A9E'], bot: ['normal', '#F4F1EC'], ft: '#6B4226', acc: ['lentes', 'cicatrices'], st: 'loose', au: '#C9C2B5' }),
  F('shen', 'Shen Bao', 'Cuatro mil años de técnica', 'foso', 's', 76000, 1520, 152, ['blockUp', .5, 'Al bloquear recibe la mitad del daño que pasa la guardia.'],
    [['Palma de agua', 'rush', 'timing', 1, { stun: 1 }], ['Rueda de grulla', 'multi', 'swipes', 7, {}], ['Puño del dragón viejo', 'rush', 'swipes', 10, { weak: .25 }]],
    { b: 'l', sk: '#C98F62', hair: ['coletaLarga', '#1F1B24'], top: ['tunica', '#1D5A4A', '#E6C35A'], bot: ['ancho', '#16302A'], ft: '#16161C', acc: ['bigoteLargo'], st: 'gi', au: '#9BE36B' }),
  F('kuroda', 'Viejo Kuroda', 'Manos de hierro', 'foso', 'b', 18000, 1060, 96, ['crit', .15, '15% de probabilidad de golpe crítico.'],
    [['Mano cuchillo', 'rush', 'timing', 1, { bleed: .2 }], ['Cien katas', 'multi', 'taps', 8, {}], ['Puño sin maldad', 'slam', 'timing', 1, { stun: 2 }]],
    { b: 'l', sk: '#C48C62', hair: ['calvo', '#D8D4CC'], top: ['gi', '#26262E', '#D9CBA8'], bot: ['ancho', '#26262E'], ft: null, wraps: '#D9CBA8', acc: ['barbaBlanca', 'parche'], st: 'gi', au: '#FFE08A' }),
  // Ring Central
  F('gor', 'Gor Montaña', 'Seis cinturones', 'ring', 'g', 250000, 2200, 202, ['firstStrike', .4, 'Sus primeros 8 segundos en el ring hacen 40% más daño.'],
    [['Recto de oso', 'rush', 'timing', 1, { stun: 1 }], ['Avalancha de puños', 'multi', 'taps', 10, {}], ['Campeón de la cima', 'slam', 'taps', 6, { stun: 1.8 }]],
    { b: 'xl', sk: '#C98B60', hair: ['copete', '#1C1820'], top: ['desnudo', '#C98B60', '#8B5B3D'], bot: ['short', '#5B2A86', '#F2C230'], ft: '#F2C230', box: '#5B2A86', acc: ['cinturon'], st: 'box', au: '#B06BFF' }),
  F('nico', 'Nico Marea', 'El que no retrocede', 'ring', 'g', 230000, 2280, 188, ['comboUp', .05, 'Cada golpe seguido suma 5% de daño, hasta 40%.'],
    [['Gancho de muelle', 'rush', 'timing', 1, { stun: .8 }], ['Golpe de gacela', 'slam', 'timing', 2, { stun: 1.2 }], ['Vaivén de marea', 'multi', 'swipes', 14, {}]],
    { b: 'm', sk: '#E0AB80', hair: ['corto', '#3B2A22'], top: ['desnudo', '#E0AB80', '#A06B48'], bot: ['short', '#1477B8', '#FFFFFF'], ft: '#FFFFFF', box: '#E03C31', acc: ['curita'], st: 'box', au: '#4FC3FF' }),
  F('leo', 'Leo Contra', 'Reloj de pie', 'ring', 's', 70000, 1380, 160, ['counter', .5, 'Tras bloquear, su siguiente golpe hace 50% más daño.'],
    [['Jab relámpago', 'rush', 'timing', 3, {}], ['Contra perfecta', 'rush', 'timing', 1, { stun: 1.6 }], ['Doce campanas', 'multi', 'timing', 12, {}]],
    { b: 's', sk: '#EBC09A', hair: ['lacioCorto', '#15233D'], top: ['desnudo', '#EBC09A', '#AA7A58'], bot: ['short', '#F4F4F4', '#15233D'], ft: '#15233D', box: '#2A7F62', acc: [], st: 'box', au: '#6FE3B4' }),
  F('salinas', 'Tigre Salinas', 'Garra de mercado', 'ring', 's', 72000, 1560, 150, ['lowRage', .3, 'Con menos de 50% de vida, su ataque sube 30%.'],
    [['Zarpa ascendente', 'slam', 'swipes', 1, { bleed: .25 }], ['Barrio bravo', 'multi', 'taps', 9, { atk: .2 }], ['Tigre suelto', 'rush', 'taps', 8, { bleed: .35 }]],
    { b: 'm', sk: '#B87848', hair: ['mullet', '#E08B1E'], top: ['desnudo', '#B87848', '#7A4A2A'], bot: ['short', '#F08A1D', '#1E1A1A'], ft: '#1E1A1A', box: '#1E1A1A', acc: ['colmillos', 'marcas:#1E1A1A'], st: 'box', au: '#FFA62B' }),
  F('beto', 'Beto Resorte', 'Payaso del octavo asalto', 'ring', 'b', 13000, 1140, 88, ['evade', .1, 'Esquiva 10% de los golpes básicos.'],
    [['Salto de resorte', 'slam', 'timing', 1, {}], ['Mira para allá', 'burst', 'swipes', 1, { stun: 1.8 }], ['Triple resorte', 'slam', 'swipes', 3, { weak: .25 }]],
    { b: 'm', sk: '#D89C6E', hair: ['afro', '#6B3E26'], top: ['desnudo', '#D89C6E', '#9A6642'], bot: ['short', '#3BA34A', '#FFE24A'], ft: '#FFE24A', box: '#3BA34A', acc: ['curita'], st: 'box', au: '#9BE84F' }),
  // Orden del Sello
  F('indigo', 'Índigo', 'La distancia infinita', 'sello', 'g', 335000, 1900, 210, ['shield', .25, 'Entra a la pelea con un escudo del 25% de su vida.'],
    [['Polo opuesto', 'beam', 'timing', 2, { drain: 1 }], ['Punto de colapso', 'burst', 'swipes', 5, { stun: 1.3 }], ['Bóveda celeste', 'burst', 'swipes', 10, { stun: 2.2 }]],
    { b: 'm', sk: '#F0CBB0', hair: ['ondas', '#3E49C9'], top: ['abrigo', '#14142B', '#6D7BFF'], bot: ['normal', '#14142B'], ft: '#0D0D1C', acc: ['visor:#FF6BD6'], st: 'loose', au: '#6D7BFF' }),
  F('carmin', 'Rey Carmín', 'Soberano de las ofrendas', 'sello', 'g', 330000, 2000, 218, ['bleedHit', .25, '25% de probabilidad de causar sangrado con cada golpe fuerte.'],
    [['Corte invisible', 'blade', 'swipes', 5, { bleed: .3 }], ['Flecha de fuego', 'beam', 'timing', 3, { burn: .45 }], ['Altar carmesí', 'multi', 'taps', 14, { bleed: .5 }]],
    { b: 'l', sk: '#CFA08A', hair: ['picosAtras', '#EFE6DA'], top: ['desnudo', '#CFA08A', '#8E1330'], bot: ['ancho', '#EFE6DA'], ft: null, acc: ['grietas:#C2123A', 'mantoRey:#8E1330', 'terceraVista'], st: 'loose', au: '#FF2E55' }),
  F('hugo', 'Hugo Ferro', 'Corazón de yunque', 'sello', 's', 74000, 1700, 145, ['enderUp', .4, 'El golpe final de sus combos hace 40% más daño.'],
    [['Puño con eco', 'rush', 'timing', 2, {}], ['Destello negro', 'rush', 'timing', 1, { atk: .25 }], ['Yunque del alma', 'multi', 'taps', 9, { stun: 1.4 }]],
    { b: 'l', sk: '#DBA57C', hair: ['rapado', '#C98A9A'], top: ['sudadera', '#24304A', '#E0523F'], bot: ['normal', '#1A2234'], ft: '#E0523F', gl: '#8A8F9C', acc: [], st: 'gi', au: '#FF6A6A' }),
  F('saul', 'Saúl Penumbra', 'Domador de siluetas', 'sello', 's', 79000, 1440, 156, ['drainHit', .04, 'Cada golpe fuerte le quita poder al rival.'],
    [['Silueta de lince', 'beam', 'swipes', 3, {}], ['Parvada negra', 'multi', 'taps', 8, { drain: 1 }], ['Bestia sin nombre', 'slam', 'swipes', 5, { stun: 1.5 }]],
    { b: 's', sk: '#E6BD9C', hair: ['erizado', '#1C2B2B'], top: ['abrigo', '#20393A', '#5FD0C5'], bot: ['normal', '#162627'], ft: '#0F1818', acc: ['sombras'], st: 'loose', au: '#5FD0C5' }),
  F('clavel', 'Clavel Rivas', 'Martillo y remaches', 'sello', 'b', 16500, 980, 102, ['bleedHit', .2, '20% de probabilidad de causar sangrado con cada golpe fuerte.'],
    [['Remache directo', 'beam', 'timing', 3, { bleed: .2 }], ['Resonancia', 'burst', 'timing', 3, { stun: 1 }], ['Lluvia de clavos', 'multi', 'taps', 10, { bleed: .3 }]],
    { b: 's', f: 1, sk: '#D9A47C', hair: ['chongo', '#8F3D1E'], top: ['sudadera', '#2C2440', '#F2A33A'], bot: ['normal', '#2C2440'], ft: '#7A3B1E', wp: 'martillo', acc: ['cinturonHerr'], st: 'sword', au: '#FFB454' }),
  // Liga Cero
  F('nadie', 'Don Nadie', 'Contador de oficio', 'cero', 'g', 340000, 2400, 200, ['oneHit', .08, '8% de probabilidad de que un golpe básico haga triple daño.'],
    [['Golpe normal', 'rush', 'timing', 1, {}], ['Golpes normales en serie', 'multi', 'taps', 14, {}], ['Golpe en serio', 'beam', 'timing', 1, { stun: 2 }]],
    { b: 'm', sk: '#E6B890', hair: ['oficinista', '#4A3A30'], top: ['camisa', '#F7F3E3', '#C8372D'], bot: ['normal', '#6E6550'], ft: '#3A2A20', acc: ['bigote', 'toalla:#7FD1E8', 'corbata:#C8372D'], st: 'loose', au: '#FFF06B' }),
  F('fenrik', 'Fenrik', 'Cazador de campeones', 'cero', 'g', 265000, 2120, 204, ['comeback', .02, 'Cada golpe que recibe suma 2% a su ataque, hasta 40%.'],
    [['Corriente de río', 'rush', 'swipes', 6, {}], ['Mandíbula', 'rush', 'taps', 4, { bleed: .3 }], ['Forma del cazador', 'burst', 'taps', 6, { atk: .4 }]],
    { b: 'l', sk: '#C99A78', hair: ['orejasLobo', '#5E6673'], top: ['ceñido', '#2B2E3A', '#A23B4E'], bot: ['ancho', '#454B5A'], ft: '#1C1E26', acc: ['garras', 'pieles'], st: 'brawl', au: '#FF5470' }),
  F('axio', 'Axio-7', 'Prototipo incandescente', 'cero', 's', 77000, 1500, 155, ['burnHeavy', .3, '30% de probabilidad de quemar al rival con un golpe fuerte.'],
    [['Ráfaga térmica', 'beam', 'taps', 6, { burn: .25 }], ['Propulsión doble', 'rush', 'swipes', 6, {}], ['Núcleo abierto', 'beam', 'taps', 12, { burn: .45 }]],
    { b: 'm', sk: '#E7C3A5', hair: ['undercut', '#F0F0F0'], top: ['robot', '#4B5563', '#FF7A1A'], bot: ['robot', '#343B47'], ft: '#22272F', gl: '#8B95A5', acc: ['visorUnOjo'], st: 'gi', au: '#FF8A2A' }),
  F('ciclona', 'Ciclona', 'Mente en tempestad', 'cero', 's', 90000, 1300, 168, ['specialUp', .2, 'Sus especiales hacen 20% más daño.'],
    [['Piedras al aire', 'multi', 'swipes', 5, {}], ['Presión', 'burst', 'taps', 3, { stun: 1.6 }], ['Cielo en pedazos', 'slam', 'taps', 7, { weak: .3 }]],
    { b: 's', f: 1, sk: '#EFCBAA', hair: ['ondasLargas', '#7A3FD1'], top: ['abrigo', '#F2C230', '#3A2163'], bot: ['normal', '#3A2163'], ft: '#3A2163', acc: ['rocas', 'aretes'], st: 'float', au: '#C78BFF' }),
  F('justo', 'Justo Pedales', 'Repartidor de justicia', 'cero', 'b', 12000, 1200, 84, ['lowGuard', .35, 'Con menos de 40% de vida, recibe 35% menos daño.'],
    [['Casco por delante', 'rush', 'taps', 1, {}], ['Bicicletazo', 'slam', 'timing', 2, { stun: 1.2 }], ['No me rindo', 'burst', 'taps', 3, { heal: .25 }]],
    { b: 'm', sk: '#D9A57E', hair: ['casco', '#2AA5A0'], top: ['chamarra', '#F06A2A', '#F7F3E3'], bot: ['ceñido', '#2B2F38'], ft: '#F7F3E3', gl: '#2B2F38', acc: ['goggles', 'rodilleras'], st: 'gi', au: '#6FE8E0' }),
  // Exclusivo del desafío
  F('gael', 'Gael', 'El último discípulo', 'sol', 'g', 0, 2100, 210, ['lastStand', .5, 'Si es el último en pie de su equipo, su ataque sube 50%.'],
    [['Corte de un brazo', 'blade', 'timing', 2, {}], ['Lluvia sobre ruinas', 'multi', 'taps', 10, { stun: 1 }], ['Promesa al mañana', 'beam', 'taps', 12, { atk: .4 }]],
    { b: 'm', sk: '#D29A70', hair: ['corto', '#4A4F78'], top: ['gi', '#6A4C93', '#8CE8FF'], bot: ['ancho', '#2E2A45'], ft: '#B9A27C', acc: ['brazoEnergia', 'cicatrizOjo', 'capaRota:#3D3557'], st: 'gi', au: '#8CE8FF' }),
];
const BY_ID = Object.fromEntries(FIGHTERS.map((f) => [f.id, f]));
const POOL = (t) => FIGHTERS.filter((f) => f.tier === t && f.price > 0);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Recompensa de la pelea `i` del bloque `n` (torre o módulo, desde 0) con `len` peleas. */
function reward(rule, n, i, len) {
  let start = rule.start; for (let k = 0; k < n; k++) start = Math.round(start + rule.step * (len - 1) / 2);
  return start + rule.step * i;
}
/** EXP para pasar del nivel `l` al `l + 1`. */
const LEVEL_COST = Object.fromEntries(Object.entries(RULES.levelMult).map(([t, m]) => {
  const out = [0, RULES.levelBase]; let c = RULES.levelBase;
  for (let to = 3; to <= RULES.maxLevel; to++) { c *= to <= 5 ? m[0] : to <= 10 ? m[1] : m[2]; out.push(Math.round(c)); }
  return [t, out];
}));

/** Arma `count` peleas de 3 rivales con el reparto {b, s, g}. Las cartas más raras quedan en las últimas peleas y no se repiten dentro de un equipo. */
function lineups(seed, count, mix, boss) {
  const r = rng(seed), tiers = [...'b'.repeat(mix.b), ...'s'.repeat(mix.s), ...'g'.repeat(mix.g)], order = { b: 0, s: 1, g: 2 };
  tiers.map((t, i) => [t, order[t] * 2.2 + r() * 3]).sort((a, b) => a[1] - b[1]).forEach((x, i) => { tiers[i] = x[0]; });
  const fights = [];
  for (let i = 0; i < count; i++) {
    const team = [];
    if (boss && i === count - 1) team.push(...boss); // el jefe pelea al final del equipo
    for (const t of tiers.slice(i * 3, i * 3 + 3).slice(0, 3 - team.length)) { const p = POOL(t).filter((f) => !team.includes(f.id)); team.unshift(p[Math.floor(r() * p.length)].id); }
    fights.push(team);
  }
  return fights;
}
// Reparto de los 21 rivales de cada torre
const MIX = [[20, 1, 0], [18, 3, 0], [16, 5, 0], [14, 7, 0], [12, 9, 0], [5, 14, 2], [3, 15, 3], [2, 14, 5], [1, 13, 7], [0, 12, 9], [0, 9, 12], [0, 6, 15], [0, 3, 18], [0, 0, 21], [0, 0, 21]];
const TOWER_NAMES = ['Torre del barrio', 'Torre de los gremios', 'Torre del mercado', 'Torre de la feria', 'Torre del puente', 'Torre del astillero', 'Torre de la niebla', 'Torre de los faroles', 'Torre del reloj', 'Torre del acantilado', 'Torre del trueno', 'Torre de cristal', 'Torre del eclipse', 'Torre de los campeones', 'Torre del amanecer'];
const CHAPTERS = ['La convocatoria', 'La liga de plata', 'La corona de oro'];
const TOWERS = MIX.map(([b, s, g], n) => {
  const stages = Object.values(FACTIONS).map((f) => f.stage), energy = n < 3 ? 1 : n < 10 ? 2 : 3;
  const teams = lineups(1000 + n * 77, 7, { b, s, g }, n === 14 ? ['nadie', 'ogaro', 'kairo'] : null);
  return { n, name: TOWER_NAMES[n], chapter: Math.floor(n / 5), energy, fights: teams.map((team, i) => {
    const lvl = n === 0 ? 1 + i * .5 : n === 1 ? 4 + i * .4 : 6 + (n - 2) * .68 + i * .12;
    return { team: team.map((id) => ({ id, lvl: Math.max(1, Math.round(lvl)), promo: 0 })), exp: reward(RULES.exp, n, i, 7), coins: reward(RULES.coins, n, i, 7), energy, ai: Math.min(.75, .05 + n * .045 + i * .012), stage: stages[(n * 3 + i) % 7] };
  }) };
});

const DIFFS = ['Fácil', 'Medio', 'Difícil'];
// El desafío usa la misma regla de recompensas. Cada dificultad continúa la serie donde terminó la anterior.
const CHALLENGE = { id: 'gael', diffs: DIFFS.map((name, d) => ({ name, modules: [[26, 4, 0], [22, 8, 0], [0, 26, 4], [0, 22, 8], [0, 0, 30]].map(([b, s, g], m) => {
  const energy = m < 2 ? 1 : m < 4 ? 2 : 3, n = d * 5 + m, promo = d === 0 ? 0 : d === 1 ? (m === 4 ? 1 : 0) : m === 4 ? 2 : m >= 2 ? 1 : 0;
  const stages = Object.values(FACTIONS).map((f) => f.stage);
  return { m, energy, fights: lineups(9000 + d * 500 + m * 31, 10, { b, s, g }, m === 4 ? ['gael'] : null).map((team, i) => {
    const lvl = [3, 9, 13][d] + m * [2.2, 1.7, 1.5][d] + i * .15, last = m === 4 && i === 9;
    return { team: team.map((id) => ({ id, lvl: Math.round(lvl), promo: last && id === 'gael' ? [0, 2, 3][d] : promo })), exp: reward(RULES.exp, n, i, 10), coins: reward(RULES.coins, n, i, 10), energy, ai: Math.min(.85, .12 + d * .16 + m * .07 + i * .01), stage: last ? 'ruinas' : stages[(m * 2 + i + d) % 7] };
  }) };
}) })) };

const SURVIVOR = { energy: 2, round(n) { // n desde 1
  const t = Math.min(14, Math.floor((n - 1) / 2)), [b, s, g] = MIX[t], r = Math.random, team = [];
  while (team.length < 3) { const x = r() * 21, tier = x < b ? 'b' : x < b + s ? 's' : 'g', p = POOL(tier).filter((f) => !team.includes(f.id)); team.push(p[Math.floor(r() * p.length)].id); }
  const lvl = Math.min(30, Math.round(1 + n * .75)), promo = Math.min(7, Math.max(0, Math.floor((n - 25) / 5))), st = Object.values(FACTIONS);
  return { team: team.map((id) => ({ id, lvl, promo, hpMul: .7 })), exp: 1000 * n, coins: 300 * n, energy: 0, ai: Math.min(.85, .1 + n * .03), stage: st[Math.floor(r() * 7)].stage };
} };
