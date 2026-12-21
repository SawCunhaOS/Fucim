<img src="docs/brand/icon.svg" alt="Fucim" height="64">

# Fucim

*O diário dos seus bichos.* Comida, vacinas, veterinário, areia e gastos de cada bicho da casa. O nome é "focinho" no jeito mineiro de falar.

Gratuito, sem anúncios, sem cadastro e sem servidor: os dados ficam só no navegador da pessoa. Funciona no celular e no computador, e pode ser instalado como aplicativo.

> Registro pessoal. Não substitui o veterinário, não faz diagnóstico e não sugere vacina, remédio ou dose.

![Todas as telas do protótipo](docs/telas/todas-as-telas.png)

## Situação

O desenho está completo no protótipo (`docs/prototipo/index.html`, abra no navegador). O app em React está sendo construído a partir dele.

| Parte | Protótipo | App |
|---|---|---|
| Cadastro do bicho, com retrato | Sim | **Sim** |
| Rotina de comida e estoque de ração | Sim | **Sim** |
| Hoje: marcar e desmarcar refeições | Sim | **Sim** |
| Areia, remédios, passeio e banho | Sim | Não |
| Jeito de cada bicho e como fazer cada cuidado | Sim | Não |
| Cruzamento: cio, cruza, gestação e filhotes | Sim | Não |
| Vacinas e caderneta | Sim | Não |
| Veterinário, sintomas e clínicas com "Ligar" | Sim | Não |
| Gastos, preços e relatório por bicho | Sim | Não |
| Histórico, com corrigir e apagar | Sim | Não |
| Relatório para o veterinário | Sim | Não |
| Backup, fotos e lembretes | Sim (avisos não tocam) | Não |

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
