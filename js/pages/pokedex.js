import { html, useState, useEffect, useMemo, useRef } from '../../vendor/preact-htm.js';
import { useData, PokeCard, TypeChip, STAT_PT, norm } from '../components.js';
import { TYPES } from '../types.js';
import { useS } from '../store.js';

const DEFAULT = { q: '', types: [], gen: 0, tmin: '', tmax: '', conds: [], forms: false, sort: 'id', dir: 1 };
const STEP = 60;
let memo = { visible: STEP, scroll: 0 };

export function Pokedex() {
  const { index } = useData();
  const [f, setF] = useS('dexf', DEFAULT);
  const set = (patch) => { memo.visible = STEP; setF({ ...f, ...patch }); };
  const [visible, setVisible] = useState(memo.visible);
  const sentinel = useRef();
  const [open, setOpen] = useState(() => matchMedia('(min-width: 900px)').matches);

  const list = useMemo(() => {
    const q = norm(f.q).replace(/^#/, '');
    let r = index.filter((p) => {
      if (!f.forms && !p.def) return false;
      if (q) {
        if (/^\d+$/.test(q)) { if (String(p.sid) !== String(Number(q)) && !String(p.sid).startsWith(q)) return false; }
        else if (!norm(p.name).includes(q)) return false;
      }
      if (f.types.length && !f.types.every((t) => p.types.includes(t))) return false;
      if (f.gen && p.gen !== f.gen) return false;
      if (f.tmin !== '' && p.total < Number(f.tmin)) return false;
      if (f.tmax !== '' && p.total > Number(f.tmax)) return false;
      for (const c of f.conds) {
        if (c.val === '' || c.val == null) continue;
        const v = p.stats[c.stat];
        if (c.op === '>' && !(v > Number(c.val))) return false;
        if (c.op === '<' && !(v < Number(c.val))) return false;
      }
      return true;
    });
    const key = f.sort;
    const val = (p) => (key === 'id' ? p.sid * 100000 + p.id : key === 'name' ? p.name : key === 'total' ? p.total : p.stats[Number(key)]);
    r = r.slice().sort((a, b) => {
      const A = val(a), B = val(b);
      const c = typeof A === 'string' ? A.localeCompare(B) : A - B;
      return (c || a.id - b.id) * f.dir;
    });
    return r;
  }, [index, f]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) setVisible((v) => { const n = Math.min(v + STEP, list.length); memo.visible = n; return n; });
    }, { rootMargin: '800px' });
    io.observe(el);
    return () => io.disconnect();
  }, [list, visible]);
  useEffect(() => { setVisible(memo.visible); }, [f]);

  // Restaura a rolagem ao voltar do detalhe
  useEffect(() => {
    if (memo.scroll) requestAnimationFrame(() => window.scrollTo(0, memo.scroll));
    return () => { memo.scroll = window.scrollY; };
  }, []);

  const toggleType = (t) => {
    const has = f.types.includes(t);
    set({ types: has ? f.types.filter((x) => x !== t) : [...f.types, t].slice(-2) });
  };
  const nFilters = (f.types.length ? 1 : 0) + (f.gen ? 1 : 0) + (f.tmin !== '' || f.tmax !== '' ? 1 : 0) + f.conds.filter((c) => c.val !== '').length;

  return html`<section aria-labelledby="dex-title">
    <div class="page-head">
      <h1 id="dex-title">Pokédex</h1>
      <p class="muted">${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}</p>
    </div>

    <div class="dex-bar">
      <label class="field grow"><span class="sr-only">Filtrar lista por nome ou número</span>
        <input type="search" value=${f.q} placeholder="Filtrar por nome ou número…" onInput=${(e) => set({ q: e.target.value })} /></label>
      <label class="field"><span class="lbl">Ordenar</span>
        <select value=${f.sort} onChange=${(e) => set({ sort: e.target.value, dir: ['id', 'name'].includes(e.target.value) ? 1 : -1 })}>
          <option value="id">Número</option><option value="name">Nome</option><option value="total">Status total</option>
          ${STAT_PT.map((s, i) => html`<option value=${String(i)}>${s}</option>`)}
        </select></label>
      <button type="button" class="btn ghost" onClick=${() => set({ dir: -f.dir })}
        aria-label=${f.dir === 1 ? 'Ordem crescente; mudar para decrescente' : 'Ordem decrescente; mudar para crescente'}>${f.dir === 1 ? '↑ Cresc.' : '↓ Decresc.'}</button>
      <button type="button" class="btn" aria-expanded=${String(open)} aria-controls="dex-filters" onClick=${() => setOpen(!open)}>
        Filtros${nFilters ? ` (${nFilters})` : ''}</button>
    </div>

    ${open && html`<div class="filters card" id="dex-filters">
      <fieldset><legend>Tipo <span class="muted">(até 2; mostra quem tem todos os marcados)</span></legend>
        <div class="chip-grid">${TYPES.map((t) => html`<${TypeChip} t=${t} small pressed=${f.types.includes(t)} onClick=${() => toggleType(t)} />`)}</div>
      </fieldset>
      <div class="filter-row">
        <label class="field"><span class="lbl">Geração</span>
          <select value=${String(f.gen)} onChange=${(e) => set({ gen: Number(e.target.value) })}>
            <option value="0">Todas</option>
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => html`<option value=${String(g)}>${g}ª geração</option>`)}
          </select></label>
        <label class="field"><span class="lbl">Total mín.</span>
          <input type="number" inputmode="numeric" min="0" max="1500" value=${f.tmin} placeholder="ex. 400" onInput=${(e) => set({ tmin: e.target.value })} /></label>
        <label class="field"><span class="lbl">Total máx.</span>
          <input type="number" inputmode="numeric" min="0" max="1500" value=${f.tmax} placeholder="ex. 600" onInput=${(e) => set({ tmax: e.target.value })} /></label>
        <label class="field check"><input type="checkbox" checked=${f.forms} onChange=${(e) => set({ forms: e.target.checked })} /> Incluir formas alternativas (Mega, regionais…)</label>
      </div>
      <fieldset><legend>Status específicos</legend>
        ${f.conds.map((c, i) => html`<div class="filter-row cond">
          <label class="field"><span class="sr-only">Status</span>
            <select value=${String(c.stat)} onChange=${(e) => set({ conds: f.conds.map((x, j) => (j === i ? { ...x, stat: Number(e.target.value) } : x)) })}>
              ${STAT_PT.map((s, k) => html`<option value=${String(k)}>${s}</option>`)}</select></label>
          <label class="field"><span class="sr-only">Comparação</span>
            <select value=${c.op} onChange=${(e) => set({ conds: f.conds.map((x, j) => (j === i ? { ...x, op: e.target.value } : x)) })}>
              <option value=">">acima de</option><option value="<">abaixo de</option></select></label>
          <label class="field"><span class="sr-only">Valor</span>
            <input type="number" inputmode="numeric" value=${c.val} placeholder="100" onInput=${(e) => set({ conds: f.conds.map((x, j) => (j === i ? { ...x, val: e.target.value } : x)) })} /></label>
          <button type="button" class="icon-btn" aria-label="Remover condição" onClick=${() => set({ conds: f.conds.filter((_, j) => j !== i) })}>✕</button>
        </div>`)}
        <button type="button" class="btn ghost" onClick=${() => set({ conds: [...f.conds, { stat: 5, op: '>', val: '100' }] })}>+ Adicionar status</button>
      </fieldset>
      <button type="button" class="btn ghost" onClick=${() => set(DEFAULT)}>Limpar filtros</button>
    </div>`}

    ${list.length === 0
      ? html`<p class="empty">Nenhum Pokémon com esses filtros. <button type="button" class="link" onClick=${() => set(DEFAULT)}>Limpar filtros</button></p>`
      : html`<div class="grid">${list.slice(0, visible).map((p) => html`<${PokeCard} key=${p.id} p=${p} />`)}</div>`}
    ${visible < list.length && html`<div ref=${sentinel} class="sentinel"><button type="button" class="btn ghost"
      onClick=${() => setVisible((v) => (memo.visible = v + STEP))}>Mostrar mais (${list.length - visible} restantes)</button></div>`}
  </section>`;
}
