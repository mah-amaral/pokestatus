import { html, useState } from '../../vendor/preact-htm.js';
import { useData, SearchBox, PokeImg, Types, TypeChip, Mult, prettyName, num } from '../components.js';
import { defenseProfile, TYPES, typePt } from '../types.js';
import { useS, getTeams } from '../store.js';

export function Team() {
  const { byId, chart } = useData();
  const [teams, setTeams] = useS('teams', getTeams());
  const [curId, setCur] = useS('team-current', teams[0].id);
  const team = teams.find((t) => t.id === curId) || teams[0];
  const [editing, setEditing] = useState(false);

  const update = (fn) => setTeams(teams.map((t) => (t.id === team.id ? fn({ ...t, members: [...t.members] }) : t)));
  const addMember = (p) => update((t) => { if (t.members.length < 6) t.members.push({ id: p.id, extra: [] }); return t; });
  const newTeam = () => {
    const t = { id: 't' + Date.now(), name: `Time ${teams.length + 1}`, members: [] };
    setTeams([...teams, t]); setCur(t.id);
  };
  const delTeam = () => {
    if (!confirm(`Excluir o time "${team.name}"? Isso não pode ser desfeito.`)) return;
    const rest = teams.filter((t) => t.id !== team.id);
    const next = rest.length ? rest : [{ id: 't' + Date.now(), name: 'Meu time', members: [] }];
    setTeams(next); setCur(next[0].id);
  };

  const members = team.members.map((m) => ({ ...m, p: byId.get(m.id) })).filter((m) => m.p);

  return html`<section aria-labelledby="team-title">
    <div class="page-head"><h1 id="team-title">Montador de time</h1><p class="muted">Até 6 Pokémon. Os times ficam salvos neste navegador.</p></div>
    <div class="dex-bar">
      <label class="field"><span class="lbl">Time</span>
        <select value=${team.id} onChange=${(e) => setCur(e.target.value)}>${teams.map((t) => html`<option value=${t.id}>${t.name} (${t.members.length})</option>`)}</select></label>
      ${editing
        ? html`<label class="field grow"><span class="lbl">Nome do time</span><input value=${team.name} autoFocus
            onInput=${(e) => update((t) => ({ ...t, name: e.target.value || 'Sem nome' }))} onKeyDown=${(e) => e.key === 'Enter' && setEditing(false)} onBlur=${() => setEditing(false)} /></label>`
        : html`<button type="button" class="btn ghost" onClick=${() => setEditing(true)}>Renomear</button>`}
      <button type="button" class="btn" onClick=${newTeam}>+ Novo time</button>
      <button type="button" class="btn ghost danger" onClick=${delTeam}>Excluir</button>
    </div>

    <div class="team-slots">
      ${members.map((m, i) => html`<div class="card slot">
        <button type="button" class="icon-btn cmp-x" aria-label=${'Remover ' + prettyName(m.p.name) + ' do time'}
          onClick=${() => update((t) => { t.members.splice(i, 1); return t; })}>✕</button>
        <a href=${'#/p/' + m.p.id} class="slot-head"><${PokeImg} id=${m.p.id} name=${prettyName(m.p.name)} size=${80} />
          <span><span class="pnum">${num(m.p.sid)}</span><br /><strong>${prettyName(m.p.name)}</strong></span></a>
        <${Types} types=${m.p.types} small />
        <details class="extra"><summary>Tipos dos golpes ${m.extra.length ? `(+${m.extra.length})` : ''}</summary>
          <p class="muted small">Marque até 4 tipos de golpes extras que ele usa (além dos próprios tipos) para calcular a cobertura.</p>
          <div class="chip-grid">${TYPES.map((t) => html`<${TypeChip} t=${t} small pressed=${m.extra.includes(t)}
            onClick=${() => update((tm) => { const x = tm.members[i]; const ex = x.extra.includes(t) ? x.extra.filter((y) => y !== t) : [...x.extra, t].slice(-4); tm.members[i] = { ...x, extra: ex }; return tm; })} />`)}</div>
        </details>
      </div>`)}
      ${members.length < 6 && html`<div class="card slot add-slot"><span class="lbl">Adicionar (${members.length}/6)</span>
        <${SearchBox} id="team-search" label="Adicionar Pokémon ao time" onPick=${addMember} /></div>`}
    </div>

    ${members.length > 0 && html`<${Analysis} members=${members} chart=${chart} />`}
  </section>`;
}

function Analysis({ members, chart }) {
  const profs = members.map((m) => defenseProfile(chart, m.p.types));
  const rows = TYPES.map((a) => {
    const vals = profs.map((p) => p[a]);
    return { a, vals, weak: vals.filter((v) => v > 1).length, res: vals.filter((v) => v < 1).length };
  });
  const alerts = [];
  rows.filter((r) => r.weak >= 3).sort((x, y) => y.weak - x.weak)
    .forEach((r) => alerts.push(['danger', `${r.weak} Pokémon fracos contra ${typePt(r.a)}`, r.a]));
  rows.filter((r) => r.weak >= 2 && r.res === 0)
    .forEach((r) => alerts.push(['warn', `Ninguém resiste a ${typePt(r.a)} (${r.weak} fracos)`, r.a]));
  const atk = [...new Set(members.flatMap((m) => [...m.p.types, ...m.extra]))];
  const covered = TYPES.filter((d) => atk.some((a) => chart[a][d] === 2));
  const uncovered = TYPES.filter((d) => !covered.includes(d));

  return html`<div class="analysis">
    <div class="card">
      <h2>Alertas</h2>
      ${alerts.length ? html`<ul class="alerts">${alerts.map(([lv, t, ty]) => html`<li class=${lv}><span aria-hidden="true">⚠</span> ${t} <${TypeChip} t=${ty} small /></li>`)}</ul>`
        : html`<p class="ok-msg">✓ Nenhuma fraqueza compartilhada grave.</p>`}
    </div>
    <div class="card">
      <h2>Cobertura ofensiva <span class="muted">${covered.length}/18 tipos</span></h2>
      <p class="muted small">Tipos atingidos com 2× por golpes dos tipos do time${members.some((m) => m.extra.length) ? ' e dos tipos de golpes marcados' : ''}.</p>
      <div class="chip-grid">${covered.map((t) => html`<${TypeChip} t=${t} small />`)}</div>
      ${uncovered.length > 0 && html`<p><strong>Sem super efetividade contra:</strong></p><div class="chip-grid">${uncovered.map((t) => html`<${TypeChip} t=${t} small />`)}</div>`}
    </div>
    <div class="card">
      <h2>Fraquezas defensivas</h2>
      <div class="table-wrap"><table class="team-table">
        <thead><tr><th scope="col">Ataque</th>${members.map((m) => html`<th scope="col" title=${prettyName(m.p.name)}>
          <img src=${`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${m.p.id}.png`} width="40" height="40" alt=${prettyName(m.p.name)} loading="lazy" /></th>`)}
          <th scope="col">Fracos</th><th scope="col">Resistem</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr class=${r.weak >= 3 ? 'row-danger' : ''}>
          <th scope="row"><${TypeChip} t=${r.a} small /></th>
          ${r.vals.map((v) => html`<td>${v === 1 ? html`<span class="muted" aria-label="1×">·</span>` : html`<${Mult} m=${v} />`}</td>`)}
          <td class=${r.weak >= 3 ? 'bad' : ''}>${r.weak || ''}</td><td class=${r.res ? 'good' : ''}>${r.res || ''}</td>
        </tr>`)}</tbody>
      </table></div>
    </div>
  </div>`;
}
