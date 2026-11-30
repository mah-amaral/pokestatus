# PokeStatus

Aplicativo web pessoal para consultar Pokémon: Pokédex com filtros, tabela de tipos, detalhe com status, habilidades, fraquezas, evoluções e golpes, comparador e montador de time.

**Site publicado:** <https://mah-amaral.github.io/pokestatus/>

Projeto pessoal, feito para praticar consumo de APIs (GraphQL e REST), cache no navegador e cálculos sobre uma base pública. Funciona só no navegador, sem servidor próprio. Os dados e as imagens vêm da [PokéAPI](https://pokeapi.co) em tempo de execução.

## Telas

| Tela | O que faz |
|---|---|
| Pokédex | Grade com imagem, número, nome e tipos. Filtros por tipo, geração, status total e status específicos; ordenação por número, nome, total ou qualquer status; carregamento progressivo. |
| Detalhe | Imagem (normal e shiny), som, tipos, altura, peso e formas alternativas; status em barras e radar, com média e percentil; habilidades, incluindo a oculta; fraquezas; linha evolutiva com condições; golpes por jogo e forma de aprendizado. |
| Tipos | Matriz 18×18, análise de um tipo (ataque e defesa), combinação de dois tipos (4× e ¼×) e "usar contra" um Pokémon ou tipo. |
| Comparar | Até 3 Pokémon lado a lado, com status em tabela e radar sobreposto, habilidades e fraquezas. |
| Time | Até 6 Pokémon por time e vários times salvos, com cobertura ofensiva, tabela de fraquezas e alertas. |
| Mais | Favoritos, histórico, tema (claro, escuro ou do sistema) e limpeza do cache. |

## Dados e cache

- **Lista completa:** uma consulta ao GraphQL da PokéAPI traz todos os Pokémon com tipos, status e habilidades. Se ela falhar, o app usa a API REST em lotes.
- **Tabela de tipos:** calculada a partir de `/type/{nome}`.
- **Detalhe:** `/pokemon`, `/pokemon-species`, `/evolution-chain` e `/ability`, buscados só quando a página é aberta. Os golpes vêm do GraphQL, com a API REST como alternativa.
- **Cache:** as respostas ficam no IndexedDB por 30 dias, com uma camada em memória. Sem internet, o app mostra os dados já salvos.
- **Preferências:** favoritos, histórico, times, comparador e tema ficam no `localStorage`.

## Tecnologias

HTML, CSS e JavaScript em módulos, sem etapa de build. Usa [Preact](https://preactjs.com) e [htm](https://github.com/developit/htm) (licença MIT), incluídos em `vendor/`.

## Como executar

Na pasta do projeto, rode o comando abaixo e abra <http://localhost:8765>:

```bash
python -m http.server 8765
```

Abrir o `index.html` direto (duplo clique) não funciona, porque o navegador bloqueia módulos JavaScript em `file://`.

## Aviso

Pokémon e todos os nomes, personagens e imagens relacionados são marcas registradas de seus respectivos detentores (Nintendo, Game Freak e Creatures). Este é um projeto pessoal, não comercial e sem vínculo oficial. Dados e imagens fornecidos pela PokéAPI.
