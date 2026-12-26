// Peleadores, reglas de economía, torres y desafío. Todos los números del juego que se pueden ajustar están aquí.
'use strict';
const VERSION = '0.2.0';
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
  // Venta automática al abrir un sobre. Peleador en promoción 7: 75% de su precio en la tienda.
  // Carta de habilidad: se vende cuando el nivel de la habilidad más las cartas guardadas ya llegan a `maxSpecial`. El precio depende del rango del peleador.
  sellFighter: .75, sellCard: { b: 500, s: 1000, g: 1500 },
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
// El id no se muestra y no debe cambiar: las partidas guardadas lo usan.
const F = (id, name, title, fac, tier, price, hp, atk, passive, sp, look) => ({ id, name, title, fac, tier, price, hp, atk, passive, sp, look });
const FIGHTERS = [
  // Estirpe Solar
  F('kairo', 'Kokun', 'Puño del amanecer', 'sol', 'g', 350000, 2150, 205, ['lowRage', .35, 'Con menos de 50% de vida, su ataque sube 35%.'],
    [['Palma de aurora', 'beam', 'taps', 6, {}], ['Paso de luz', 'rush', 'swipes', 7, { stun: 1.2 }], ['Amanecer total', 'beam', 'taps', 12, { burn: .35 }]],
    { b: 'm', sk: '#EDBB92', hair: ['palmera', '#1D2747'], iris: '#1D2747', top: ['dogi', '#7CC8F2', '#FFFFFF'], bot: ['ancho', '#7CC8F2'], ft: '#F4F6FA', wraps: '#FFFFFF', acc: ['emblema:#FFFFFF'], st: 'gi', au: '#FFC93C' }),
  F('vorth', 'Vetega', 'Príncipe sin trono', 'sol', 'g', 260000, 1980, 212, ['koRage', .2, 'Gana 20% de ataque por cada compañero caído.'],
    [['Lanza carmesí', 'beam', 'timing', 4, {}], ['Lluvia de orgullo', 'multi', 'taps', 9, { burn: .25 }], ['Eclipse real', 'burst', 'taps', 6, { stun: 1.5 }]],
    { b: 'm', sk: '#E2AB82', hair: ['llama', '#3B1626'], iris: '#3B1626', suit: '#8E1F3F', top: ['armadura', '#3A3B4C', '#D9A24B'], bot: ['ceñido', '#8E1F3F'], ft: '#E9D9B8', gl: '#E9D9B8', acc: ['alas:#D9A24B', 'guantes', 'capaCorta:#5B6FA8'], st: 'gi', au: '#D0325A' }),
  F('umbaru', 'Pikolán', 'Guardián de jade', 'sol', 's', 85000, 1720, 142, ['regen', .008, 'Recupera 0.8% de vida por segundo mientras pelea.'],
    [['Taladro de jade', 'beam', 'timing', 3, {}], ['Raíces del templo', 'burst', 'swipes', 4, { stun: 1.4 }], ['Coloso de piedra', 'slam', 'taps', 3, { guard: .3 }]],
    { b: 'l', sk: '#58B59A', hair: ['turbante', '#E9D3A0'], iris: '#1A1024', top: ['dogi', '#8C2F3C', '#5E1F2B'], bot: ['ancho', '#8C2F3C'], ft: '#D08A3C', wraps: '#E9D3A0', acc: ['capa:#E9D3A0', 'alas:#E9D3A0', 'orejaPunta', 'antenas', 'sinCejas', 'faja:#F0B93A'], st: 'gi', au: '#55E0A8' }),
  F('kelvar', 'Frigor', 'Emperador de escarcha', 'sol', 's', 90000, 1480, 160, ['specialUp', .25, 'Sus especiales hacen 25% más daño.'],
    [['Aguja helada', 'beam', 'timing', 1, { bleed: .3 }], ['Corona de astillas', 'multi', 'swipes', 8, { weak: .2 }], ['Invierno eterno', 'burst', 'taps', 5, { stun: 1.6 }]],
    { b: 's', sk: '#D9ECF8', hair: ['domo', '#0F8B9C'], iris: '#D2303F', top: ['escarcha', '#D9ECF8', '#0F8B9C'], bot: ['ceñido', '#D9ECF8'], ft: '#D9ECF8', acc: ['cola:#D9ECF8', 'hombreras:#0F8B9C', 'cuernosHielo', 'sinCejas', 'vendasPierna:#0F8B9C'], st: 'float', au: '#8FE3FF' }),
  F('pepo', 'Kirlin', 'Monje de la fogata', 'sol', 'b', 15000, 1080, 92, ['allyFaction', .15, 'Los compañeros de Estirpe Solar ganan 15% de ataque.'],
    [['Disco de brasas', 'beam', 'timing', 2, { burn: .2 }], ['Destello cegador', 'burst', 'taps', 2, { stun: 1.6 }], ['Hoguera mayor', 'beam', 'taps', 8, { burn: .3 }]],
    { b: 's', sk: '#F0C09A', hair: ['calvo', '#3A2A20'], iris: '#1A1024', top: ['dogi', '#F6F4EC', '#4FA3DB'], bot: ['ancho', '#F6F4EC'], ft: '#2F5C8A', wraps: '#4FA3DB', acc: ['brillo', 'puntosFrente:#D9482E', 'sinNariz'], st: 'gi', au: '#FF7A2E' }),
  // Valle del Velo
  F('remo', 'Nurato', 'Mil ecos de viento', 'velo', 'g', 280000, 2250, 190, ['revive', .3, 'Una vez por pelea, se levanta con 30% de vida al caer.'],
    [['Remolino en mano', 'rush', 'taps', 5, {}], ['Mil ecos', 'multi', 'taps', 10, {}], ['Ojo del ciclón', 'burst', 'swipes', 9, { atk: .25 }]],
    { b: 'm', sk: '#EDB98C', hair: ['puntas', '#F7CB45'], iris: '#2D7BD0', brow: '#B8862B', top: ['chamarra', '#1FA38A', '#20303C'], bot: ['normal', '#1FA38A'], ft: '#20303C', acc: ['placa:#20303C', 'bigotesGato', 'bufanda:#E94F37'], st: 'gi', au: '#7DF0C0' }),
  F('ilan', 'Sazuken', 'Filo de tormenta', 'velo', 'g', 270000, 1850, 222, ['crit', .22, '22% de probabilidad de golpe crítico.'],
    [['Garra de trueno', 'rush', 'timing', 3, { stun: .8 }], ['Llama nocturna', 'beam', 'swipes', 5, { burn: .4 }], ['Juicio de tormenta', 'slam', 'timing', 7, { stun: 1.6 }]],
    { b: 'm', sk: '#F2CFB2', hair: ['cuervo', '#1B2138'], iris: '#7A3BD0', top: ['tunica', '#3A4160', '#C9CFE8'], bot: ['ancho', '#6757A8'], ft: '#1A1C2B', wp: 'sable', acc: ['pechoAbierto', 'cuerda:#E8D9A8'], st: 'sword', au: '#8C7BFF' }),
  F('hollin', 'Kashaki', 'El que copia sombras', 'velo', 's', 80000, 1500, 150, ['evade', .16, 'Esquiva 16% de los golpes básicos.'],
    [['Humo cortante', 'blade', 'swipes', 4, {}], ['Pacto de sabuesos', 'multi', 'timing', 6, { bleed: .25 }], ['Relámpago gris', 'rush', 'taps', 4, { stun: 1.3 }]],
    { b: 'm', sk: '#EBC3A0', hair: ['plata', '#C7CED9'], brow: '#6B7280', iris: '#4A4F5C', suit: '#234A44', top: ['armadura', '#C79A4E', '#8F6A2E'], bot: ['normal', '#234A44'], ft: '#17302D', gl: '#17302D', acc: ['mascaraBoca:#17302D', 'placa:#17302D', 'placaOjo', 'tactico'], st: 'gi', au: '#B8C4D0' }),
  F('noctis', 'Itaki', 'Tejedor de pesadillas', 'velo', 's', 82000, 1420, 158, ['weaken', .15, 'Los rivales que pelean contra él pierden 15% de ataque.'],
    [['Polvo de polilla', 'burst', 'swipes', 3, { weak: .25 }], ['Sueño rojo', 'multi', 'timing', 6, { drain: 1 }], ['Noche de tres lunas', 'burst', 'swipes', 8, { stun: 2 }]],
    { b: 'm', sk: '#EBC7AE', hair: ['coletaBaja', '#231F33'], iris: '#E0263E', top: ['manto', '#3A2560', '#F2D06B'], bot: ['normal', '#1B1420'], ft: '#1B1420', acc: ['placa:#1B1420', 'ojeras', 'cuelloAlto:#3A2560', 'polillas'], st: 'loose', au: '#E0405E' }),
  F('dalia', 'Kasura', 'Puño medicinal', 'velo', 'b', 16000, 1120, 90, ['koHeal', .2, 'Al caer, cura 20% de vida a sus compañeros.'],
    [['Golpe de tronco', 'slam', 'timing', 1, { stun: .8 }], ['Savia viva', 'burst', 'taps', 2, { heal: .15 }], ['Bosque que cae', 'slam', 'taps', 4, { stun: 1.5 }]],
    { b: 's', f: 1, sk: '#F2C6A4', hair: ['bob', '#EE8FC4'], iris: '#1F9E6B', brow: '#B8568E', top: ['uniforme', '#2FA583', '#FFF3DC'], sleeveless: 1, bot: ['ceñido', '#2B3A44'], ft: '#2B3A44', gl: '#2B3A44', acc: ['banda:#FFF3DC', 'falda:#FFF3DC', 'flor'], st: 'gi', au: '#FF9BB5' }),
  // Guardia Umbral
  F('kael', 'Ikigo', 'Guardia de dos mundos', 'umbra', 'g', 290000, 2020, 208, ['comboUp', .04, 'Cada golpe seguido suma 4% de daño, hasta 40%.'],
    [['Media luna', 'blade', 'swipes', 3, {}], ['Máscara rota', 'rush', 'taps', 7, { atk: .3 }], ['Última campanada', 'blade', 'timing', 5, { bleed: .4 }]],
    { b: 'm', sk: '#F0C19A', hair: ['brocha', '#F2813A'], iris: '#6B3A1E', top: ['tunica', '#1B3A5C', '#EAF1F8'], bot: ['ancho', '#1B3A5C'], ft: '#EAF1F8', wp: 'mandoble', acc: ['mediaMascara', 'tahali:#C9302E', 'faja:#EAF1F8'], st: 'sword', au: '#5C7CFA' }),
  F('espejo', 'Zaizen', 'Nada es lo que ves', 'umbra', 'g', 300000, 1950, 200, ['reflect', .2, 'Devuelve 20% del daño de los golpes básicos.'],
    [['Reflejo falso', 'blade', 'swipes', 3, { weak: .2 }], ['Ataúd de cristal', 'burst', 'timing', 4, { stun: 1.6 }], ['Mundo invertido', 'multi', 'swipes', 12, { drain: 2 }]],
    { b: 'm', sk: '#F0CBA8', hair: ['mechon', '#6E4630'], iris: '#7A4A2A', top: ['abrigo', '#F3E7C4', '#7A4FC0'], in: '#3C2F55', bot: ['normal', '#3C2F55'], ft: '#2A2040', wp: 'espada', acc: ['monoculo', 'faja:#7A4FC0'], st: 'loose', au: '#C9A7FF' }),
  F('nieve', 'Rukina', 'Guardia de la helada', 'umbra', 's', 78000, 1450, 148, ['stunHeavy', .25, '25% de probabilidad de congelar al rival con un golpe fuerte.'],
    [['Danza de escarcha', 'blade', 'swipes', 4, {}], ['Flor de hielo', 'burst', 'timing', 2, { stun: 1.8 }], ['Avalancha blanca', 'beam', 'taps', 8, { weak: .3 }]],
    { b: 's', f: 1, sk: '#F6D6BE', hair: ['flequillo', '#1E2440'], iris: '#6A4BD0', top: ['tunica', '#2F6C9E', '#FFFFFF'], bot: ['ancho', '#2F6C9E'], ft: '#FFFFFF', gl: '#FFFFFF', wp: 'espada', acc: ['faja:#FFFFFF', 'liston:#BDEBFF'], st: 'sword', au: '#BDEBFF' }),
  F('ciro', 'Byakuro', 'Hojas de otoño', 'umbra', 's', 88000, 1550, 146, ['startPower', 1, 'Empieza la pelea con 1 barra de poder.'],
    [['Hoja suelta', 'blade', 'timing', 2, {}], ['Mil hojas', 'multi', 'taps', 12, { bleed: .3 }], ['Otoño final', 'multi', 'swipes', 14, { bleed: .4 }]],
    { b: 'm', sk: '#F0CDB0', hair: ['lacioLargo', '#2A2233'], iris: '#6B5A7A', top: ['abrigo', '#F3E4CC', '#D9642E'], in: '#6B2A22', bot: ['ancho', '#6B2A22'], ft: '#2A1A12', wp: 'espada', acc: ['horquillas:#F0C36A', 'capucha:#F0A860', 'hojas'], st: 'loose', au: '#FF9A3C' }),
  F('brann', 'Renzi', 'Espada de eslabones', 'umbra', 'b', 17000, 1000, 100, ['allyFaction', .15, 'Los compañeros de Guardia Umbral ganan 15% de ataque.'],
    [['Eslabón largo', 'blade', 'swipes', 3, {}], ['Mordida de hierro', 'rush', 'taps', 5, { bleed: .2 }], ['Serpiente de acero', 'beam', 'taps', 7, { stun: 1 }]],
    { b: 'l', sk: '#DDA57A', hair: ['colaPicos', '#B01E5C'], iris: '#7A2A1E', top: ['gi', '#21493F', '#F2E8D5'], bot: ['ancho', '#21493F'], ft: '#C9B79A', wp: 'cadena', acc: ['tribal:#2A1B18', 'sinCejas', 'banda:#F2E8D5', 'pechoAbierto', 'marcas:#2A1B18'], st: 'sword', au: '#FF5B4A' }),
  // El Foso
  F('ogaro', 'Yojiro', 'La bestia mayor', 'foso', 'g', 320000, 2300, 214, ['guardBreak', .5, 'Sus golpes atraviesan la mitad del bloqueo.'],
    [['Zarpazo', 'rush', 'timing', 2, { bleed: .25 }], ['Rugido de guerra', 'burst', 'taps', 2, { atk: .35 }], ['Espalda del ogro', 'slam', 'taps', 5, { stun: 1.6 }]],
    { b: 'xl', sk: '#C98355', hair: ['leon', '#B8371C'], iris: '#E0A020', top: ['camiseta', '#3F2D66', '#E8B84A'], bot: ['ancho', '#3F2D66'], ft: '#1C1626', acc: ['sonrisa', 'cejas', 'faja:#1C1626'], st: 'brawl', au: '#FF3B2F' }),
  F('teo', 'Bakko', 'Heredero del foso', 'foso', 'g', 240000, 2050, 200, ['powerGain', .3, 'Llena sus barras de poder 30% más rápido.'],
    [['Colmillo bajo', 'rush', 'swipes', 4, {}], ['Sombra de mantis', 'multi', 'swipes', 8, {}], ['Latido extremo', 'rush', 'taps', 12, { atk: .3 }]],
    { b: 'm', sk: '#DDA478', hair: ['alborotado', '#7E3420'], iris: '#7E3420', top: ['desnudo', '#DDA478', '#8C4A2E'], bot: ['short', '#1F8A5B', '#FFFFFF'], ft: null, wraps: '#F0EDE4', acc: ['cicatrices', 'vendasPierna:#F0EDE4'], st: 'brawl', au: '#FF8A5B' }),
  F('granito', 'Yamahana', 'Un solo puñetazo', 'foso', 's', 75000, 1850, 138, ['tough', .15, 'Recibe 15% menos daño.'],
    [['Apretón', 'slam', 'timing', 1, { bleed: .35 }], ['Puño de cantera', 'rush', 'timing', 1, { stun: 1.5 }], ['Derrumbe', 'slam', 'taps', 3, { stun: 1.8 }]],
    { b: 'xl', sk: '#DDA982', hair: ['peinadoAtras', '#1D1A1F'], top: ['saco', '#1F5E48', '#F0D9A0'], in: '#F4F1EC', bot: ['normal', '#1F5E48'], ft: '#3A2418', acc: ['lentes', 'cicatrices', 'cicatrizOjo', 'rayasTraje:#4F9478', 'corbata:#B3262E'], st: 'loose', au: '#C9C2B5' }),
  F('shen', 'Retsun', 'Cuatro mil años de técnica', 'foso', 's', 76000, 1520, 152, ['blockUp', .5, 'Al bloquear recibe la mitad del daño que pasa la guardia.'],
    [['Palma de agua', 'rush', 'timing', 1, { stun: 1 }], ['Rueda de grulla', 'multi', 'swipes', 7, {}], ['Puño del dragón viejo', 'rush', 'swipes', 10, { weak: .25 }]],
    { b: 'l', sk: '#C98F62', hair: ['coletaLarga', '#1F1B24'], iris: '#1A1024', suit: '#C22F2A', top: ['camiseta', '#C22F2A', '#F2C94C'], bot: ['ancho', '#22222C'], ft: '#16161C', acc: ['trenzada', 'cejas', 'faja:#F2C94C'], st: 'gi', au: '#9BE36B' }),
  F('kuroda', 'Dopporo', 'Manos de hierro', 'foso', 'b', 18000, 1060, 96, ['crit', .15, '15% de probabilidad de golpe crítico.'],
    [['Mano cuchillo', 'rush', 'timing', 1, { bleed: .2 }], ['Cien katas', 'multi', 'taps', 8, {}], ['Puño sin maldad', 'slam', 'timing', 1, { stun: 2 }]],
    { b: 'l', sk: '#CF9A70', hair: ['calvo', '#E4E0D8'], brow: '#8F8A82', iris: '#1A1024', top: ['gi', '#2B2F3E', '#4A5068'], bot: ['ancho', '#2B2F3E'], ft: null, acc: ['brillo', 'parche', 'bigote', 'barba', 'cicatrices', 'pechoAbierto', 'faja:#C2342E'], st: 'gi', au: '#FFE08A' }),
  // Ring Central
  F('gor', 'Katamura', 'Seis cinturones', 'ring', 'g', 250000, 2200, 202, ['firstStrike', .4, 'Sus primeros 8 segundos en el ring hacen 40% más daño.'],
    [['Recto de oso', 'rush', 'timing', 1, { stun: 1 }], ['Avalancha de puños', 'multi', 'taps', 10, {}], ['Campeón de la cima', 'slam', 'taps', 6, { stun: 1.8 }]],
    { b: 'xl', sk: '#D39A6E', hair: ['regente', '#1C1830'], iris: '#1A1024', top: ['desnudo', '#D39A6E', '#8B5B3D'], bot: ['short', '#5B2A86', '#F2C230'], ft: '#F2C230', box: '#5B2A86', acc: ['cinturon', 'cejas', 'sonrisa'], st: 'box', au: '#B06BFF' }),
  F('nico', 'Ippon', 'El que no retrocede', 'ring', 'g', 230000, 2280, 188, ['comboUp', .05, 'Cada golpe seguido suma 5% de daño, hasta 40%.'],
    [['Gancho de muelle', 'rush', 'timing', 1, { stun: .8 }], ['Golpe de gacela', 'slam', 'timing', 2, { stun: 1.2 }], ['Vaivén de marea', 'multi', 'swipes', 14, {}]],
    { b: 's', sk: '#EDBB92', hair: ['erizoCorto', '#2E2220'], iris: '#3A2A22', top: ['desnudo', '#EDBB92', '#A06B48'], bot: ['short', '#2C8FD6', '#FFFFFF'], ft: '#FFFFFF', box: '#F28A24', acc: ['curita', 'cejas'], st: 'box', au: '#4FC3FF' }),
  F('leo', 'Mitaya', 'Reloj de pie', 'ring', 's', 70000, 1380, 160, ['counter', .5, 'Tras bloquear, su siguiente golpe hace 50% más daño.'],
    [['Jab relámpago', 'rush', 'timing', 3, {}], ['Contra perfecta', 'rush', 'timing', 1, { stun: 1.6 }], ['Doce campanas', 'multi', 'timing', 12, {}]],
    { b: 'm', sk: '#F2CBA6', hair: ['lacioCorto', '#1A2B4C'], iris: '#2F7FA8', top: ['desnudo', '#F2CBA6', '#AA7A58'], bot: ['short', '#F4F4F4', '#19A08C'], ft: '#19A08C', box: '#19A08C', acc: [], st: 'box', au: '#6FE3B4' }),
  F('salinas', 'Zendo', 'Garra de mercado', 'ring', 's', 72000, 1560, 150, ['lowRage', .3, 'Con menos de 50% de vida, su ataque sube 30%.'],
    [['Zarpa ascendente', 'slam', 'swipes', 1, { bleed: .25 }], ['Barrio bravo', 'multi', 'taps', 9, { atk: .2 }], ['Tigre suelto', 'rush', 'taps', 8, { bleed: .35 }]],
    { b: 'm', sk: '#CF9464', hair: ['erizoAlto', '#5A3018'], iris: '#C77A12', top: ['desnudo', '#CF9464', '#7A4A2A'], bot: ['short', '#F59A23', '#FFF3DC'], ft: '#1E1A1A', box: '#1E1A1A', acc: ['colmillos', 'cejas', 'rayas:#1E1A1A'], st: 'box', au: '#FFA62B' }),
  F('beto', 'Kaoki', 'Payaso del octavo asalto', 'ring', 'b', 13000, 1140, 88, ['evade', .1, 'Esquiva 10% de los golpes básicos.'],
    [['Salto de resorte', 'slam', 'timing', 1, {}], ['Mira para allá', 'burst', 'swipes', 1, { stun: 1.8 }], ['Triple resorte', 'slam', 'swipes', 3, { weak: .25 }]],
    { b: 'm', sk: '#E3AC80', hair: ['corto', '#7A4A2C'], iris: '#4A2F1E', top: ['desnudo', '#E3AC80', '#9A6642'], bot: ['short', '#3BA34A', '#FFE24A'], ft: '#FFE24A', box: '#3BA34A', acc: ['rizos', 'curita', 'ojosSimples'], st: 'box', au: '#9BE84F' }),
  // Orden del Sello
  F('indigo', 'Gojun', 'La distancia infinita', 'sello', 'g', 335000, 1900, 210, ['shield', .25, 'Entra a la pelea con un escudo del 25% de su vida.'],
    [['Polo opuesto', 'beam', 'timing', 2, { drain: 1 }], ['Punto de colapso', 'burst', 'swipes', 5, { stun: 1.3 }], ['Bóveda celeste', 'burst', 'swipes', 10, { stun: 2.2 }]],
    { b: 'm', sk: '#F6D9C4', hair: ['albo', '#CFE0FF'], top: ['uniforme', '#F1F3FA', '#3E49C9'], bot: ['normal', '#3E49C9'], ft: '#1B1F52', acc: ['visor:#8FA2FF', 'cuelloAlto:#F1F3FA'], st: 'loose', au: '#6D7BFF' }),
  F('carmin', 'Kusuna', 'Soberano de las ofrendas', 'sello', 'g', 330000, 2000, 218, ['bleedHit', .25, '25% de probabilidad de causar sangrado con cada golpe fuerte.'],
    [['Corte invisible', 'blade', 'swipes', 5, { bleed: .3 }], ['Flecha de fuego', 'beam', 'timing', 3, { burn: .45 }], ['Altar carmesí', 'multi', 'taps', 14, { bleed: .5 }]],
    { b: 'l', sk: '#E8B594', hair: ['dosTonosAtras', '#F08C86', '#4A2030'], brow: '#8A3A44', iris: '#D01F36', top: ['desnudo', '#E8B594', '#8E1330'], bot: ['ancho', '#2A2230'], ft: null, wraps: '#2A2230', acc: ['grietas:#8E1330', 'ojosDobles', 'mantoRey:#8E1330', 'faja:#F0C36A', 'sonrisa'], st: 'loose', au: '#FF2E55' }),
  F('hugo', 'Itadoro', 'Corazón de yunque', 'sello', 's', 74000, 1700, 145, ['enderUp', .4, 'El golpe final de sus combos hace 40% más daño.'],
    [['Puño con eco', 'rush', 'timing', 2, {}], ['Destello negro', 'rush', 'timing', 1, { atk: .25 }], ['Yunque del alma', 'multi', 'taps', 9, { stun: 1.4 }]],
    { b: 'l', sk: '#EDBB92', hair: ['dosTonos', '#F59A8C', '#5A3430'], brow: '#8A4A44', iris: '#8A5A2A', top: ['uniforme', '#2F4A44', '#F2B632'], bot: ['normal', '#263A36'], ft: '#F2B632', acc: ['capucha:#F2B632', 'marcaOjo'], st: 'gi', au: '#FF6A6A' }),
  F('saul', 'Megumo', 'Domador de siluetas', 'sello', 's', 79000, 1440, 156, ['drainHit', .04, 'Cada golpe fuerte le quita poder al rival.'],
    [['Silueta de lince', 'beam', 'swipes', 3, {}], ['Parvada negra', 'multi', 'taps', 8, { drain: 1 }], ['Bestia sin nombre', 'slam', 'swipes', 5, { stun: 1.5 }]],
    { b: 'm', sk: '#F2CDB0', hair: ['erizoMar', '#15302F'], iris: '#1F8A80', top: ['uniforme', '#4A4372', '#5FD0C5'], bot: ['normal', '#322D50'], ft: '#1C1930', acc: ['sombras', 'cuelloAlto:#4A4372'], st: 'loose', au: '#5FD0C5' }),
  F('clavel', 'Nobira', 'Martillo y remaches', 'sello', 'b', 16500, 980, 102, ['bleedHit', .2, '20% de probabilidad de causar sangrado con cada golpe fuerte.'],
    [['Remache directo', 'beam', 'timing', 3, { bleed: .2 }], ['Resonancia', 'burst', 'timing', 3, { stun: 1 }], ['Lluvia de clavos', 'multi', 'taps', 10, { bleed: .3 }]],
    { b: 's', f: 1, sk: '#F2C6A0', hair: ['bob', '#D9772E'], iris: '#8A4A1E', top: ['uniforme', '#7A2A48', '#F2C230'], bot: ['ceñido', '#2A2230'], ft: '#6B3A1E', wp: 'martillo', acc: ['falda:#7A2A48', 'cinturonHerr'], st: 'sword', au: '#FFB454' }),
  // Liga Cero
  F('nadie', 'Saitoma', 'Héroe de medio tiempo', 'cero', 'g', 340000, 2400, 200, ['oneHit', .08, '8% de probabilidad de que un golpe básico haga triple daño.'],
    [['Golpe normal', 'rush', 'timing', 1, {}], ['Golpes normales en serie', 'multi', 'taps', 14, {}], ['Golpe en serio', 'beam', 'timing', 1, { stun: 2 }]],
    { b: 'm', sk: '#F2CBA6', hair: ['calvo', '#3A2A20'], top: ['mallon', '#F58A3C', '#234E9A'], bot: ['ceñido', '#F58A3C'], ft: '#234E9A', gl: '#234E9A', acc: ['capa:#FFF0B8', 'capucha:#FFF0B8', 'guantes', 'brillo', 'ojosSimples', 'hebilla:#FFF0B8', 'corbata:#234E9A'], st: 'loose', au: '#FFF06B' }),
  F('fenrik', 'Garuk', 'Cazador de campeones', 'cero', 'g', 265000, 2120, 204, ['comeback', .02, 'Cada golpe que recibe suma 2% a su ataque, hasta 40%.'],
    [['Corriente de río', 'rush', 'swipes', 6, {}], ['Mandíbula', 'rush', 'taps', 4, { bleed: .3 }], ['Forma del cazador', 'burst', 'taps', 6, { atk: .4 }]],
    { b: 'l', sk: '#E3B48E', hair: ['lobo', '#BFC8DC'], brow: '#6B7488', iris: '#E0A020', suit: '#6B1E35', top: ['ceñido', '#6B1E35', '#A23B4E'], bot: ['ancho', '#2B2E3E'], ft: '#D9CDB8', acc: ['garras', 'sonrisa', 'faja:#D9CDB8'], st: 'brawl', au: '#FF5470' }),
  F('axio', 'Genox', 'Prototipo incandescente', 'cero', 's', 77000, 1500, 155, ['burnHeavy', .3, '30% de probabilidad de quemar al rival con un golpe fuerte.'],
    [['Ráfaga térmica', 'beam', 'taps', 6, { burn: .25 }], ['Propulsión doble', 'rush', 'swipes', 6, {}], ['Núcleo abierto', 'beam', 'taps', 12, { burn: .45 }]],
    { b: 'm', sk: '#F0CDAE', hair: ['mechas', '#F3E08A'], brow: '#A8883A', iris: '#FF9A2E', arm: '#B8703C', top: ['ceñido', '#27506E', '#FF7A1A'], bot: ['normal', '#2A3340'], ft: '#B8703C', acc: ['escleraNegra', 'nucleo', 'aretes', 'hebilla:#B8703C'], st: 'gi', au: '#FF8A2A' }),
  F('ciclona', 'Tatsumari', 'Mente en tempestad', 'cero', 's', 90000, 1300, 168, ['specialUp', .2, 'Sus especiales hacen 20% más daño.'],
    [['Piedras al aire', 'multi', 'swipes', 5, {}], ['Presión', 'burst', 'taps', 3, { stun: 1.6 }], ['Cielo en pedazos', 'slam', 'taps', 7, { weak: .3 }]],
    { b: 's', f: 1, sk: '#F6D6BE', hair: ['rizosAfuera', '#2BB8B0'], iris: '#1F9E8A', brow: '#17706B', top: ['vestido', '#5A2E94', '#C78BFF'], bot: ['ceñido', '#F6D6BE'], ft: '#2A1748', acc: ['cuelloAlto:#5A2E94', 'rocas', 'aretes', 'bucles'], st: 'float', au: '#C78BFF' }),
  F('justo', 'Munen Raider', 'Repartidor de justicia', 'cero', 'b', 12000, 1200, 84, ['lowGuard', .35, 'Con menos de 40% de vida, recibe 35% menos daño.'],
    [['Casco por delante', 'rush', 'taps', 1, {}], ['Bicicletazo', 'slam', 'timing', 2, { stun: 1.2 }], ['No me rindo', 'burst', 'taps', 3, { heal: .25 }]],
    { b: 'm', sk: '#EBB98E', hair: ['casco', '#F2C230'], brow: '#3A2A20', top: ['chamarra', '#2F6FB5', '#F7F3E3'], bot: ['ceñido', '#24344E'], ft: '#F7F3E3', gl: '#24344E', acc: ['goggles', 'rodilleras', 'rueda:#E94F37'], st: 'gi', au: '#6FE8E0' }),
  // Exclusivo del desafío
  F('gael', 'Hagon', 'El último discípulo', 'sol', 'g', 0, 2100, 210, ['lastStand', .5, 'Si es el último en pie de su equipo, su ataque sube 50%.'],
    [['Corte de un brazo', 'blade', 'timing', 2, {}], ['Lluvia sobre ruinas', 'multi', 'taps', 10, { stun: 1 }], ['Promesa al mañana', 'beam', 'taps', 12, { atk: .4 }]],
    { b: 'm', sk: '#EDBB92', hair: ['heredero', '#262238'], iris: '#262238', top: ['dogi', '#34509E', '#A9E4FF'], bot: ['ancho', '#34509E'], ft: '#22305E', wraps: '#A9E4FF', acc: ['brazoEnergia', 'cicatrizOjo', 'cicatrices', 'emblema:#A9E4FF'], st: 'gi', au: '#8CE8FF' }),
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
