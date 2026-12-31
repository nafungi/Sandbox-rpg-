// Tabelas do jogo: povos, bichos, monstros, atributos, personalidades. Mude os números aqui para reequilibrar.
const STATS = [['vit', 'Vida'], ['for', 'Força'], ['def', 'Defesa'], ['int', 'Inteligência'], ['agi', 'Agilidade'], ['car', 'Carisma']];
const RACES = [
  { n: 'Humanos', sg: 'Humano', meio: 'Meio-humano', col: '#3d7fd6', life: 65, st: [8, 7, 6, 9, 7, 10], birth: 1.25, farm: 1.5, home: [5, 4], trait: 'Colhem mais, crescem rápido e negociam bem', sk: 'União', skd: 'Cura e anima quem está por perto', a: ['Vila', 'Porto', 'Santa', 'Campo', 'Nova'], b: ['Aurora', 'Brisa', 'do Trigo', 'Serena', 'Ribeira', 'Lobo', 'Clara', 'do Sol', 'Alta', 'Alegre'] },
  { n: 'Elfos', sg: 'Elfo', meio: 'Meio-elfo', col: '#2fb586', life: 160, st: [7, 6, 5, 11, 11, 8], birth: .6, farm: 1, home: [6, 5], trait: 'Vivem muito, atiram de longe e replantam a mata', sk: 'Chuva de flechas', skd: 'Acerta até cinco inimigos distantes', a: ['Lóth', 'Elen', 'Silva', 'Galad', 'Mirë', 'Ithil'], b: ['riel', 'dor', 'nar', 'wen', 'lond', 'thas'] },
  { n: 'Anões', sg: 'Anão', meio: 'Meio-anão', col: '#a45fbd', life: 110, st: [11, 9, 11, 8, 4, 6], birth: .82, farm: 1, home: [7, 4], trait: 'Resistentes, cruzam montanhas e forjam armas', sk: 'Martelo', skd: 'Golpe no chão que fere todos em volta', a: ['Khaz', 'Dur', 'Bal', 'Thor', 'Grim', 'Kil'], b: ['burak', 'dûm', 'garn', 'heim', 'forja', 'dral'] },
  { n: 'Orcs', sg: 'Orc', meio: 'Meio-orc', col: '#c9472f', life: 50, st: [11, 11, 7, 4, 7, 4], birth: 1.9, farm: 1.1, home: [4, 3, 5], trait: 'Os mais fortes, e brigam com facilidade', sk: 'Fúria', skd: 'Dobra a força por alguns segundos', a: ['Grok', 'Uz', 'Mog', 'Zug', 'Rash', 'Bol'], b: ['nak', 'gash', 'dur', 'zog', 'rak', 'mug'] }
];
const FREE = 99, LIVRE = { n: 'Cidade livre', sg: 'Livre', col: '#e0a526', birth: .8, farm: 1.2, home: [5, 4, 6], a: ['Praça', 'Encontro', 'Concórdia'], b: ['dos Povos', 'das Pontes', 'do Mercado', 'da Paz'] };
const POVO = r => r === FREE ? LIVRE : RACES[r];
// grupo: presa, predador ou monstro
const BEASTS = [
  { sg: 'Ovelha', pl: 'ovelhas', g: 'presa', life: 14, hp: 6, atk: 0, sp: .05, max: 60, bio: [5, 4], meat: 6 },
  { sg: 'Lobo', pl: 'lobos', g: 'pred', life: 16, hp: 14, atk: 3, sp: .13, max: 14, bio: [6, 7], meat: 3 },
  { sg: 'Vaca', pl: 'vacas', g: 'presa', life: 18, hp: 12, atk: 0, sp: .04, max: 30, bio: [5, 4], meat: 10 },
  { sg: 'Galinha', pl: 'galinhas', g: 'presa', life: 8, hp: 3, atk: 0, sp: .06, max: 30, bio: [5, 6], meat: 3 },
  { sg: 'Coelho', pl: 'coelhos', g: 'presa', life: 7, hp: 3, atk: 0, sp: .12, max: 30, bio: [7, 5, 6], meat: 3 },
  { sg: 'Veado', pl: 'veados', g: 'presa', life: 15, hp: 9, atk: 0, sp: .13, max: 30, bio: [6], meat: 8 },
  { sg: 'Urso', pl: 'ursos', g: 'pred', life: 24, hp: 34, atk: 5, sp: .09, max: 8, bio: [6, 7], meat: 10 },
  { sg: 'Esqueleto', pl: 'esqueletos', g: 'monstro', life: 12, hp: 30, atk: 4.5, sp: .08, xp: 14 },
  { sg: 'Gosma', pl: 'gosmas', g: 'monstro', life: 14, hp: 34, atk: 3, sp: .05, xp: 12 },
  { sg: 'Ogro', pl: 'ogros', g: 'monstro', life: 25, hp: 170, atk: 12, sp: .06, xp: 45 },
  { sg: 'Demônio', pl: 'demônios', g: 'monstro', life: 22, hp: 95, atk: 9, sp: .1, xp: 50, burn: .25 },
  { sg: 'Dragão', pl: 'dragões', g: 'monstro', life: 30, hp: 620, atk: 16, sp: .12, xp: 220, fly: 1, burn: .6, range: 3.2 },
  { sg: 'Fantasma', pl: 'fantasmas', g: 'monstro', life: 20, hp: 34, atk: 4, sp: .06, xp: 20, fly: 1, sk: 'dreno' },
  { sg: 'Aranha', pl: 'aranhas', g: 'monstro', life: 16, hp: 26, atk: 4, sp: .1, xp: 16, sk: 'teia' },
  { sg: 'Lobo negro', pl: 'lobos negros', g: 'monstro', life: 16, hp: 36, atk: 5.5, sp: .14, xp: 22 },
  { sg: 'Tubarão', pl: 'tubarões', g: 'monstro', life: 30, hp: 60, atk: 7, sp: .11, xp: 35, water: 1, range: 1.9 },
  { sg: 'Serpente marinha', pl: 'serpentes marinhas', g: 'monstro', life: 60, hp: 180, atk: 9, sp: .08, xp: 90, water: 1, range: 3.4, sk: 'gelo' },
  { sg: 'Peixe', pl: 'peixes', g: 'presa', life: 10, hp: 3, atk: 0, sp: .05, max: 20, bio: [1, 2], meat: 4, water: 1 },
  { sg: 'Morcego', pl: 'morcegos', g: 'monstro', life: 12, hp: 14, atk: 2.5, sp: .13, xp: 8, fly: 1 },
  { sg: 'Golem', pl: 'golens', g: 'monstro', life: 60, hp: 320, atk: 14, sp: .045, xp: 140 },
  { sg: 'Fada', pl: 'fadas', g: 'monstro', life: 40, hp: 18, atk: 2.5, sp: 0.1, xp: 14,fly: 1 },
  { sg: 'Goblin', pl: 'goblins', g: 'monstro', life: 40, hp: 22, atk: 3.5, sp: 0.1, xp: 14 },
  { sg: 'Bruxa', pl: 'bruxas', g: 'monstro', life: 40, hp: 900, atk: 11, sp: 0.08, xp: 180, range: 4.5 },
  { sg: 'Cavaleiro sombrio', pl: 'cavaleiros sombrios', g: 'monstro', life: 40, hp: 55, atk: 7, sp: 0.08, xp: 35 },
  { sg: 'Rei afogado', pl: 'reis afogados', g: 'monstro', life: 40, hp: 1100, atk: 15, sp: 0.07, xp: 300, range: 1.8 },
  { sg: 'Harpia', pl: 'harpias', g: 'monstro', life: 40, hp: 40, atk: 6, sp: 0.13, xp: 30, fly: 1 },
  { sg: 'Grifo', pl: 'grifos', g: 'monstro', life: 40, hp: 110, atk: 10, sp: 0.12, xp: 80, fly: 1 },
  { sg: 'Sapo gigante', pl: 'sapos gigantes', g: 'monstro', life: 40, hp: 260, atk: 9, sp: 0.07, xp: 130, range: 1.8 },
  { sg: 'Cavaleiro fantasma', pl: 'cavaleiros fantasmas', g: 'monstro', life: 40, hp: 240, atk: 11, sp: 0.09, xp: 140 },
  { sg: 'Lobo gigante', pl: 'lobos gigantes', g: 'monstro', life: 40, hp: 240, atk: 10, sp: 0.14, xp: 130 },
  { sg: 'Cogumelo colossal', pl: 'cogumelos colossais', g: 'monstro', life: 40, hp: 320, atk: 9, sp: 0.045, xp: 140 },
  { sg: 'Ente', pl: 'entes', g: 'monstro', life: 40, hp: 420, atk: 11, sp: 0.04, xp: 160 },
  { sg: 'Escorpião gigante', pl: 'escorpiões gigantes', g: 'monstro', life: 40, hp: 260, atk: 10, sp: 0.09, xp: 135 },
  { sg: 'Ieti', pl: 'ietis', g: 'monstro', life: 40, hp: 300, atk: 12, sp: 0.07, xp: 150 },
  { sg: 'Javali colossal', pl: 'javalis colossais', g: 'monstro', life: 40, hp: 230, atk: 9, sp: 0.11, xp: 110 },
  { sg: 'Kraken', pl: 'krakens', g: 'monstro', life: 60, hp: 420, atk: 12, sp: 0.09, xp: 160, water: 1, range: 2.6 }
];
const K = { SHEEP: 4, WOLF: 5, COW: 6, HEN: 7, HARE: 8, DEER: 9, BEAR: 10, SKEL: 11, SLIME: 12, OGRE: 13, DEMON: 14, DRAGON: 15, GHOST: 16, SPIDER: 17, BLACKWOLF: 18, SHARK: 19, SERPENT: 20, FISH: 21, BAT: 22, GOLEM: 23, FADA: 24, GOBLIN: 25, BRUXA: 26, CAVALEIRO: 27, SOBERANO: 28, HARPIA: 29, GRIFO: 30, SAPO: 31, CAVFANTASMA: 32, LOBOG: 33, COGUMELO: 34, ENTE: 35, ESCORPIAO: 36, YETI: 37, JAVALI: 38, KRAKEN: 39 };
const kind = k => k < 4 ? RACES[k] : BEASTS[k - 4], isMon = k => k > 3 && BEASTS[k - 4].g === 'monstro', isPred = k => k === 5 || k === 10 || !!(k > 3 && BEASTS[k - 4] && BEASTS[k - 4].cacador), isPrey = k => k > 3 && BEASTS[k - 4].g === 'presa';
const TRAITS = {
  corajoso: ['Corajoso', 'Bate mais forte e nunca foge'], medroso: ['Medroso', 'Foge quando está ferido'],
  trabalhador: ['Trabalhador', 'Trabalha mais rápido'], preguicoso: ['Preguiçoso', 'Descansa mais do que devia'],
  bondoso: ['Bondoso', 'Aproxima os povos'], agressivo: ['Agressivo', 'Bate mais e azeda relações'],
  curioso: ['Curioso', 'Gosta de viajar e trocar'], romantico: ['Romântico', 'Casa com mais facilidade'], ambicioso: ['Ambicioso', 'Aprende mais rápido']
};
const NAMES = [['Ana', 'Beto', 'Caio', 'Dora', 'Ivo', 'Lia', 'Rui', 'Nina', 'Téo', 'Bia', 'Davi', 'Iara', 'Noel', 'Rosa', 'Zeca'], ['Aeris', 'Luthien', 'Finwë', 'Nimue', 'Sylas', 'Ilya', 'Thalia', 'Caelum', 'Elora', 'Faelar'], ['Borin', 'Dagna', 'Gimra', 'Orik', 'Hilda', 'Thrain', 'Runa', 'Brokk', 'Astrid', 'Durin'], ['Gruk', 'Morga', 'Zarg', 'Ugha', 'Brak', 'Shura', 'Drog', 'Mazga', 'Krull', 'Yazg']];
const REALM = ['Clã', 'Reino', 'Império', 'Império Arcano'], LEVELS = ['cabana', 'casa de pedra', 'casarão', 'torre arcana'];
const RANK = l => l >= 14 ? 'Lenda' : l >= 9 ? 'Herói' : l >= 5 ? 'Veterano' : l >= 3 ? 'Experiente' : 'Aldeão';
