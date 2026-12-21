# Fluxo: Fucim
Medido em 390x844 com Playwright em 21/12/2026 (relógio fixo). **Toque** = clique, chip ou caixa de marcar. **Campo** = texto, data ou lista preenchida. Os números "proposto" são contas sobre o desenho, não testes. "Travar" indica risco visto na tela: não houve teste com pessoas. **[suposição]** = não veio do briefing, dos dados nem do produto.
## 1. Quem usa, o que dispara, o que é concluído
- **Quem:** uma pessoa só, com um ou vários bichos, no próprio aparelho, sem cadastro nem servidor.
- **Contexto:** muitas vezes com uma mão ocupada, perto do pote ou da caixa. [suposição]

| Disparo | Concluído quando |
|---|---|
| Instalou agora | Um bicho com horário salvo aparece em Hoje com o próximo cuidado e a hora |
| Hora da refeição, remédio, areia ou passeio | O item está marcado, e o que falta diminuiu |
| Uma data venceu ou está perto | Dose registrada **e** próxima data anotada, ou "sem próxima" dito por escolha |
| Voltou do veterinário | Ida, remédio, gasto e retorno guardados de uma vez |
| Ração ou areia no fim | Compra salva e estoque somado |
| Quer saber quanto gastou | Viu total, bicho e período |
| Notou algo estranho | Sintoma anotado, consulta marcada e relatório em mãos no dia |
| Trocou de aparelho | Os mesmos bichos e registros aparecem no novo |
## 2. Fluxos propostos
**Primeiro uso**
```mermaid
flowchart TD
A["Quem mora com você?"] -->|Já uso em outro aparelho| R["Restaurar backup"] --> H
A -->|Cadastrar bicho| B["Nome e espécie"] --> C{"Nome preenchido?"}; C -->|não| B
C -->|sim| D["Comida: ração, gramas e horários na mesma folha"]
D -->|Agora não| H["Hoje, com a lista Para completar"]; D -->|Horário inválido| D; D -->|Salvar| H
H --> E["Caixa de areia, só se há gato"] & F["Vacinas da carteirinha"] & G["Avisos: pede permissão"] --> H
```
**Rotina do dia**
```mermaid
flowchart TD
A["Abre Hoje"] --> Y{"Ontem ficou algo sem marcar?"}
Y -->|sim| Z["Uma linha: marcar como feito ou dispensar"] --> P; Y -->|não| P{"Falta algo agora?"}
P -->|não| T["Tudo feito, com o próximo horário"]; P -->|sim| M["Toca no item: feito"] --> L{"Turno já passou?"}
L -->|sim| K["Aviso oferece: foi às 07:30"] --> P; L -->|não| P; M -->|Engano| U["Desfazer"] --> P
M -->|Falha ao guardar| E["Faixa fixa: tentar de novo ou copiar backup"]
```
**Dose vencida e caderneta**
```mermaid
flowchart TD
A["Hoje: Antirrábica venceu"] --> B["Resolver"] --> C{"O que aconteceu?"}
C -->|Tomou| D["Data, próxima dose, valor"] --> E{"Próxima preenchida?"}
E -->|sim| F["Salvo. O alerta sai de Hoje"] --> G["Caderneta, na página Vacinas"]
E -->|não| H["Pergunta na folha: anotar data ou não tem próxima"] --> F; D -->|Data futura ou próxima anterior| D
C -->|Vai tomar| I["Marcar consulta, com motivo preenchido"] --> J["Hoje mostra a consulta e a dose vencida"]
C -->|Data errada| K["Corrigir a data"] --> F
```
**Ida ao veterinário**
```mermaid
flowchart TD
A["Registrar, ou Resolver na consulta marcada"] --> B{"Já foi?"}
B -->|Vou marcar| C["Data e hora"] --> D["Hoje e Agenda"]
B -->|Já foi| E["Motivo, valores, o que o veterinário disse, retorno"]; E -->|Erro no campo| E
E -->|Salvar| F["O que mais saiu da consulta?"]
F --> G["Remédio receitado, com valor pago"] & V["Dose aplicada"] & P["Foto da receita"] --> F
F -->|Concluir ou fechar| D
```
**Ração ou areia acabando**
```mermaid
flowchart TD
A["Hoje: acaba em 5 dias"] --> C["Comprei, com o item já escolhido"]; B["Casa: O que tem em casa"] --> C
R["Registrar, Compra"] --> I["Escolhe o item"] --> C
C --> V["Valor. A quantidade vem do pacote"] -->|Valor inválido| V
V -->|Salvar| S["Estoque somado, gasto dividido, alerta sai"] -->|Engano| U["Desfazer"]
```
**Quanto gastou**
```mermaid
flowchart TD
A["Gastos: total de 12 meses e valor por bicho"] --> B{"Quer outro recorte?"}
B -->|Bicho| C["Toca no retrato"] --> A; B -->|Período| D["Troca o período"] --> A
B -->|Item por item| E["Relatório: tabela e lançamentos"] --> F["Corrigir, ou copiar texto ou planilha"]
B -->|Pagou caro?| G["Preços: último, menor e variação"]; A -->|Nada no período| H["Registrar compra"]
```
**Algo estranho até a consulta**
```mermaid
flowchart TD
A["Registrar, Sintoma"] --> B["Bicho e o que notou"] -->|Nada marcado| B; B -->|Salvar| C["Anotado. E agora?"]
C -->|Só anotar| H["Hoje"]; C -->|Marcar consulta| D["Bicho e motivo preenchidos; falta data e hora"] --> H
C -->|Já vou agora| R["Relatório para o veterinário"]; H -->|No dia| E["Consulta hoje às 10:00"] --> R
R -->|Não copiou| T["Mostra o texto selecionado"]; E -->|Depois| V["Resolver: já foi"]
```
**Trocar de aparelho**
```mermaid
flowchart TD
A["Ajustes, Seus dados"] --> B["Copiar backup"] --> C{"Copiou?"}
C -->|não| T["Mostra o texto selecionado"] --> D["Guarda em outro lugar"]; C -->|sim| D
D --> E["Aparelho novo: Já uso em outro aparelho"] --> F["Cola ou escolhe arquivo"] --> G{"É um backup?"}
G -->|não| X["Diz o motivo e não muda nada"] --> F
G -->|sim| S["Resumo do que entra e do que sai"] --> R["Restaurar"] --> H["Hoje"] -->|Engano| U["Desfazer"]
```
## 3. Hoje x proposto
| Tarefa, partindo de Hoje | Agora | Onde trava ou se perde | Proposto |
|---|---|---|---|
| Primeiro uso: bicho, comida, 1 caixa, 1 vacina | **13 toques, 10 campos** (pelo caminho mais curto; 17 e 10 indo pela ficha). Antes, 3 toques para esvaziar | "Criar rotina" abre "Nova ração" antes. Depois da rotina, nada chama para caixa, vacina ou avisos. Às 20:00, rotina salva e Hoje ainda diz "Sem horários" | **7 e 7** |
| Só até a rotina valer | 5 e 6 | Igual | 3 e 4 |
| Rotina, dia inteiro do exemplo | 14 cuidados = **14 toques**, 0 campos | Duas caixas no mesmo horário pedem dois toques, com rolagem (y=887). Às 20:30, marcar a ração das 07:30 grava "Comeu às 20:30" | **12 e 0** |
| Dose vencida, com próxima e valor | **3 e 2** | Salvar sem a próxima (3 e 0) apaga o alerta e a data some da agenda, sem aviso | 3 e 2; sem próxima, 4 e 0 |
| Ver essa dose na caderneta | mais 4 toques | Abre na capa; falta passar a página | mais 3 |
| Ida + retorno + remédio + gasto do remédio | **13 e 11** | Três viagens por Registrar; o bicho é escolhido 3 vezes e o nome do remédio digitado 2 | **7 e 10** |
| Foto da receita | mais 3 toques até a imagem | Outra viagem por Registrar | mais 1 |
| Ração, pelo alerta | **2 e 1** | Nada. É o melhor fluxo do app | 2 e 1 |
| Areia sem alerta, por Casa | 3 e 1 | O botão está em y=1670 | 3 e 1, sem rolar |
| Areia, por Registrar | 3 e 2 | Já vem "Ração de gato adulto": risco de somar no item errado | 4 e 1 |
| Gasto total e por bicho, 12 meses | **1 e 0** | Nada | 1 e 0 |
| Gasto de um bicho neste mês | 2 e 1 | O retrato fica abaixo do total (y=620) | 2 e 1 |
| Sintoma, consulta marcada e relatório copiado | **13 e 3** (5 + 5 + 3) | Salvar fecha e não oferece nada. O relatório está em y=1818 da ficha | **9 e 2** |
| Backup e restauração | 2 toques + 3 toques e 1 campo | O aparelho novo abre com o exemplo; restaurar fica dentro de Ajustes. Cópia negada só diz "Não foi possível copiar" | 2 + 2 e 1 |

Contas: primeiro uso = Cadastrar, Salvar, Salvar comida, Caixa, Salvar, Vacina, Salvar; campos = nome, ração, pacote, gramas, vacina, data, próxima (o estoque começa igual ao pacote; horários já sugeridos e editáveis). Ida = Registrar, Ida, bicho, Salvar, Remédio, Salvar, Concluir.
## 4. Telas
Os quatro destinos e o botão central ficam. Nenhuma tela nova: entram duas continuações, na folha que já existe. Endereços atuais seguem valendo.

| Tela | Para que existe e o que leva adiante | O que muda e por quê |
|---|---|---|
| **Hoje** `#hoje` | Ver o que falta e marcar. Nome do bicho leva à ficha; alerta leva a Resolver | **Entra:** toda data vencida ou de hoje, uma linha cada; "Próximas datas" também no celular (hoje só no computador), com 3 itens e "Ver agenda"; "Para completar", só nos primeiros dias; "Ontem", só quando faltou algo. **Funde:** caixas do mesmo horário em "Limpar as 2 caixas", com opção de abrir |
| **Bichos** `#bichos` | Achar um bicho e ver o que vence. Leva à ficha | "Agenda de todos" vira **Agenda**, com "Este mês" e "Depois". O lugar para "o que vence neste mês" já existe, mas começa em y=645 |
| **Ficha, Resumo** | Como o bicho está. Os blocos levam às abas | Peso, última ida, sintoma e data abrem **na seção certa** (hoje tudo cai no topo de Saúde). "Relatório para o veterinário" sobe para logo abaixo de Hoje |
| **Ficha, Saúde** | Tudo de saúde de um bicho. Leva a formulários e à caderneta | Ordem: em andamento (consultas marcadas e remédios em uso), vacinas, idas, sintomas, peso. Remédio encerrado fica recolhido |
| **Ficha: Rotina, Gastos, Histórico** | Mudar horários; custo do bicho; o que aconteceu | Rotina ganha os remédios em uso, que também têm horário. As outras ficam iguais |
| **Caderneta** `#caderneta-ID` | Mostrar doses no balcão. Leva a Dose e ao relatório | Vindo de Saúde, abre em "Vacinas"; a capa continua a um toque |
| **Casa** `#casa` | Estoque e caixas. Leva a Comprei e Limpei | Dois blocos: **O que tem em casa** (cada ração e a areia, com dias e "Comprei") e **Caixas**. Sem caixa cadastrada, a areia não aparece como problema |
| **Gastos** e **Preços** | Quanto custou; quanto está cada item | "Preços de exemplo" só quando há exemplo (hoje aparece com R$ 0,00 no app vazio) |
| **Relatório de gastos** | Tabela, lançamentos, copiar e corrigir | **Sai** o bloco "Quanto custou cada bicho": repete Gastos e a linha final da tabela. Os lançamentos sobem |
| **Histórico** `#historico` | Procurar o passado | Igual. O dia sem nenhuma marcação aparece como "Nada marcado", em vez de sumir |
| **Relatório do veterinário** | Levar ou mandar. Leva a copiar | Começa por consulta marcada e sintomas recentes; o resto fica como está |
| **Registrar** (folha) | O que não está em Hoje | **Sai** a fileira de retratos: todo formulário já pergunta o bicho. 9 acontecimentos em cima; "Novo remédio", "Novo cuidado" e "Foto ou documento" numa lista menor. Sem bicho, só "Cadastrar bicho" |
| **Resolver** (folha) | Escolher o que fazer com a data | Fica para vacina. Consulta de hoje ou passada também oferece "Relatório" |
| **Continuações** (folha) | "O que mais saiu da consulta?" e "Anotado. E agora?" | **Entram.** Fechar é sempre válido: o que foi salvo está salvo |
| **Ajustes** (folha) | Avisos, dados, sobre | Dois blocos separados. Os botões de aviso valem ao tocar e "Salvar" sai (hoje fica no meio da folha). Entra "Último backup em..." |

**Nomes:** usar "Comprei" para item com estoque e "Compra" no menu. Hoje a mesma ação tem cinco nomes: Comprei, Comprei mais, Compra, Gasto e Registrar gasto.
## 5. Estados
Regras para todas: dados locais, então sem tela de carregamento. **Sem internet:** nada muda, e nenhuma mensagem aparece; o app instalado precisa abrir sem rede (o protótipo ainda não tem essa parte). **Erro ao guardar:** a faixa fixa atual já resolve; manter. **Campo errado:** texto junto do campo e valores preservados; manter.

| Tela | Primeira vez | Vazio | Erro | Sem permissão | Sucesso |
|---|---|---|---|---|---|
| Hoje | "Quem mora com você?", com Cadastrar e "Já uso em outro aparelho" | Bicho sem rotina: "Criar rotina". Rotina criada com os horários de hoje já passados: "Começa amanhã às 07:30" | Dados ilegíveis: faixa atual, com o original guardado | Uma linha em Ajustes; Hoje não cobra | Item marcado, com Desfazer |
| Bichos e Agenda | Só "Novo bicho" | "Nenhuma data marcada", com Dose e Consulta | Regra geral | Não se aplica | "Bidu entrou na casa" |
| Ficha e Caderneta | Blocos com um convite cada | "Copie da carteirinha, uma dose por vez" (texto atual) | Próxima anterior à dose: manter o aviso atual | Câmera negada: escolher imagem da galeria | Dose salva, dizendo a próxima data |
| Casa | "Nova ração". "Caixa de areia" só se há gato | Ração sem uso: "Ninguém come esta" (atual) | Quantidade inválida no campo | Não se aplica | "Estoque: dá para 58 dias" |
| Gastos, Preços, Relatório | "Registrar compra" | Filtro sem nada: "Ver todos" (atual) | Valor: "89,90" (atual) | Copiar negado: texto selecionado na tela | "Copiado" |
| Histórico | "Os registros aparecem aqui" | "Nada encontrado", com "Ver tudo" (atual) | Regra geral | Não se aplica | Apagado, com Desfazer |
| Backup | "Nunca copiado" | Sem bicho, só Restaurar | "Este texto não é um backup" (atual); nada muda | Igual a copiar | "3 bichos, N registros" |
## 6. Parar no meio, voltar e lembretes
**Parar e voltar**
- **Formulário aberto, página recarregada:** hoje tudo se perde (testado com Novo remédio). Guardar o rascunho; na volta: "Continuar: Novo remédio da Frida" ou "Descartar". Vale para um rascunho só e some ao salvar.
- **Fechar com algo digitado:** a pergunta "Descartar?" atual fica.
- **Parou no primeiro uso:** o bicho já está salvo; "Para completar" guarda o resto. Cada linha pode ser dispensada, e a lista some quando acaba.
- **Parou depois da ida:** a ida está salva. Remédio, dose e foto continuam em Registrar e na ficha.
- **Voltou dias depois:** só ontem é oferecido. Dias mais antigos ficam como "Nada marcado", sem cobrança. A previsão de ração só desconta o que foi marcado; avisar "Confira o que tem agora" depois de 3 dias sem marcar. [suposição: 3 dias]

**Lembretes no app final** (no protótipo não tocam)

| Situação | O que acontece |
|---|---|
| Quando pedir permissão | Ao tocar em "Avisos" em "Para completar" ou em Ajustes. Nunca ao abrir o app |
| Permissão negada | Ajustes mostra "Avisos bloqueados neste aparelho", como liberar e a opção da agenda do celular. Os botões não ficam ligados como se funcionassem |
| Vários cuidados na mesma hora | Um aviso só: "07:30: ração de Mingau e Frida" |
| Aviso perdido | Não repete em série. O item continua em Hoje com "era às 07:30" e, no dia seguinte, na linha "Ontem" |
| Clique com o app fechado | Abre Hoje com o item em destaque; vacina ou consulta abre Resolver. O clique nunca marca sozinho |
| Aviso de algo já feito | Marcar cancela o aviso. Se ele ainda for tocado: "Já feito às 07:36" |
| Item apagado, horário trocado ou bicho arquivado | O aviso antigo é cancelado; se for tocado, abre Hoje e nada muda |
## 7. Melhorias, por impacto
| # | Problema observado | Evidência | Mudança | Telas |
|---|---|---|---|---|
| 1 | **Hoje esconde a consulta do dia** quando há outra data vencida | Consulta da Frida para 22/12 às 10:00; em 22/12 às 08:00 Hoje só mostra "Antirrábica venceu há 7 dias". Em 04/01, "e mais 2", e Resolver só abre a primeira | Uma linha por data, com ação própria. Consulta de hoje primeiro, depois vencidas; até 3 por bicho e "Ver agenda" | Hoje, Resumo |
| 2 | Primeiro uso não conduz e pede cadastros fora de ordem | 13 toques e 10 campos; Refeição no app vazio abre 3 formulários; Casa avisa que falta areia (0 kg) sem ninguém ter informado | Comida e ração na mesma folha; "Para completar"; areia só com estoque informado | Hoje, Casa, Registrar |
| 3 | Hoje nega a rotina recém-criada | Às 20:00, com "Rotina salva" na tela, o cartão diz "Sem horários" e "Criar rotina" | "Começa amanhã às 07:30" | Hoje, Resumo |
| 4 | Dose sem próxima data some em silêncio | Salvar com 0 campos: o alerta sai, e a Antirrábica deixa a Agenda | Perguntar uma vez: anotar a data ou "Não tem próxima" | Dose, Agenda, Caderneta |
| 5 | A ida ao veterinário vira três tarefas | 13 toques e 11 campos; bicho 3 vezes, remédio digitado 2 | Continuação depois de salvar; "Valor pago" opcional em Novo remédio | Ida, Remédio |
| 6 | O sintoma não leva à consulta | Salvar fecha a folha; 8 toques a mais até copiar o relatório, em y=1818 | Continuação com bicho e motivo preenchidos; relatório na linha da consulta | Sintoma, Hoje, Relatório |
| 7 | O que não foi marcado desaparece | Dias 22 e 23 sem marcas não existem no Histórico; 7 dias depois, a ração da Paçoca segue em "5 dias"; ração das 07:30 vira "às 20:30" | Linha "Ontem"; "Foi às 07:30" no aviso; "Confira o que tem agora" | Hoje, Histórico, Casa |
| 8 | Backup frágil: é a única proteção dos dados | Sem data do último; cópia negada não dá saída; restaurar não mostra o que entra; não existe na tela vazia | Data, texto selecionado como saída, resumo antes de trocar, atalho na tela vazia | Ajustes, Hoje vazio |
| 9 | Formulário recusa hora comum e perde o que foi digitado | "8h e 20h", "8:00 e 20:00" e "0800" recusados; recarregar apaga tudo | Aceitar essas formas e mostrar o que entendeu; guardar rascunho | Todos os formulários |
| 10 | Registrar pesa igual para tudo | 12 opções iguais, e o bicho é perguntado no menu e de novo no formulário | 9 acontecimentos + 3 cadastros; o bicho só no formulário | Registrar |
| 11 | Ficha longa, com atalhos que erram o alvo | Saúde tem 2.096 px; tocar no bloco Peso abre o alto da aba, e Peso está em y=1628 | Abrir na seção; em andamento primeiro; relatório no alto | Ficha, Caderneta |
| 12 | Casa separa estoques iguais e repete toques | Casa tem 1.899 px; "Comprei mais" da areia em y=1670; 2 caixas = 2 toques | "O que tem em casa" no topo; "Limpar as 2 caixas"; compra pergunta o item | Casa, Hoje, Compra |
## 8. Critérios de aceite
**Caminho principal**
1. Dado o app vazio, quando cadastro Bidu e a comida, então chego a Hoje com o próximo horário em até 3 toques e 4 campos, sem outro formulário no meio.
2. Dado 20:00 e uma rotina de 07:30 e 19:00 recém-criada, quando volto a Hoje, então leio "Começa amanhã às 07:30" e não vejo "Criar rotina".
3. Dado um item pendente, quando toco nele, então fica feito em 1 toque, com Desfazer; o estoque muda uma única vez.
4. Dadas uma vacina vencida e uma consulta hoje da mesma gata, quando abro Hoje, então vejo as duas, a consulta primeiro, cada uma com sua ação.
5. Dada uma ida "Já foi" salva, quando toco em "Remédio receitado", então o bicho já está escolhido; se informo o valor, ele entra em Gastos uma única vez.
6. Dado um sintoma salvo, quando toco em "Marcar consulta", então bicho e motivo vêm preenchidos; no dia, Hoje mostra a consulta e o relatório.
7. Dado o alerta de ração, quando toco em "Comprei", informo o valor e salvo, então em 2 toques e 1 campo o estoque sobe e o alerta sai.
8. Dado um aparelho novo e vazio, quando colo o backup, então vejo quantos bichos e registros entram antes de confirmar, e posso desfazer.

**Falhas**
9. Dada uma dose sem próxima data, quando salvo, então o app pergunta uma vez; "Não tem próxima" salva e aparece assim na Caderneta.
10. Dado um formulário começado, quando a página recarrega, então encontro "Continuar" com o que digitei.
11. Dado "8h e 20h" em Horários, quando salvo, então o app grava 08:00 e 20:00; com "25h", mostra o erro no campo e mantém o texto.
12. Dado que copiar foi negado, quando toco em "Copiar backup", então o texto aparece selecionado, e "Último backup" não muda.
13. Dado que não marquei nada ontem, quando abro hoje, então vejo uma linha "Ontem"; marcar grava com a data de ontem, e dispensar não cria registro.
14. Dado um item já feito, quando toco no aviso antigo, então leio a hora em que foi feito e nada é marcado de novo.
15. Dados salvos na versão atual, quando a nova abre, então totais, nomes e divisões do passado são idênticos.
16. Dado o app sem internet, quando marco, registro ou consulto, então tudo funciona sem mensagem de rede.
## 9. Decisões pendentes
1. **Como o app abre na primeira vez?** Recomendo o app final vazio, com "Ver um exemplo"; o protótipo segue no exemplo, com "Começar do zero" à vista (hoje são 3 toques por Ajustes).
2. **Como avisar com o app fechado, sem servidor?** Depende de confirmação técnica. [suposição: um app web não garante esse aviso sozinho] Recomendo a agenda do celular como caminho garantido. Se só ela for viável, permissão, cancelamento e "já feito" da seção 6 mudam.
3. **A linha "Ontem" entra?** Recomendo que sim, só para ontem. Ela completa registro que faltou e não altera nenhum existente, mas toca na regra "o passado nunca muda".
4. **Guardar o telefone da clínica?** Ajudaria no dia do sintoma, com um botão "Ligar". É função nova e ficou fora dos fluxos e das contas.
