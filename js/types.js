// Metadados de tipos (nomes em pt-BR e cores próprias) e cálculos de eficácia.
import { TYPE_NAMES } from './api.js';

export const TYPES = TYPE_NAMES;

export const TYPE_INFO = {
  normal: { pt: 'Normal', ab: 'NOR', c: '#9FA19F' },
  fire: { pt: 'Fogo', ab: 'FOG', c: '#E62829' },
  water: { pt: 'Água', ab: 'ÁGU', c: '#2980EF' },
  electric: { pt: 'Elétrico', ab: 'ELE', c: '#FAC000' },
  grass: { pt: 'Planta', ab: 'PLA', c: '#3FA129' },
  ice: { pt: 'Gelo', ab: 'GEL', c: '#3DCEF3' },
  fighting: { pt: 'Lutador', ab: 'LUT', c: '#FF8000' },
  poison: { pt: 'Venenoso', ab: 'VEN', c: '#9141CB' },
  ground: { pt: 'Terrestre', ab: 'TER', c: '#915121' },
  flying: { pt: 'Voador', ab: 'VOA', c: '#81B9EF' },
  psychic: { pt: 'Psíquico', ab: 'PSI', c: '#EF4179' },
  bug: { pt: 'Inseto', ab: 'INS', c: '#91A119' },
  rock: { pt: 'Pedra', ab: 'PED', c: '#AFA981' },
  ghost: { pt: 'Fantasma', ab: 'FAN', c: '#704170' },
  dragon: { pt: 'Dragão', ab: 'DRA', c: '#5060E1' },
  dark: { pt: 'Sombrio', ab: 'SOM', c: '#624D4E' },
  steel: { pt: 'Aço', ab: 'AÇO', c: '#60A1B8' },
  fairy: { pt: 'Fada', ab: 'FAD', c: '#EF70EF' },
};

// Cor do texto do chip: a de maior contraste (WCAG) sobre a cor do tipo.
function lum(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
Object.values(TYPE_INFO).forEach((t) => {
  const L = lum(t.c);
  t.fg = contrast(L, 1) >= contrast(L, lum('#111111')) ? '#FFFFFF' : '#111111';
});

export const typePt = (t) => (TYPE_INFO[t] ? TYPE_INFO[t].pt : t);

export function multLabel(m) {
  if (m === 0) return '0×';
  if (m === 0.25) return '¼×';
  if (m === 0.5) return '½×';
  if (m === 1) return '1×';
  if (m === 2) return '2×';
  if (m === 4) return '4×';
  return m + '×';
}
export const multClass = (m) => 'm' + String(m * 100).replace('.', '');
export function multWord(m) {
  if (m === 0) return 'sem efeito';
  if (m < 1) return 'pouco efetivo';
  if (m > 1) return 'super efetivo';
  return 'dano normal';
}

/** Multiplicador final de cada tipo atacante contra uma combinação de tipos defensores. */
export function defenseProfile(chart, defTypes) {
  const out = {};
  TYPES.forEach((a) => {
    out[a] = defTypes.reduce((m, d) => m * (chart[a] ? chart[a][d] : 1), 1);
  });
  return out;
}

/** Agrupa {tipo: mult} por multiplicador, na ordem pedida. */
export function groupByMult(profile, order = [4, 2, 1, 0.5, 0.25, 0]) {
  const g = {};
  order.forEach((m) => (g[m] = []));
  Object.entries(profile).forEach(([t, m]) => { if (g[m]) g[m].push(t); });
  return g;
}

/** Ataque de um tipo: multiplicador contra cada tipo defensor. */
export const attackProfile = (chart, atk) => ({ ...chart[atk] });

/** Melhor multiplicador que um conjunto de tipos de ataque alcança contra um defensor. */
export function bestAgainst(chart, atkTypes, defTypes) {
  return Math.max(0, ...atkTypes.map((a) => defTypes.reduce((m, d) => m * chart[a][d], 1)));
}
