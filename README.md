# PokeStatus

Aplicativo web pessoal para consultar Pokémon: tabela de tipos, Pokédex com filtros, detalhe com status, habilidades, fraquezas, evoluções e golpes, comparador e montador de time.

Funciona só no navegador, sem servidor próprio. Os dados e as imagens vêm da [PokéAPI](https://pokeapi.co) em tempo de execução.

## Como abrir

- **Online:** https://mahamaral-ds.github.io/pokestatus/
- **No computador (local):** na pasta do projeto, rode o comando abaixo e abra http://localhost:8765

```
python -m http.server 8765
```

Abrir o `index.html` direto (duplo clique) não funciona, porque o navegador bloqueia módulos JavaScript em `file://`.

## Telas

| Tela | O que faz |
|---|---|
| Pokédex | Grade com imagem, número, nome e tipos. Filtros por tipo, geração, status total e status específicos; ordenação por número, nome, total ou qualquer status; carregamento progressivo. |
| Detalhe | Imagem (normal/shiny), som, tipos, altura, peso, formas alternativas; status em barras e radar com média e percentil; habilidades (incluindo a oculta); fraquezas; linha evolutiva com condições; golpes por jogo e forma de aprendizado. |
| Tipos | Matriz 18×18, análise de um tipo (ataque e defesa), combinação de dois tipos (4×, ¼×) e "usar contra" um Pokémon ou tipo. |
| Comparar | Até 3 Pokémon lado a lado, com status em tabela e radar sobreposto, habilidades e fraquezas. |
| Time | Até 6 Pokémon por time, vários times salvos; cobertura ofensiva, tabela de fraquezas e alertas. |
| Mais | Favoritos, histórico, tema (claro/escuro/sistema) e limpeza do cache. |

## Dados e cache

- **Lista completa:** uma consulta ao GraphQL da PokéAPI traz todos os Pokémon com tipos, status e habilidades. Se falhar, o app usa a API REST em lotes.
- **Tabela de tipos:** calculada a partir de `/type/{nome}`.
- **Detalhe:** `/pokemon`, `/pokemon-species`, `/evolution-chain` e `/ability`, buscados só quando a página é aberta. Golpes via GraphQL, com a API REST como alternativa.
- **Cache:** respostas guardadas no IndexedDB por 30 dias, com uma camada em memória. Sem internet, o app mostra os dados já salvos. As imagens usam o cache do navegador.
- **Preferências:** favoritos, histórico, times, comparador e tema ficam no `localStorage`.

## Tecnologia

HTML, CSS e JavaScript em módulos, sem etapa de build. Usa [Preact](https://preactjs.com) + [htm](https://github.com/developit/htm) (licença MIT), incluídos em `vendor/`.

## Aviso

Pokémon e todos os nomes, personagens e imagens relacionados são marcas registradas de seus respectivos detentores (Nintendo, Game Freak, Creatures). Este é um projeto pessoal, não comercial e sem vínculo oficial. Dados e imagens fornecidos pela PokéAPI.
