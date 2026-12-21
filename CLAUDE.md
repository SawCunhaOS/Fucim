# CLAUDE.md

Orientações para o Claude Code (claude.ai/code) neste repositório. Respostas em português (pt-BR).

## Comandos

- `npm run dev`: servidor local (Vite).
- `npm run build`: `tsc --noEmit` e build em `dist/`.
- `npm test`: Vitest (rotina de comida, estoque, horários, números e limpeza dos dados).
- `npm run lint`: ESLint com type-check e `@typescript-eslint/no-deprecated: error`. Não use APIs depreciadas.

## Arquitetura

- **React 19 + TypeScript + Vite**, estático, sem backend e sem cadastro. `base: './'`, rotas por hash.
- **Pastas:** `src/app` (store, rotas, layout), `src/pages` (uma por rota), `src/features/<funcionalidade>` (componentes próprios), `src/shared` (`lib` com as regras puras, `ui`, `styles`, `messages`). Alias `@/` aponta para `src/`.
- **Rotas:** `/` (Hoje), `/bichos`, `/bichos/novo`, `/bichos/:id`, `/bichos/:id/comida`.
- **Regras** em `shared/lib/care.ts`: funções puras que recebem o estado e devolvem outro. Teste a regra, não a tela.
- **Dados** em IndexedDB (`FucimDB`), com `localStorage` (`fucim:state`) de reserva. `clean` confere cada campo na leitura. Campo novo em `types.ts` entra também em `clean`.
- **Publicação:** `.github/workflows/deploy.yml` publica no GitHub Pages em push para `release/**`, só quando a versão do `package.json` ainda não tem tag; depois cria a tag e o GitHub Release. `sync-develop.yml` leva cada merge da release para a `develop`. Os dois precisam do secret `RELEASE_DEPLOY_KEY` (chave de deploy com escrita), e em Settings > Pages a Source precisa ser GitHub Actions.

## Regras do produto

- **O passado não muda.** Todo registro copia nome e quantidade. Mudança de cadastro só vale dali em diante (`MealPlan.since`). O app nunca altera um registro sozinho; só a pessoa corrige ou apaga.
- **Tudo do bicho fica na ficha dele.**
- **Nunca** sugira vacina, dose, remédio ou diagnóstico.
- **Cruzamento é opcional** e só aparece para quem liga no cadastro. A previsão de parto usa a faixa do Manual Merck contada da cruza (cão 58 a 72 dias, gato 64 a 66, coelho cerca de 31); a data do veterinário sempre vale mais.
- Uma pessoa por aparelho: sem compartilhar nem sincronizar.

## Desenho

`docs/prototipo/index.html` é a referência de todas as telas, textos e comportamentos; `docs/fluxo.md` explica os fluxos e os critérios de aceite; `docs/telas/` tem as imagens. A cor de cada bicho (`--c`) gera os tons da tela dele; o resto é neutro. Fontes no próprio site, sem Google Fonts.
