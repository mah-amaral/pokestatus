import { html } from '../../vendor/preact-htm.js';
import { useData, SearchBox, PokeImg, Types, TypeChip, Mult, Radar, STAT_PT, prettyName, num } from '../components.js';
import { defenseProfile, TYPES } from '../types.js';
import { useS } from '../store.js';

const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)'];
const DASH = ['', '7 4', '2 4'];

export function Compare() {
  const { byId, chart } = useData();
  const [ids, setIds] = useS('compare', []);
  const mons = ids.map((id) => byId.get(id)).filter(Boolean);
  const add = (p) => { if (!ids.includes(p.id) && ids.length < 3) setIds([...ids, p.id]); };
  const remove = (id) => setIds(ids.filter((x) => x !== id));

  return html`<section aria-labelledby="cmp-title">
    <div class="page-head"><h1 id="cmp-title">Comparar</h1><p class="muted">Até 3 Pokémon lado a lado.</p></div>
    ${mons.length < 3 && html`<div class="card add-box"><span class="lbl">Adicionar Pokémon (${mons.length}/3)</span>
      <${SearchBox} id="cmp-search" label="Adicionar Pokémon ao comparador" onPick=${add} /></div>`}
    ${mons.length === 0 ? html`<p class="empty">Busque um Pokémon acima ou use o botão "⇄ Comparar" na página de detalhe.</p>` : html`
    <div class="cmp-scroll">
      <div class="cmp-grid" style=${`--n:${mons.length}`}>
        ${mons.map((p, i) => html`<div class="card cmp-col" style=${`border-top:4px solid ${COLORS[i]}`}>
          <button type="button" class="icon-btn cmp-x" aria-label=${'Remover ' + prettyName(p.name) + ' do comparador'} onClick=${() => remove(p.id)}>✕</button>
          <a href=${'#/p/' + p.id} class="cmp-head"><${PokeImg} id=${p.id} name=${prettyName(p.name)} size=${120} />
            <span class="pnum">${num(p.sid)}</span><strong>${prettyName(p.name)}</strong></a>
          <${Types} types=${p.types} small />
          <h3>Habilidades</h3>
          <ul class="plain">${p.ab.map(([a, h]) => html`<li>${prettyName(a)}${h && html` <span class="tag">Oculta</span>`}</li>`)}</ul>
          <h3>Fraquezas</h3>
          <${Weak} p=${p} chart=${chart} />
        </div>`)}
      </div>
    </div>
    <div class="card">
      <h2>Status base</h2>
      <div class="table-wrap"><table class="cmp-stats">
        <thead><tr><th scope="col">Status</th>${mons.map((p, i) => html`<th scope="col"><span class="dot" style=${`background:${COLORS[i]}`}></span>${prettyName(p.name)}</th>`)}</tr></thead>
        <tbody>
          ${STAT_PT.map((s, k) => {
            const vals = mons.map((p) => p.stats[k]);
            const mx = Math.max(...vals);
            return html`<tr><th scope="row">${s}</th>${vals.map((v, i) => html`<td class=${v === mx && mons.length > 1 ? 'best-v' : ''}>
              <span class="v">${v}${v === mx && mons.length > 1 ? html` <span aria-label="maior">★</span>` : ''}</span>
              <span class="mini-bar" aria-hidden="true"><span style=${`width:${Math.min(100, v / 2)}%;background:${COLORS[i]}`}></span></span></td>`)}</tr>`;
          })}
          <tr class="total-row"><th scope="row">Total</th>${mons.map((p) => html`<td><strong>${p.total}</strong></td>`)}</tr>
        </tbody>
      </table></div>
      <${Radar} size=${320} series=${mons.map((p, i) => ({ label: prettyName(p.name), values: p.stats, color: COLORS[i], dash: i ? DASH[i] : '' }))} />
    </div>`}
  </section>`;
}

function Weak({ p, chart }) {
  const prof = defenseProfile(chart, p.types);
  const weak = TYPES.filter((t) => prof[t] > 1).sort((a, b) => prof[b] - prof[a]);
  const res = TYPES.filter((t) => prof[t] < 1);
  return html`<div class="chip-grid">${weak.map((t) => html`<span class="wk"><${TypeChip} t=${t} small /><${Mult} m=${prof[t]} /></span>`)}</div>
    <p class="muted small">Resiste ou é imune a ${res.length} tipos.</p>`;
}
