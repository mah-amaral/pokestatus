import { html, useState, useMemo } from '../../vendor/preact-htm.js';
import { useData, Tabs, TypeChip, Mult, MultGroups, SearchBox, PokeImg, Types, prettyName, num, go } from '../components.js';
import { TYPES, TYPE_INFO, typePt, multLabel, multClass, multWord, defenseProfile, groupByMult } from '../types.js';
import { useS, setS } from '../store.js';

const DEF_LABELS = [[4, 'Muito fraco (4×)'], [2, 'Fraco (2×)'], [1, 'Dano normal (1×)'], [0.5, 'Resiste (½×)'], [0.25, 'Resiste muito (¼×)'], [0, 'Imune (0×)']];

export function TypesPage({ arg }) {
  const [tab, setTab] = useS('types-tab', 'matriz');
  return html`<section aria-labelledby="types-title">
    <div class="page-head"><h1 id="types-title">Tipos</h1>
      <p class="muted">Eficácia de ataque × defesa, calculada a partir dos dados da PokéAPI.</p></div>
    <${Tabs} label="Ferramentas de tipos" active=${tab} onChange=${setTab}
      tabs=${[['matriz', 'Matriz'], ['um', 'Um tipo'], ['dois', 'Dois tipos'], ['contra', 'Usar contra']]} />
    <div class="tabpanel card" role="tabpanel" aria-labelledby=${'tab-' + tab}>
      ${tab === 'matriz' && html`<${Matrix} onPick=${(t) => { setS('types-one', t); setTab('um'); }} />`}
      ${tab === 'um' && html`<${OneType} />`}
      ${tab === 'dois' && html`<${TwoTypes} />`}
      ${tab === 'contra' && html`<${UseAgainst} />`}
    </div>
  </section>`;
}

function Legend() {
  return html`<p class="legend">${[0, 0.5, 1, 2].map((m) => html`<span><${Mult} m=${m} /> ${multWord(m)}</span>`)}</p>`;
}

function Matrix({ onPick }) {
  const { chart } = useData();
  const [hl, setHl] = useState([null, null]);
  return html`<div>
    <${Legend} />
    <p class="muted small">Linhas: tipo do <strong>golpe (atacante)</strong>. Colunas: tipo do <strong>Pokémon que recebe (defensor)</strong>. Clique no nome de um tipo para ver os detalhes.</p>
    <div class="matrix-wrap" onMouseLeave=${() => setHl([null, null])}>
      <table class="matrix">
        <caption class="sr-only">Tabela de eficácia: tipo atacante nas linhas, tipo defensor nas colunas</caption>
        <thead><tr><th scope="col" class="corner"><span>Atq ↓ / Def →</span></th>
          ${TYPES.map((d, j) => html`<th scope="col" class=${hl[1] === j ? 'hl' : ''}>
            <button type="button" class="mh" style=${`background:${TYPE_INFO[d].c};color:${TYPE_INFO[d].fg}`} title=${typePt(d)}
              aria-label=${typePt(d)} onClick=${() => onPick(d)}>${TYPE_INFO[d].ab}</button></th>`)}</tr></thead>
        <tbody>${TYPES.map((a, i) => html`<tr class=${hl[0] === i ? 'hl' : ''}>
          <th scope="row"><button type="button" class="mh row" style=${`background:${TYPE_INFO[a].c};color:${TYPE_INFO[a].fg}`}
            onClick=${() => onPick(a)}>${typePt(a)}</button></th>
          ${TYPES.map((d, j) => {
            const m = chart[a][d];
            return html`<td class=${multClass(m) + (hl[0] === i || hl[1] === j ? ' cross' : '')} onMouseEnter=${() => setHl([i, j])}
              title=${`${typePt(a)} → ${typePt(d)}: ${multLabel(m)} (${multWord(m)})`}>
              <span aria-hidden="true">${m === 1 ? '' : multLabel(m).replace('×', '')}</span>
              <span class="sr-only">${multLabel(m)}</span></td>`;
          })}
        </tr>`)}</tbody>
      </table>
    </div>
  </div>`;
}

function TypePicker({ value, onChange, label, allowNone }) {
  return html`<fieldset class="picker"><legend>${label}</legend>
    <div class="chip-grid">
      ${allowNone && html`<button type="button" class=${'chip chip-sm chip-none' + (value ? ' chip-off' : '')} aria-pressed=${String(!value)} onClick=${() => onChange(null)}>Nenhum</button>`}
      ${TYPES.map((t) => html`<${TypeChip} t=${t} small pressed=${value === t} onClick=${() => onChange(t)} />`)}
    </div></fieldset>`;
}

function OneType() {
  const { chart } = useData();
  const [t, setT] = useS('types-one', 'fire');
  const atk = chart[t];
  const atkG = { 2: [], 0.5: [], 0: [] };
  TYPES.forEach((d) => { if (atkG[atk[d]]) atkG[atk[d]].push(d); });
  const def = defenseProfile(chart, [t]);
  const defG = { 2: [], 0.5: [], 0: [] };
  TYPES.forEach((a) => { if (defG[def[a]]) defG[def[a]].push(a); });
  return html`<div>
    <${TypePicker} label="Escolha um tipo" value=${t} onChange=${setT} />
    <div class="two-col">
      <section><h2>Atacando com <${TypeChip} t=${t} small /></h2>
        <${MultGroups} groups=${atkG} labels=${[[2, 'Super efetivo contra'], [0.5, 'Pouco efetivo contra'], [0, 'Sem efeito contra']]} /></section>
      <section><h2>Defendendo como <${TypeChip} t=${t} small /></h2>
        <${MultGroups} groups=${defG} labels=${[[2, 'Recebe super efetivo de'], [0.5, 'Resiste a'], [0, 'Imune a']]} /></section>
    </div>
  </div>`;
}

function TwoTypes() {
  const { chart, index } = useData();
  const [pair, setPair] = useS('types-two', ['water', 'ground']);
  const [a, b] = pair;
  const types = [a, b].filter(Boolean);
  const g = groupByMult(defenseProfile(chart, types));
  const mons = useMemo(() => index.filter((p) => p.types.length === types.length && types.every((t) => p.types.includes(t))), [index, a, b]);
  return html`<div>
    <div class="two-col">
      <${TypePicker} label="Primeiro tipo" value=${a} onChange=${(t) => setPair([t, b === t ? null : b])} />
      <${TypePicker} label="Segundo tipo" value=${b} allowNone onChange=${(t) => setPair([a, t === a ? null : t])} />
    </div>
    <h2>Defesa de <${Types} types=${types} small /></h2>
    <${MultGroups} groups=${g} labels=${DEF_LABELS} />
    <h3>Pokémon com ${types.length === 1 ? 'apenas este tipo' : 'esta combinação'} (${mons.length})</h3>
    ${mons.length === 0 ? html`<p class="muted">Nenhum Pokémon tem exatamente esta combinação.</p>` : html`
    <ul class="mini-list">${mons.slice(0, 60).map((p) => html`<li><a href=${'#/p/' + p.id}>
      <${PokeImg} id=${p.id} name=${prettyName(p.name)} size=${56} /><span>${prettyName(p.name)}</span></a></li>`)}</ul>
    ${mons.length > 60 && html`<p class="muted small">Mostrando 60 de ${mons.length}.</p>`}`}
  </div>`;
}

function UseAgainst() {
  const { chart, byId } = useData();
  const [st, setSt] = useS('types-against', { pid: 130, types: null });
  const p = st.pid ? byId.get(st.pid) : null;
  const def = p ? p.types : st.types || ['dragon'];
  const prof = defenseProfile(chart, def);
  const ranked = TYPES.slice().sort((x, y) => prof[y] - prof[x]);
  const groups = groupByMult(prof);
  const best = ranked.filter((t) => prof[t] > 1);
  const toggle = (t) => {
    const cur = p ? [] : (st.types || []);
    const n = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t].slice(-2);
    setSt({ pid: null, types: n.length ? n : ['dragon'] });
  };
  return html`<div>
    <p>Escolha o adversário (um Pokémon ou até dois tipos) e veja quais tipos de golpe usar.</p>
    <div class="against-pick">
      <div class="grow"><span class="lbl">Pokémon adversário</span>
        <${SearchBox} id="against-search" label="Buscar Pokémon adversário" onPick=${(x) => setSt({ pid: x.id, types: null })} /></div>
    </div>
    <fieldset class="picker"><legend>…ou tipos do adversário (até 2)</legend>
      <div class="chip-grid">${TYPES.map((t) => html`<${TypeChip} t=${t} small pressed=${!p && def.includes(t)} onClick=${() => toggle(t)} />`)}</div>
    </fieldset>
    <div class="against card">
      ${p ? html`<a href=${'#/p/' + p.id} class="against-who"><${PokeImg} id=${p.id} name=${prettyName(p.name)} size=${88} />
        <span><span class="pnum">${num(p.sid)}</span> <strong>${prettyName(p.name)}</strong><br /><${Types} types=${p.types} small /></span></a>`
        : html`<div class="against-who"><strong>Adversário:</strong> <${Types} types=${def} small /></div>`}
      <div>
        <h2>Melhores tipos de ataque</h2>
        ${best.length ? html`<ol class="best">${best.map((t) => html`<li><${TypeChip} t=${t} /> <${Mult} m=${prof[t]} /></li>`)}</ol>`
          : html`<p class="muted">Nenhum tipo é super efetivo; use golpes de dano normal.</p>`}
      </div>
    </div>
    <h3>Evite</h3>
    <${MultGroups} groups=${groups} labels=${[[0.5, 'Pouco efetivo (½×)'], [0.25, 'Muito pouco efetivo (¼×)'], [0, 'Sem efeito (0×)']]} />
  </div>`;
}
