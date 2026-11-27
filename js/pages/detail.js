import { html, useState, useEffect, useMemo } from '../../vendor/preact-htm.js';
import { rest, getMoves, idFromUrl } from '../api.js';
import {
  useData, useAsync, PokeImg, Types, TypeChip, StatBars, Radar, Tabs, ErrorBox, Loading, MultGroups, FavButton,
  prettyName, num, typePt, go,
} from '../components.js';
import { defenseProfile, groupByMult, TYPES } from '../types.js';
import { pushHistory, addCompare, addToTeam } from '../store.js';

const DEF_LABELS = [[4, 'Muito fraco (4×)'], [2, 'Fraco (2×)'], [0.5, 'Resiste (½×)'], [0.25, 'Resiste muito (¼×)'], [0, 'Imune (0×)']];

function latestText(entries, field) {
  if (!entries) return '';
  const pick = (l) => entries.filter((e) => e.language.name === l);
  const list = pick('pt-br').length ? pick('pt-br') : pick('en');
  const e = list[list.length - 1];
  return e ? e[field].replace(/[\f\n\r­]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

function qualityLabel(p) {
  if (p >= 90) return 'Excepcional';
  if (p >= 70) return 'Alto';
  if (p >= 40) return 'Médio';
  return 'Baixo';
}

export function Detail({ idOrName }) {
  const { byId, byName, avg, pctOf, chart } = useData();
  const entry = /^\d+$/.test(idOrName) ? byId.get(Number(idOrName)) : byName.get(idOrName);
  const [tab, setTab] = useState('status');
  const [shiny, setShiny] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { if (entry) pushHistory(entry.id); }, [entry && entry.id]);

  const pk = useAsync(() => (entry ? rest('pokemon/' + entry.id) : Promise.reject(new Error('Pokémon não encontrado.'))), [idOrName]);
  const sp = useAsync(() => (pk.data ? rest(pk.data.species.url) : new Promise(() => {})), [pk.data]);

  if (!entry) return html`<${ErrorBox} what="este Pokémon" error=${new Error(`Nenhum Pokémon com "${idOrName}".`)} />`;

  const name = prettyName(entry.name);
  const species = sp.data;
  const genus = species ? latestText(species.genera, 'genus') : '';
  const flavor = species ? latestText(species.flavor_text_entries, 'flavor_text') : '';
  const varieties = species ? species.varieties : [];
  const cry = pk.data && pk.data.cries && (pk.data.cries.latest || pk.data.cries.legacy);
  const prev = entry.def && entry.sid > 1 ? byId.get(entry.sid - 1) : null;
  const next = entry.def ? byId.get(entry.sid + 1) : null;
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 3500); };

  return html`<article class="detail" aria-labelledby="pk-name">
    <nav class="pager" aria-label="Pokémon anterior e próximo">
      ${prev ? html`<a href=${'#/p/' + prev.id}>← ${num(prev.sid)} ${prettyName(prev.name)}</a>` : html`<span></span>`}
      ${next && next.def ? html`<a href=${'#/p/' + next.id}>${num(next.sid)} ${prettyName(next.name)} →</a>` : html`<span></span>`}
    </nav>
    <div class="hero card">
      <div class="hero-img">
        <${PokeImg} id=${entry.id} name=${name} shiny=${shiny} size=${300} eager cls="big" />
        <div class="hero-img-actions">
          <button type="button" class=${'btn ghost' + (shiny ? ' on' : '')} aria-pressed=${String(shiny)} onClick=${() => setShiny(!shiny)}>✦ ${shiny ? 'Shiny' : 'Normal'}</button>
          ${cry && html`<button type="button" class="btn ghost" onClick=${() => { const a = new Audio(cry); a.volume = 0.4; a.play().catch(() => flash('Não foi possível tocar o som.')); }}>🔊 Som</button>`}
        </div>
      </div>
      <div class="hero-info">
        <p class="pnum big">${num(entry.sid)}</p>
        <h1 id="pk-name">${name}</h1>
        ${genus && html`<p class="muted">${genus}</p>`}
        <${Types} types=${entry.types} />
        <dl class="facts">
          <div><dt>Altura</dt><dd>${(entry.h / 10).toLocaleString('pt-BR')} m</dd></div>
          <div><dt>Peso</dt><dd>${(entry.w / 10).toLocaleString('pt-BR')} kg</dd></div>
          <div><dt>Geração</dt><dd>${entry.gen}ª</dd></div>
          <div><dt>Status total</dt><dd>${entry.total}</dd></div>
        </dl>
        ${flavor && html`<p class="flavor">${flavor}</p>`}
        ${varieties.length > 1 && html`<div class="forms"><span class="lbl">Formas:</span>
          ${varieties.map((v) => { const id = idFromUrl(v.pokemon.url); return html`<a href=${'#/p/' + id}
            class=${'pill' + (id === entry.id ? ' on' : '')} aria-current=${id === entry.id ? 'page' : undefined}>${prettyName(v.pokemon.name)}</a>`; })}
        </div>`}
        <div class="actions">
          <${FavButton} id=${entry.id} name=${name} />
          <button type="button" class="btn" onClick=${() => { const ok = addCompare(entry.id); flash(ok ? 'Adicionado ao comparador.' : 'O comparador já tem 3 Pokémon. Remova um antes.'); }}>⇄ Comparar</button>
          <button type="button" class="btn" onClick=${() => { const r = addToTeam(entry.id); flash(r.ok ? `Adicionado ao time "${r.team.name}".` : `O time "${r.team.name}" já tem 6 Pokémon.`); }}>+ Time</button>
        </div>
        <p class="flash" role="status" aria-live="polite">${msg}</p>
      </div>
    </div>

    <${Tabs} label="Seções do Pokémon" active=${tab} onChange=${setTab}
      tabs=${[['status', 'Status'], ['habilidades', 'Habilidades'], ['tipos', 'Fraquezas'], ['evolucao', 'Evolução'], ['golpes', 'Golpes']]} />
    <div class="tabpanel card" role="tabpanel" aria-labelledby=${'tab-' + tab}>
      ${tab === 'status' && html`<${StatsTab} entry=${entry} avg=${avg} pctOf=${pctOf} name=${name} />`}
      ${tab === 'habilidades' && html`<${AbilitiesTab} pk=${pk} />`}
      ${tab === 'tipos' && html`<${TypesTab} entry=${entry} chart=${chart} />`}
      ${tab === 'evolucao' && html`<${EvoTab} species=${sp} current=${entry.sid} />`}
      ${tab === 'golpes' && html`<${MovesTab} id=${entry.id} />`}
    </div>
  </article>`;
}

function StatsTab({ entry, avg, pctOf, name }) {
  const pct = entry.stats.map((v, i) => pctOf(i, v));
  const tp = pctOf('total', entry.total);
  const best = entry.stats.indexOf(Math.max(...entry.stats));
  const STAT = ['PS', 'Ataque', 'Defesa', 'Ataque Especial', 'Defesa Especial', 'Velocidade'];
  return html`<div class="stats-layout">
    <div>
      <div class="quality">
        <div><span class="lbl">Qualidade geral</span><strong>${qualityLabel(tp)}</strong></div>
        <div><span class="lbl">Total maior que</span><strong>${tp}%</strong><span class="muted">dos Pokémon</span></div>
        <div><span class="lbl">Ponto forte</span><strong>${STAT[best]}</strong></div>
      </div>
      <${StatBars} stats=${entry.stats} avg=${avg} pct=${pct} />
      <p class="muted small">% = percentil: parcela dos Pokémon (formas padrão) com valor menor.</p>
    </div>
    <${Radar} series=${[{ label: name, values: entry.stats, color: 'var(--accent)' }, { label: 'Média geral', values: avg, color: 'var(--muted)', dash: '5 4' }]} />
  </div>`;
}

function AbilitiesTab({ pk }) {
  const ab = useAsync(() => (pk.data ? Promise.all(pk.data.abilities.map((a) => rest(a.ability.url).then((d) => ({ d, hidden: a.is_hidden })))) : new Promise(() => {})), [pk.data]);
  if (pk.error) return html`<${ErrorBox} what="as habilidades" error=${pk.error} retry=${pk.retry} />`;
  if (ab.error) return html`<${ErrorBox} what="as habilidades" error=${ab.error} retry=${ab.retry} />`;
  if (!ab.data) return html`<${Loading} text="Carregando habilidades…" />`;
  return html`<ul class="abilities">${ab.data.map(({ d, hidden }) => {
    const nm = (d.names.find((n) => n.language.name === 'en') || {}).name || prettyName(d.name);
    const ptFlavor = d.flavor_text_entries.filter((e) => e.language.name === 'pt-br').pop();
    const en = d.effect_entries.find((e) => e.language.name === 'en');
    const text = ptFlavor ? ptFlavor.flavor_text : en ? en.short_effect : latestText(d.flavor_text_entries, 'flavor_text');
    return html`<li class="ability">
      <h3>${nm} ${hidden && html`<span class="tag">Oculta</span>`}</h3>
      <p>${(text || 'Sem descrição na PokéAPI.').replace(/\s+/g, ' ')}</p>
      ${!ptFlavor && en && en.effect && en.effect !== en.short_effect && html`<details><summary>Efeito completo</summary><p>${en.effect.replace(/\s+/g, ' ')}</p></details>`}
    </li>`;
  })}</ul>
  <p class="muted small">Descrições em inglês quando a PokéAPI não tem a tradução em português.</p>`;
}

function TypesTab({ entry, chart }) {
  const prof = defenseProfile(chart, entry.types);
  const g = groupByMult(prof);
  const stab = TYPES.filter((d) => entry.types.some((a) => chart[a][d] === 2));
  return html`<div class="two-col">
    <section><h2>Defesa</h2><p class="muted small">Dano que ${entry.types.map(typePt).join('/')} recebe de cada tipo de ataque.</p>
      <${MultGroups} groups=${g} labels=${DEF_LABELS} /></section>
    <section><h2>Ataque com golpes do próprio tipo</h2>
      <p class="muted small">Tipos atingidos com 2× por golpes ${entry.types.map(typePt).join(' ou ')}.</p>
      <div class="chip-grid">${stab.length ? stab.map((t) => html`<${TypeChip} t=${t} small />`) : html`<span class="muted">Nenhum</span>`}</div>
      <p class="muted small">Habilidades (ex.: Levitate) e itens podem mudar esses valores em batalha.</p>
    </section>
  </div>`;
}

function evoCond(d) {
  const p = [];
  const trig = d.trigger && d.trigger.name;
  if (d.min_level) p.push('Nível ' + d.min_level);
  if (trig === 'use-item' && d.item) p.push('Usar ' + prettyName(d.item.name));
  if (trig === 'trade') p.push('Troca' + (d.held_item ? ' segurando ' + prettyName(d.held_item.name) : '') + (d.trade_species ? ' com ' + prettyName(d.trade_species.name) : ''));
  else if (d.held_item) p.push('Segurando ' + prettyName(d.held_item.name));
  if (d.min_happiness) p.push('Amizade alta');
  if (d.min_affection) p.push('Afeição alta');
  if (d.min_beauty) p.push('Beleza alta');
  if (d.time_of_day) p.push({ day: 'de dia', night: 'à noite', dusk: 'ao entardecer', 'full-moon': 'na lua cheia' }[d.time_of_day] || d.time_of_day);
  if (d.known_move) p.push('Sabendo ' + prettyName(d.known_move.name));
  if (d.known_move_type) p.push('Sabendo golpe ' + typePt(d.known_move_type.name));
  if (d.location) p.push('Em ' + prettyName(d.location.name));
  if (d.gender === 1) p.push('Fêmea');
  if (d.gender === 2) p.push('Macho');
  if (d.needs_overworld_rain) p.push('com chuva');
  if (d.party_species) p.push('com ' + prettyName(d.party_species.name) + ' no time');
  if (d.party_type) p.push('com tipo ' + typePt(d.party_type.name) + ' no time');
  if (d.relative_physical_stats === 1) p.push('Ataque > Defesa');
  if (d.relative_physical_stats === -1) p.push('Ataque < Defesa');
  if (d.relative_physical_stats === 0) p.push('Ataque = Defesa');
  if (d.turn_upside_down) p.push('console de cabeça para baixo');
  const special = {
    shed: 'Vaga livre no time ao evoluir Nincada', spin: 'Girar segurando um doce', 'tower-of-darkness': 'Torre da Escuridão',
    'tower-of-waters': 'Torre das Águas', 'three-critical-hits': '3 acertos críticos numa batalha', 'take-damage': 'Após receber dano',
    'agile-style-move': 'Usar golpe em estilo ágil', 'strong-style-move': 'Usar golpe em estilo forte', 'recoil-damage': 'Após dano de recuo',
    other: 'Condição especial',
  };
  if (special[trig]) p.push(special[trig]);
  if (!p.length) p.push(trig === 'level-up' ? 'Subir de nível' : prettyName(trig || ''));
  return p.join(', ');
}

function EvoNode({ node, current }) {
  const sid = idFromUrl(node.species.url);
  const name = prettyName(node.species.name);
  return html`<div class="evo-node">
    <a href=${'#/p/' + sid} class=${'evo-card card' + (sid === current ? ' on' : '')} aria-current=${sid === current ? 'page' : undefined}>
      <${PokeImg} id=${sid} name=${name} size=${96} />
      <span class="pnum">${num(sid)}</span><span>${name}</span>
    </a>
    ${node.evolves_to.length > 0 && html`<div class="evo-branches">
      ${node.evolves_to.map((c) => {
        const conds = [...new Set(c.evolution_details.map(evoCond))].slice(0, 2).join(' ou ');
        return html`<div class="evo-branch"><div class="evo-arrow"><span aria-hidden="true">→</span><small>${conds}</small></div>
          <${EvoNode} node=${c} current=${current} /></div>`;
      })}
    </div>`}
  </div>`;
}

function EvoTab({ species, current }) {
  const ev = useAsync(() => (species.data && species.data.evolution_chain ? rest(species.data.evolution_chain.url) : species.data ? Promise.resolve(null) : new Promise(() => {})), [species.data]);
  if (species.error) return html`<${ErrorBox} what="a evolução" error=${species.error} retry=${species.retry} />`;
  if (ev.error) return html`<${ErrorBox} what="a linha evolutiva" error=${ev.error} retry=${ev.retry} />`;
  if (ev.loading) return html`<${Loading} text="Carregando evolução…" />`;
  if (!ev.data) return html`<p class="muted">Sem linha evolutiva.</p>`;
  return html`<div class="evo-wrap">
    ${ev.data.chain.evolves_to.length === 0 && html`<p class="muted">Este Pokémon não evolui.</p>`}
    <${EvoNode} node=${ev.data.chain} current=${current} />
  </div>`;
}

const METHODS = [['level-up', 'Por nível'], ['machine', 'TM/TR'], ['egg', 'Ovo'], ['tutor', 'Tutor'], ['other', 'Outros']];
const CAT = { physical: 'Físico', special: 'Especial', status: 'Status' };
const methodKey = (m) => (['level-up', 'machine', 'egg', 'tutor'].includes(m) ? m : 'other');

function MovesTab({ id }) {
  const mv = useAsync(() => getMoves(id), [id]);
  const [vg, setVg] = useState(null);
  const [method, setMethod] = useState('level-up');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(['level', 1]);

  const vgs = useMemo(() => {
    if (!mv.data) return [];
    const m = new Map();
    mv.data.forEach((x) => m.set(x.vg, x.vgId));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }, [mv.data]);
  const defVg = useMemo(() => {
    if (!mv.data) return null;
    const withLevel = vgs.find((v) => mv.data.some((x) => x.vg === v && x.method === 'level-up'));
    return withLevel || vgs[0];
  }, [vgs]);
  const curVg = vg && vgs.includes(vg) ? vg : defVg;

  if (mv.error) return html`<${ErrorBox} what="os golpes" error=${mv.error} retry=${mv.retry} />`;
  if (!mv.data) return html`<${Loading} text="Carregando golpes…" />`;
  if (!mv.data.length) return html`<p class="muted">A PokéAPI não tem golpes para esta forma.</p>`;

  const inVg = mv.data.filter((x) => x.vg === curVg);
  const counts = {};
  inVg.forEach((x) => { const k = methodKey(x.method); counts[k] = (counts[k] || 0) + 1; });
  const seen = new Set();
  let rows = inVg.filter((x) => methodKey(x.method) === method && (!q || x.name.includes(q.toLowerCase().trim().replace(/\s+/g, '-'))))
    .filter((x) => { const k = x.name + x.level; if (seen.has(k)) return false; seen.add(k); return true; });
  const [sk, sd] = sort;
  rows = rows.sort((a, b) => {
    const A = a[sk], B = b[sk];
    if (A == null && B == null) return a.name.localeCompare(b.name);
    if (A == null) return 1; if (B == null) return -1;
    return (typeof A === 'string' ? A.localeCompare(B) : A - B) * sd || a.name.localeCompare(b.name);
  });
  const th = (k, l) => html`<th scope="col" aria-sort=${sk === k ? (sd === 1 ? 'ascending' : 'descending') : 'none'}>
    <button type="button" class="th-btn" onClick=${() => setSort([k, sk === k ? -sd : 1])}>${l}${sk === k ? (sd === 1 ? ' ↑' : ' ↓') : ''}</button></th>`;

  return html`<div>
    <div class="dex-bar">
      <label class="field"><span class="lbl">Jogo</span>
        <select value=${curVg} onChange=${(e) => setVg(e.target.value)}>${vgs.map((v) => html`<option value=${v}>${prettyName(v)}</option>`)}</select></label>
      <label class="field grow"><span class="lbl">Buscar golpe</span>
        <input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="ex. flamethrower" /></label>
    </div>
    <div class="seg" role="group" aria-label="Forma de aprendizado">
      ${METHODS.map(([k, l]) => html`<button type="button" aria-pressed=${String(method === k)} class=${method === k ? 'on' : ''}
        onClick=${() => { setMethod(k); setSort([k === 'level-up' ? 'level' : 'name', 1]); }}>${l} <span class="count">${counts[k] || 0}</span></button>`)}
    </div>
    ${rows.length === 0 ? html`<p class="muted">Nenhum golpe nesta forma de aprendizado para ${prettyName(curVg)}.</p>` : html`
    <div class="table-wrap"><table class="moves">
      <thead><tr>${method === 'level-up' && th('level', 'Nv.')}${th('name', 'Golpe')}${th('type', 'Tipo')}${th('cat', 'Categoria')}${th('power', 'Poder')}${th('acc', 'Precisão')}${th('pp', 'PP')}</tr></thead>
      <tbody>${rows.map((r) => html`<tr>
        ${method === 'level-up' && html`<td title=${r.level === 0 ? 'Aprende ao evoluir' : ''}>${r.level === 0 ? 'Evo.' : r.level}</td>`}
        <td class="mname">${prettyName(r.name)}</td>
        <td>${r.type ? html`<${TypeChip} t=${r.type} small />` : '—'}</td>
        <td><span class=${'cat cat-' + r.cat}>${CAT[r.cat] || '—'}</span></td>
        <td>${r.power ?? '—'}</td><td>${r.acc != null ? r.acc + '%' : '—'}</td><td>${r.pp ?? '—'}</td>
      </tr>`)}</tbody>
    </table></div>`}
  </div>`;
}
