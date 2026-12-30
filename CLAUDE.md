# CLAUDE.md

Orientações para o Claude Code (claude.ai/code) neste repositório. Respostas em português (pt-BR).

## Comandos

- `npm run dev`: servidor local (Vite).
- `npm run build`: `tsc --noEmit` e build em `dist/`.
- `npm test`: Vitest (rotina, estoque, divisão de gastos, parto, agenda, formulários e limpeza dos dados).
- `npm run lint`: ESLint com type-check e `@typescript-eslint/no-deprecated: error`. Não use APIs depreciadas.

## Arquitetura

- **React 19 + TypeScript + Vite**, estático, sem backend e sem cadastro. `base: './'`, rotas por hash.
- **Pastas:** `src/app` (store, rotas, layout e peças que usam o store), `src/pages` (uma por tela), `src/features/<funcionalidade>`, `src/shared` (`lib` com as regras, `ui`, `styles`). Alias `@/` aponta para `src/`.
- **Endereços** em `shared/lib/routes.ts`: `/`, `/bichos`, `/bichos/:id/:aba?`, `/bichos/:id/caderneta`, `/bichos/:id/cruzamento`, `/bichos/:id/bem-estar`, `/bichos/:id/doencas`, `/casa`, `/gastos`, `/gastos/precos`, `/gastos/relatorio`, `/historico`, `/relatorio`.
- **Estado** em `app/store.ts`. Toda mudança passa por `change(d => ...)`, que trabalha em uma cópia, congela nomes e divisões (`freeze`), grava e oferece Desfazer. Nunca mude o estado da tela.
- **Regras** em `shared/lib`: `care` (rotina, Hoje, estoque), `money` (gastos e divisão), `breeding`, `history`, `report`, `calendar`. Recebem o estado; as que mudam algo dizem "Changes `s`" e só recebem a cópia. Teste a regra, não a tela.
- **Formulários** em `features/forms` são dados (`FormDef`): campos, dicas, conferência e `save`. `parse.ts` lê o que foi digitado e `features/sheet` desenha. Um botão abre com `<F f="peso" a="id">`.
- **Dados** em IndexedDB (`FucimDB`), com `localStorage` (`fucim:state`) de reserva. O formato é o mesmo do protótipo. `clean` confere cada campo na leitura. Campo novo em `types.ts` entra também em `clean`.
- **Publicação:** `.github/workflows/deploy.yml` publica no GitHub Pages em push para `release/**`, só quando a versão do `package.json` ainda não tem tag; depois cria a tag e o GitHub Release. `sync-develop.yml` leva cada merge da release para a `develop`. Toda versão nova precisa do seu trecho no `CHANGELOG.md` (o app, em Sobre > Novidades, e as notas da release leem dali; um teste confere). Os dois precisam do secret `RELEASE_DEPLOY_KEY` (chave de deploy com escrita), e em Settings > Pages a Source precisa ser GitHub Actions.

## Regras do produto

- **O passado não muda.** Todo registro copia nome e quantidade. Mudança de cadastro só vale dali em diante (`MealPlan.since`). O app nunca altera um registro sozinho; só a pessoa corrige ou apaga.
- **Tudo do bicho fica na ficha dele.**
- **Nunca** sugira vacina, dose, remédio ou diagnóstico. A lista de doenças (`shared/data/diseases.json`) é texto geral por espécie, com fonte em cada item e em linguagem simples (um teste confere); nunca cruze com os sintomas anotados.
- **O que foi cadastrado continua funcionando.** Campo novo é opcional; a dose do remédio continua um texto só (`lib/dose.ts`).
- **Cruzamento é opcional** e só aparece para quem liga no cadastro. A previsão de parto usa a faixa do Manual Merck contada da cruza (cão 58 a 72 dias, gato 64 a 66, coelho cerca de 31); a data do veterinário sempre vale mais.
- Uma pessoa por aparelho: sem compartilhar nem sincronizar.

## Desenho

`docs/prototipo/index.html` foi a referência de todas as telas, textos e comportamentos da 1.0.0; `docs/fluxo.md` explica os fluxos e os critérios de aceite; `docs/telas/app/` tem as imagens do app, usadas no README (refaça quando a tela mudar), e `docs/telas/` as do protótipo. A cor de cada bicho (`--c`) gera os tons da tela dele; o resto é neutro. No escuro, cada uma das seis cores tem o seu tom em `CARD_DARK` (`types.ts`), conferido por teste. Fontes no próprio site, sem Google Fonts.
