import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { useData, PokeCard, PokeImg, Types, prettyName, num } from '../components.js';
import { clearCache, cacheInfo } from '../api.js';
import { useS } from '../store.js';

export function More({ theme, setTheme }) {
  const { byId } = useData();
  const [favs] = useS('favs', []);
  const [hist, setHist] = useS('history', []);
  const [count, setCount] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { cacheInfo().then(setCount); }, []);

  return html`<section aria-labelledby="more-title">
    <div class="page-head"><h1 id="more-title">Mais</h1></div>

    <div class="card">
      <h2>Favoritos <span class="muted">(${favs.length})</span></h2>
      ${favs.length === 0 ? html`<p class="muted">Toque no ♡ de qualquer Pokémon para guardá-lo aqui.</p>`
        : html`<div class="grid">${favs.map((id) => byId.get(id)).filter(Boolean).map((p) => html`<${PokeCard} key=${p.id} p=${p} />`)}</div>`}
    </div>

    <div class="card">
      <div class="row-between"><h2>Histórico <span class="muted">(últimas ${hist.length})</span></h2>
        ${hist.length > 0 && html`<button type="button" class="btn ghost" onClick=${() => setHist([])}>Limpar histórico</button>`}</div>
      ${hist.length === 0 ? html`<p class="muted">As páginas de Pokémon que você abrir aparecem aqui.</p>`
        : html`<ul class="hist">${hist.map((id) => byId.get(id)).filter(Boolean).map((p) => html`<li><a href=${'#/p/' + p.id}>
          <${PokeImg} id=${p.id} name=${prettyName(p.name)} size=${48} /><span class="pnum">${num(p.sid)}</span>
          <span class="grow">${prettyName(p.name)}</span><${Types} types=${p.types} small /></a></li>`)}</ul>`}
    </div>

    <div class="card">
      <h2>Aparência</h2>
      <div class="seg" role="radiogroup" aria-label="Tema">
        ${[['system', 'Igual ao sistema'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => html`<button type="button" role="radio"
          aria-checked=${String(theme === k)} class=${theme === k ? 'on' : ''} onClick=${() => setTheme(k)}>${l}</button>`)}
      </div>
    </div>

    <div class="card">
      <h2>Dados e cache</h2>
      <p>Os dados vêm da <a href="https://pokeapi.co" target="_blank" rel="noopener">PokéAPI</a>. Cada consulta fica guardada neste navegador
        (IndexedDB) por 30 dias, então as páginas já abertas carregam na hora e funcionam sem internet. As imagens ficam no cache do próprio navegador.</p>
      <p class="muted">${count == null ? '' : `${count} consultas guardadas.`}</p>
      <button type="button" class="btn" onClick=${async () => {
        try { await clearCache(); setCount(0); setMsg('Cache limpo. Os dados serão baixados de novo quando necessário.'); }
        catch { setMsg('Não foi possível limpar o cache.'); }
      }}>Limpar cache de dados</button>
      <p class="flash" role="status" aria-live="polite">${msg}</p>
    </div>

    <div class="card">
      <h2>Atalhos</h2>
      <ul class="plain"><li><kbd>Ctrl</kbd> + <kbd>K</kbd> ou <kbd>/</kbd>: buscar Pokémon</li>
        <li><kbd>←</kbd> <kbd>→</kbd>: trocar de aba nas abas selecionadas</li></ul>
    </div>
  </section>`;
}
