<img src="docs/brand/icon.svg" alt="Fucim" height="64">

# Fucim

*O diário dos seus bichos.* Comida, vacinas, veterinário, areia e gastos de cada bicho da casa. O nome é "focinho" no jeito mineiro de falar.

Gratuito, sem anúncios, sem cadastro e sem servidor: os dados ficam só no navegador da pessoa. Funciona no celular e no computador, e pode ser instalado como aplicativo.

> Registro pessoal. Não substitui o veterinário, não faz diagnóstico e não sugere vacina, remédio ou dose.

![Todas as telas](docs/telas/todas-as-telas.png)

## O que tem

- **Boas-vindas:** na primeira abertura, o que é, como usar e o cadastro do primeiro bicho.
- **Hoje:** o que falta em cada turno, com um toque para marcar e outro para desfazer. O que ficou de ontem pode ser marcado depois.
- **Bichos:** ficha com retrato, saúde, rotina, gastos e histórico; o jeito de cada um; fotos e documentos; arquivo para quem já não está em casa.
- **Saúde:** caderneta de vacinação com selos, remédios, idas ao veterinário, sintomas, peso e clínicas com "Ligar".
- **Casa:** ração e caixas de areia, com quantos dias ainda duram.
- **Gastos:** por bicho, por tipo e por mês; preços pagos; previsão de 30 dias; planilha.
- **Cruzamento (opcional):** cio, cruza, previsão de parto, filhotes e família.
- **Relatório para o veterinário**, para mostrar, copiar, imprimir ou salvar em PDF.
- **Lembretes pela agenda do celular:** o app gera um arquivo `.ics`. Sem servidor, um site não consegue avisar com o app fechado.
- **Backup** em arquivo, para guardar ou levar a outro aparelho.

Ainda não testado em Safari, Firefox e leitores de tela.

## Regras do produto

- **O passado não muda.** O registro guarda o nome da ração e a quantidade do dia. Trocar rotina, ração ou horário só vale dali em diante.
- **Só a pessoa corrige.** O app nunca altera um registro sozinho. Desmarcar devolve ao estoque exatamente o que saiu.
- **Um aparelho, uma pessoa.** Sem conta e sem sincronização.

## Dados

- **Onde ficam:** IndexedDB do navegador (banco `FucimDB`). Se o IndexedDB não estiver disponível, o app usa o `localStorage` (chave `fucim:state`). Nada é enviado a servidor.
- **Dado guardado é entrada não confiável:** cada campo é conferido em `clean` antes de chegar à tela. O que não der para ler é guardado à parte, com aviso.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local
npm test        # testes
npm run lint    # ESLint com checagem de tipos
npm run build   # tsc e build em dist/
```

React 19, TypeScript e Vite; site estático com rotas por hash.

**Publicação:** GitHub Pages pelo GitHub Actions, a cada versão nova numa branch `release/X.Y.Z`. Detalhes no `CLAUDE.md`.

## Licença

[Apache 2.0](LICENSE). As fontes Gabarito e Figtree usam a SIL Open Font License (textos em `src/shared/styles/fonts`).
