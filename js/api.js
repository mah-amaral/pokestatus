// Camada de dados: PokéAPI (REST + GraphQL) com cache em memória e IndexedDB.
export const REST = 'https://pokeapi.co/api/v2/';
export const GQL = 'https://graphql.pokeapi.co/v1beta2';
const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const DB_NAME = 'pokestatus';
const STORE = 'cache';
const TTL = 30 * 24 * 3600 * 1000; // 30 dias

export class ApiError extends Error {
  constructor(msg, status) { super(msg); this.status = status; }
}

let dbPromise;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbPromise;
}
async function idbGet(key) {
  try {
    const d = await db();
    return await new Promise((res, rej) => {
      const q = d.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
  } catch { return undefined; }
}
async function idbSet(key, value) {
  try {
    const d = await db();
    await new Promise((res, rej) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch { /* cache é opcional */ }
}
export async function cacheInfo() {
  try {
    const d = await db();
    return await new Promise((res) => {
      const q = d.transaction(STORE).objectStore(STORE).count();
      q.onsuccess = () => res(q.result);
      q.onerror = () => res(0);
    });
  } catch { return 0; }
}
export async function clearCache() {
  mem.clear();
  const d = await db();
  await new Promise((res, rej) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}

const mem = new Map();

async function fetchJson(url, opts) {
  let r;
  try { r = await fetch(url, opts); } catch {
    throw new ApiError(navigator.onLine
      ? 'Não foi possível conectar à PokéAPI. Verifique sua conexão e tente de novo.'
      : 'Você está sem conexão com a internet. Os dados já consultados continuam disponíveis.');
  }
  if (r.status === 404) throw new ApiError('Não encontrado na PokéAPI.', 404);
  if (r.status === 429) throw new ApiError('Muitas consultas seguidas à PokéAPI. Aguarde alguns segundos e tente de novo.', 429);
  if (!r.ok) throw new ApiError(`A PokéAPI respondeu com erro (${r.status}). Tente novamente em instantes.`, r.status);
  return r.json();
}

/** Busca com cache: memória -> IndexedDB (30 dias) -> rede. Sem rede, usa dado vencido se houver. */
export function cached(key, loader) {
  if (mem.has(key)) return mem.get(key);
  const p = (async () => {
    const hit = await idbGet(key);
    if (hit && Date.now() - hit.t < TTL) return hit.v;
    try {
      const v = await loader();
      idbSet(key, { t: Date.now(), v });
      return v;
    } catch (e) {
      if (hit) return hit.v;
      throw e;
    }
  })();
  mem.set(key, p);
  p.catch(() => mem.delete(key));
  return p;
}

export const rest = (path) => cached('rest:' + path, () => fetchJson(path.startsWith('http') ? path : REST + path));

async function gqlRaw(query) {
  const j = await fetchJson(GQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (j.errors) throw new ApiError('A consulta à PokéAPI (GraphQL) falhou.');
  return j.data;
}

/** Executa tarefas com concorrência limitada. */
async function pool(items, n, fn, onProgress) {
  const out = new Array(items.length);
  let i = 0, done = 0;
  async function worker() {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
      done++;
      onProgress && onProgress(done, items.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

export const idFromUrl = (url) => Number(url.replace(/\/$/, '').split('/').pop());

const GEN_LIMITS = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
export const genOfSpecies = (sid) => { const g = GEN_LIMITS.findIndex((l) => sid <= l); return g < 0 ? 9 : g + 1; };

export const STAT_KEYS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];

function normalizeGql(p) {
  const stats = STAT_KEYS.map((k) => (p.pokemonstats.find((s) => s.stat.name === k) || {}).base_stat || 0);
  return {
    id: p.id,
    name: p.name,
    sid: p.pokemon_species_id,
    def: p.is_default,
    gen: (p.pokemonspecy && p.pokemonspecy.generation_id) || genOfSpecies(p.pokemon_species_id),
    types: p.pokemontypes.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    ab: p.pokemonabilities.sort((a, b) => a.slot - b.slot).map((a) => [a.ability.name, a.is_hidden]),
    h: p.height, w: p.weight,
  };
}
function normalizeRest(p) {
  const stats = STAT_KEYS.map((k) => (p.stats.find((s) => s.stat.name === k) || {}).base_stat || 0);
  const sid = idFromUrl(p.species.url);
  return {
    id: p.id, name: p.name, sid, def: p.is_default, gen: genOfSpecies(sid),
    types: p.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    stats, total: stats.reduce((a, b) => a + b, 0),
    ab: p.abilities.sort((a, b) => a.slot - b.slot).map((a) => [a.ability.name, a.is_hidden]),
    h: p.height, w: p.weight,
  };
}

/** Índice de todos os Pokémon (uma chamada GraphQL; se falhar, REST em lotes). */
export function getIndex(onProgress) {
  return cached('index:v1', async () => {
    try {
      const d = await gqlRaw(`query { pokemon(order_by:{id:asc}){ id name is_default pokemon_species_id height weight
        pokemontypes{ slot type{name} } pokemonstats{ base_stat stat{name} }
        pokemonabilities{ is_hidden slot ability{name} } pokemonspecy{ generation_id } } }`);
      if (!d.pokemon || d.pokemon.length < 1000) throw new Error('incompleto');
      return d.pokemon.map(normalizeGql);
    } catch (e) {
      const list = await fetchJson(REST + 'pokemon?limit=2000');
      const rows = await pool(list.results, 12, async (r) => {
        try { return normalizeRest(await rest(r.url)); } catch { return null; }
      }, onProgress);
      const ok = rows.filter(Boolean);
      if (ok.length < list.results.length * 0.9) throw new ApiError('Não foi possível carregar a lista completa de Pokémon. Tente de novo.');
      return ok;
    }
  });
}

export const TYPE_NAMES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];

/** Tabela de tipos calculada a partir de /type/{nome}: chart[atacante][defensor] = multiplicador. */
export function getTypeChart() {
  return cached('typechart:v1', async () => {
    const types = await Promise.all(TYPE_NAMES.map((t) => fetchJson(REST + 'type/' + t)));
    const chart = {};
    types.forEach((t) => {
      const row = {};
      TYPE_NAMES.forEach((d) => (row[d] = 1));
      const dr = t.damage_relations;
      dr.double_damage_to.forEach((x) => { if (x.name in row) row[x.name] = 2; });
      dr.half_damage_to.forEach((x) => { if (x.name in row) row[x.name] = 0.5; });
      dr.no_damage_to.forEach((x) => { if (x.name in row) row[x.name] = 0; });
      chart[t.name] = row;
    });
    return chart;
  });
}

/** Golpes de um Pokémon (GraphQL; se falhar, REST golpe a golpe). */
export function getMoves(pokemonId) {
  return cached('moves:v2:' + pokemonId, async () => {
    try {
      const d = await gqlRaw(`query { pokemonmove(where:{pokemon_id:{_eq:${Number(pokemonId)}}}){ level
        versiongroup{ id name order } movelearnmethod{ name }
        move{ id name power accuracy pp type{name} movedamageclass{name} } } }`);
      return d.pokemonmove.map((m) => ({
        vg: m.versiongroup.name, vgId: m.versiongroup.order ?? m.versiongroup.id, method: m.movelearnmethod.name, level: m.level,
        name: m.move.name, type: m.move.type && m.move.type.name, cat: m.move.movedamageclass && m.move.movedamageclass.name,
        power: m.move.power, acc: m.move.accuracy, pp: m.move.pp,
      }));
    } catch {
      const p = await rest('pokemon/' + pokemonId);
      const details = await pool(p.moves, 8, (m) => rest(m.move.url).catch(() => null));
      const out = [];
      p.moves.forEach((m, i) => {
        const mv = details[i];
        m.version_group_details.forEach((v) => out.push({
          vg: v.version_group.name, vgId: idFromUrl(v.version_group.url), method: v.move_learn_method.name,
          level: v.level_learned_at, name: m.move.name,
          type: mv && mv.type.name, cat: mv && mv.damage_class && mv.damage_class.name,
          power: mv && mv.power, acc: mv && mv.accuracy, pp: mv && mv.pp,
        }));
      });
      return out;
    }
  });
}

export const artUrl = (id, shiny) => `${SPRITES}other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`;
export const spriteUrl = (id, shiny) => `${SPRITES}${shiny ? 'shiny/' : ''}${id}.png`;

/** Texto em pt-BR quando a API tiver; senão, inglês. */
export function pickLang(entries, field = 'name') {
  if (!entries || !entries.length) return '';
  const by = (l) => entries.find((e) => e.language && e.language.name === l);
  const e = by('pt-br') || by('en') || entries[0];
  return (e[field] || '').replace(/[\f\n\r­]+/g, ' ').replace(/\s+/g, ' ').trim();
}
