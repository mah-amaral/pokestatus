import { html, render, useState, useEffect, useMemo } from '../vendor/preact-htm.js';
import { getIndex, getTypeChart } from './api.js';
import { DataCtx, SearchBox, ErrorBox, Loading, go } from './components.js';
import { useS } from './store.js';
import { Pokedex } from './pages/pokedex.js';
import { Detail } from './pages/detail.js';
import { TypesPage } from './pages/types.js';
import { Compare } from './pages/compare.js';
import { Team } from './pages/team.js';
import { More } from './pages/more.js';

const NAV = [
  ['', 'Pokédex', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['tipos', 'Tipos', 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 3v18 M4 7.5l16 9 M20 7.5l-16 9'],
  ['comparar', 'Comparar', 'M5 20V9 M12 20V4 M19 20v-7'],
  ['time', 'Time', 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M2 20c0-3 3-5 6-5s6 2 6 5 M12 17c.8-1.3 2.3-2 4-2 3 0 6 2 6 5'],
  ['mais', 'Mais', 'M5 12h.01 M12 12h.01 M19 12h.01'],
];

function parse(hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  return { page: parts[0] || '', arg: parts[1] || '' };
}

function useRoute() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const f = () => setH(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return parse(h);
}



function useTheme() {
  const [theme, setTheme] = useS('theme', 'system');
  useEffect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  return [theme, setTheme];
}

function Logo() {
  return html`<svg class="logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
    <path d="M16 2l12 7v14l-12 7-12-7V9z" fill="var(--accent)" />
    <circle cx="16" cy="16" r="7.5" fill="none" stroke="#fff" stroke-width="2" />
    <path d="M16 10.5l2.2 5.5-2.2 5.5-2.2-5.5z" fill="var(--coral)" />
  </svg>`;
}

function Icon({ d }) {
  return html`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d} /></svg>`;
}

function App() {
  const route = useRoute();
  const [theme, setTheme] = useTheme();
  const [online, setOnline] = useState(navigator.onLine);
  const [progress, setProgress] = useState(null);
  const [state, setState] = useState({ index: null, chart: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    setState((s) => ({ ...s, error: null }));
    Promise.all([getIndex((d, t) => setProgress([d, t])), getTypeChart()])
      .then(([index, chart]) => setState({ index, chart, error: null }))
      .catch((error) => setState((s) => ({ ...s, error })));
  }, [attempt]);

  // Ctrl+K ou "/" focam a busca
  useEffect(() => {
    const f = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || (e.key === '/' && !['input', 'textarea', 'select'].includes(tag))) {
        e.preventDefault();
        document.getElementById('global-search')?.focus();
      }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);

  useEffect(() => { if (route.page !== '') window.scrollTo(0, 0); }, [route.page, route.arg]);

  const data = useMemo(() => {
    if (!state.index) return { chart: state.chart };
    const index = state.index;
    const byId = new Map(index.map((p) => [p.id, p]));
    const byName = new Map(index.map((p) => [p.name, p]));
    const defs = index.filter((p) => p.def);
    const avg = [0, 1, 2, 3, 4, 5].map((i) => defs.reduce((a, p) => a + p.stats[i], 0) / defs.length);
    const sorted = [0, 1, 2, 3, 4, 5].map((i) => defs.map((p) => p.stats[i]).sort((a, b) => a - b));
    const sortedTotal = defs.map((p) => p.total).sort((a, b) => a - b);
    const below = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo; };
    const pctOf = (i, v) => Math.round((below(i === 'total' ? sortedTotal : sorted[i], v) / defs.length) * 100);
    return { index, byId, byName, avg, pctOf, chart: state.chart };
  }, [state.index, state.chart]);

  const ready = state.index && state.chart;
  const titles = { '': 'Pokédex', p: 'Detalhe', tipos: 'Tipos', comparar: 'Comparar', time: 'Time', mais: 'Mais' };
  useEffect(() => { document.title = `${titles[route.page] || 'PokeStatus'} · PokeStatus`; }, [route.page]);

  let page;
  if (state.error && !ready) page = html`<${ErrorBox} what="os dados da PokéAPI" error=${state.error} retry=${() => setAttempt((a) => a + 1)} />`;
  else if (!ready) page = html`<${Loading} text=${progress ? `Carregando Pokémon… ${progress[0]} de ${progress[1]}` : 'Carregando dados da PokéAPI…'} />`;
  else if (route.page === 'p') page = html`<${Detail} key=${route.arg} idOrName=${route.arg} />`;
  else if (route.page === 'tipos') page = html`<${TypesPage} arg=${route.arg} />`;
  else if (route.page === 'comparar') page = html`<${Compare} />`;
  else if (route.page === 'time') page = html`<${Team} />`;
  else if (route.page === 'mais') page = html`<${More} theme=${theme} setTheme=${setTheme} />`;
  else page = html`<${Pokedex} />`;

  const activeNav = route.page === 'p' ? '' : route.page;
  const cycleTheme = () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
      (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    setTheme(dark ? 'light' : 'dark');
  };

  return html`<${DataCtx.Provider} value=${data}>
    <a href="#main" class="skip" onClick=${(e) => { e.preventDefault(); document.getElementById('main').focus(); }}>Pular para o conteúdo</a>
    <header class="topbar">
      <a href="#/" class="brand" aria-label="PokeStatus, ir para a Pokédex"><${Logo} /><span>PokeStatus</span></a>
      <div class="top-search"><${SearchBox} id="global-search" compact placeholder="Buscar nome ou nº  (Ctrl+K)" onPick=${(p) => go('p/' + p.id)} /></div>
      <button type="button" class="icon-btn" onClick=${cycleTheme} aria-label="Alternar modo claro/escuro" title="Modo claro/escuro">
        <${Icon} d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </button>
    </header>
    ${!online && html`<div class="offline" role="status">Sem conexão: mostrando dados salvos no navegador. Consultas novas voltam quando a internet voltar.</div>`}
    <div class="shell">
      <nav class="nav" aria-label="Navegação principal">
        ${NAV.map(([k, l, d]) => html`<a href=${'#/' + k} class=${activeNav === k ? 'on' : ''} aria-current=${activeNav === k ? 'page' : undefined}>
          <${Icon} d=${d} /><span>${l}</span></a>`)}
      </nav>
      <main id="main" tabindex="-1">${page}
        <footer class="foot">
          <p>Pokémon e todos os nomes, personagens e imagens relacionados são marcas registradas de seus respectivos detentores
          (Nintendo, Game Freak, Creatures). PokeStatus é um projeto pessoal, não comercial e sem vínculo oficial.
          Dados e imagens fornecidos pela <a href="https://pokeapi.co" target="_blank" rel="noopener">PokéAPI</a>.</p>
        </footer>
      </main>
    </div>
  <//>`;
}

render(html`<${App} />`, document.getElementById('app'));
