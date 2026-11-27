import { html, useState, useEffect, useRef, useMemo, useContext, createContext } from '../vendor/preact-htm.js';
import { TYPE_INFO, typePt, multLabel, multClass, multWord } from './types.js';
import { artUrl, spriteUrl } from './api.js';
import { useS, toggleFav } from './store.js';

export const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

export const STAT_PT = ['PS', 'Ataque', 'Defesa', 'At. Esp.', 'Def. Esp.', 'Velocidade'];
export const STAT_SHORT = ['PS', 'Atq', 'Def', 'AtE', 'DfE', 'Vel'];

export function prettyName(slug) {
  return (slug || '').split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}
export const go = (path) => { location.hash = '#/' + path; };
export const num = (n) => '#' + String(n).padStart(4, '0');
export const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, ' ').trim();

export function useAsync(fn, deps) {
  const [st, setSt] = useState({ loading: true, data: null, error: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setSt((s) => ({ loading: true, data: s.data && deps.length === 0 ? s.data : null, error: null }));
    fn().then((data) => alive && setSt({ loading: false, data, error: null }))
      .catch((error) => alive && setSt({ loading: false, data: null, error }));
    return () => { alive = false; };
  }, [...deps, n]);
  return { ...st, retry: () => setN((x) => x + 1) };
}

export function TypeChip({ t, small, onClick, pressed }) {
  const i = TYPE_INFO[t];
  if (!i) return null;
  const style = `background:${i.c};color:${i.fg}`;
  const cls = 'chip' + (small ? ' chip-sm' : '') + (pressed === false ? ' chip-off' : '');
  if (onClick) {
    return html`<button type="button" class=${cls} style=${style} aria-pressed=${pressed == null ? undefined : String(pressed)}
      onClick=${onClick}>${i.pt}</button>`;
  }
  return html`<span class=${cls} style=${style}>${i.pt}</span>`;
}

export const Types = ({ types, small }) => html`<span class="types">${types.map((t) => html`<${TypeChip} t=${t} small=${small} />`)}</span>`;

export function Mult({ m }) {
  return html`<span class=${'mult ' + multClass(m)} title=${multWord(m)}>${multLabel(m)}</span>`;
}

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#8884" /><text x="50" y="58" font-size="26" text-anchor="middle" fill="#8888" font-family="sans-serif">?</text></svg>');

export function PokeImg({ id, name, shiny, size = 96, eager, cls }) {
  const srcs = useMemo(() => [artUrl(id, shiny), spriteUrl(id, shiny), PLACEHOLDER], [id, shiny]);
  const [k, setK] = useState(0);
  useEffect(() => setK(0), [id, shiny]);
  return html`<img class=${'pimg ' + (cls || '')} src=${srcs[k]} width=${size} height=${size}
    alt=${`Imagem de ${name}${shiny ? ' (shiny)' : ''}`} loading=${eager ? 'eager' : 'lazy'} decoding="async"
    onError=${() => setK((x) => Math.min(x + 1, srcs.length - 1))} />`;
}

export function FavButton({ id, name }) {
  const [favs] = useS('favs', []);
  const on = favs.includes(id);
  return html`<button type="button" class=${'icon-btn fav' + (on ? ' on' : '')} aria-pressed=${String(on)}
    aria-label=${(on ? 'Remover ' : 'Adicionar ') + name + (on ? ' dos favoritos' : ' aos favoritos')}
    title=${on ? 'Remover dos favoritos' : 'Favoritar'}
    onClick=${(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(id); }}>${on ? '♥' : '♡'}</button>`;
}

export function PokeCard({ p }) {
  const name = prettyName(p.name);
  return html`<a class="card pcard" href=${'#/p/' + p.id}>
    <${FavButton} id=${p.id} name=${name} />
    <${PokeImg} id=${p.id} name=${name} size=${120} />
    <span class="pnum">${num(p.sid)}</span>
    <span class="pname">${name}</span>
    <${Types} types=${p.types} small />
  </a>`;
}

export function ErrorBox({ error, retry, what }) {
  return html`<div class="error" role="alert">
    <strong>${what ? `Não foi possível carregar ${what}.` : 'Algo deu errado.'}</strong>
    <p>${(error && error.message) || String(error)}</p>
    ${retry && html`<button type="button" class="btn" onClick=${retry}>Tentar de novo</button>`}
  </div>`;
}

export const Loading = ({ text = 'Carregando…' }) => html`<div class="loading" role="status" aria-live="polite"><span class="spinner" aria-hidden="true"></span>${text}</div>`;

function statColor(v) {
  if (v < 50) return 'var(--s1)';
  if (v < 80) return 'var(--s2)';
  if (v < 100) return 'var(--s3)';
  if (v < 120) return 'var(--s4)';
  return 'var(--s5)';
}

/** Barras de status com média e percentil. */
export function StatBars({ stats, avg, pct }) {
  const total = stats.reduce((a, b) => a + b, 0);
  const avgTotal = avg ? avg.reduce((a, b) => a + b, 0) : 0;
  return html`<table class="statbars">
    <caption class="sr-only">Status base</caption>
    <tbody>
      ${stats.map((v, i) => html`<tr>
        <th scope="row">${STAT_PT[i]}</th>
        <td class="sv">${v}</td>
        <td class="bar-cell">
          <div class="bar" role="img" aria-label=${`${STAT_PT[i]}: ${v}${avg ? `, média ${Math.round(avg[i])}` : ''}`}>
            <span style=${`width:${Math.min(100, (v / 200) * 100)}%;background:${statColor(v)}`}></span>
            ${avg && html`<i class="avg-mark" style=${`left:${Math.min(100, (avg[i] / 200) * 100)}%`} title=${'Média: ' + Math.round(avg[i])}></i>`}
          </div>
        </td>
        ${pct && html`<td class="pct" title="Percentil entre todos os Pokémon">${pct[i]}%</td>`}
      </tr>`)}
      <tr class="total-row">
        <th scope="row">Total</th><td class="sv">${total}</td>
        <td colspan=${pct ? 2 : 1} class="muted">${avg ? `média geral ${Math.round(avgTotal)} · ${total >= avgTotal ? '+' : ''}${Math.round(total - avgTotal)}` : ''}</td>
      </tr>
    </tbody>
  </table>
  ${avg && html`<p class="legend-line"><i class="avg-mark static"></i> traço = média de todos os Pokémon</p>`}`;
}

/** Gráfico radar em SVG. series: [{label, values[6], color, dash}] */
export function Radar({ series, size = 280 }) {
  const c = size / 2, r = size / 2 - 42;
  const max = Math.max(150, ...series.flatMap((s) => s.values));
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    return [c + Math.cos(a) * r * (v / max), c + Math.sin(a) * r * (v / max)];
  };
  const poly = (vals) => vals.map((v, i) => pt(i, v).join(',')).join(' ');
  const desc = series.map((s) => `${s.label}: ${s.values.map((v, i) => `${STAT_PT[i]} ${Math.round(v)}`).join(', ')}`).join('. ');
  return html`<figure class="radar">
    <svg viewBox=${`0 0 ${size} ${size}`} width="100%" style=${`max-width:${size}px`} role="img" aria-label=${'Gráfico radar de status. ' + desc}>
      ${[0.25, 0.5, 0.75, 1].map((f) => html`<polygon points=${poly(Array(6).fill(max * f))} class="radar-grid" />`)}
      ${STAT_SHORT.map((_, i) => { const [x, y] = pt(i, max); return html`<line x1=${c} y1=${c} x2=${x} y2=${y} class="radar-grid" />`; })}
      ${series.map((s) => html`<polygon points=${poly(s.values)} fill=${s.color} fill-opacity=${s.dash ? 0 : 0.18}
        stroke=${s.color} stroke-width="2.5" stroke-dasharray=${s.dash || ''} stroke-linejoin="round" />`)}
      ${STAT_PT.map((l, i) => { const [x, y] = pt(i, max * 1.2); return html`<text x=${x} y=${y + 4} text-anchor="middle" class="radar-label">${l}</text>`; })}
    </svg>
    ${series.length > 1 && html`<figcaption class="radar-legend">${series.map((s) => html`<span>
      <svg width="22" height="10" aria-hidden="true"><line x1="0" y1="5" x2="22" y2="5" stroke=${s.color} stroke-width="3" stroke-dasharray=${s.dash || ''} /></svg>${s.label}</span>`)}</figcaption>`}
  </figure>`;
}

/** Campo de busca com sugestões (combobox acessível). */
export function SearchBox({ onPick, placeholder = 'Buscar por nome ou número…', label = 'Buscar Pokémon', id = 'search', autoFocus, compact }) {
  const { index } = useData() || {};
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const ref = useRef();
  const results = useMemo(() => {
    const s = norm(q).replace(/^#/, '');
    if (!s || !index) return [];
    let r;
    if (/^\d+$/.test(s)) {
      const n = Number(s);
      r = index.filter((p) => p.def && String(p.sid).startsWith(s)).sort((a, b) => (a.sid === n ? -1 : b.sid === n ? 1 : a.sid - b.sid));
    } else {
      r = index.filter((p) => norm(p.name).includes(s))
        .sort((a, b) => (norm(b.name).startsWith(s) - norm(a.name).startsWith(s)) || (b.def - a.def) || a.id - b.id);
    }
    return r.slice(0, 8);
  }, [q, index]);
  useEffect(() => setAct(0), [q]);
  const pick = (p) => { setQ(''); setOpen(false); onPick(p); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAct((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && results[act]) { e.preventDefault(); pick(results[act]); }
    else if (e.key === 'Escape') { setOpen(false); }
  };
  const show = open && q && index;
  return html`<div class=${'search' + (compact ? ' compact' : '')} ref=${ref}
    onFocusOut=${(e) => { if (!ref.current.contains(e.relatedTarget)) setOpen(false); }}>
    <label for=${id} class="sr-only">${label}</label>
    <input id=${id} type="search" value=${q} placeholder=${index ? placeholder : 'Carregando lista…'} autocomplete="off"
      role="combobox" aria-expanded=${String(!!show)} aria-controls=${id + '-list'} aria-autocomplete="list"
      aria-activedescendant=${show && results[act] ? `${id}-opt-${act}` : undefined} autoFocus=${autoFocus}
      onInput=${(e) => { setQ(e.target.value); setOpen(true); }} onFocus=${() => setOpen(true)} onKeyDown=${onKey} />
    ${show && html`<ul class="suggest" id=${id + '-list'} role="listbox">
      ${results.length === 0 && html`<li class="muted none">Nenhum Pokémon encontrado</li>`}
      ${results.map((p, i) => html`<li id=${`${id}-opt-${i}`} role="option" aria-selected=${String(i === act)}
        class=${i === act ? 'act' : ''} onMouseDown=${(e) => { e.preventDefault(); pick(p); }} onMouseEnter=${() => setAct(i)}>
        <img src=${spriteUrl(p.id)} width="40" height="40" alt="" loading="lazy" onError=${(e) => (e.target.style.visibility = 'hidden')} />
        <span class="pnum">${num(p.sid)}</span><span class="sname">${prettyName(p.name)}</span>
        <${Types} types=${p.types} small />
      </li>`)}
    </ul>`}
  </div>`;
}

/** Abas acessíveis com setas. */
export function Tabs({ tabs, active, onChange, label }) {
  const onKey = (e, i) => {
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    if (j != null) { e.preventDefault(); onChange(tabs[j][0]); setTimeout(() => document.getElementById('tab-' + tabs[j][0])?.focus()); }
  };
  return html`<div class="tabs" role="tablist" aria-label=${label}>
    ${tabs.map(([k, l], i) => html`<button type="button" role="tab" id=${'tab-' + k} aria-selected=${String(active === k)}
      tabindex=${active === k ? 0 : -1} class=${active === k ? 'on' : ''} onClick=${() => onChange(k)} onKeyDown=${(e) => onKey(e, i)}>${l}</button>`)}
  </div>`;
}

export function MultGroups({ groups, labels, empty = 'Nenhum' }) {
  return html`<dl class="mgroups">
    ${labels.map(([m, label]) => {
      const list = groups[m] || [];
      return html`<div class="mgroup">
        <dt><${Mult} m=${m} /> ${label}</dt>
        <dd>${list.length ? list.map((t) => html`<${TypeChip} t=${t} small />`) : html`<span class="muted">${empty}</span>`}</dd>
      </div>`;
    })}
  </dl>`;
}

export { typePt };
