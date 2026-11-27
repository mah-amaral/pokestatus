// Estado salvo no navegador (localStorage): favoritos, histórico, times, comparador, tema.
import { useState, useEffect } from '../vendor/preact-htm.js';

const PREFIX = 'pokestatus:';
const listeners = new Set();

export function getS(key, def) {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v == null ? def : JSON.parse(v);
  } catch { return def; }
}
export function setS(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* armazenamento indisponível */ }
  listeners.forEach((f) => f(key));
}
export function useS(key, def) {
  const [v, setV] = useState(() => getS(key, def));
  useEffect(() => {
    const f = (k) => { if (k === key) setV(getS(key, def)); };
    listeners.add(f);
    return () => listeners.delete(f);
  }, [key]);
  const set = (nv) => setS(key, typeof nv === 'function' ? nv(getS(key, def)) : nv);
  return [v, set];
}

export function toggleFav(id) {
  const f = getS('favs', []);
  setS('favs', f.includes(id) ? f.filter((x) => x !== id) : [id, ...f]);
}
export function pushHistory(id) {
  const h = getS('history', []).filter((x) => x !== id);
  setS('history', [id, ...h].slice(0, 30));
}
export function addCompare(id) {
  const c = getS('compare', []);
  if (c.includes(id)) return true;
  if (c.length >= 3) return false;
  setS('compare', [...c, id]);
  return true;
}

export function getTeams() {
  let t = getS('teams', null);
  if (!t || !t.length) {
    t = [{ id: 't' + Date.now(), name: 'Meu time', members: [] }];
    setS('teams', t);
  }
  return t;
}
export function addToTeam(pid) {
  const teams = getTeams();
  const cur = getS('team-current', teams[0].id);
  const team = teams.find((x) => x.id === cur) || teams[0];
  if (team.members.length >= 6) return { ok: false, team };
  team.members.push({ id: pid, extra: [] });
  setS('teams', teams);
  return { ok: true, team };
}
