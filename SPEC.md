# Spec: Evolution (v1)

Nome do app: **Evolution** (antes "Minha Rotina"). Status: rascunho. Pontos em aberto marcados com **[DECIDIR]**. Antes de publicar, conferir se o nome já existe na Play Store.

## 1. Objetivo

App pessoal para organizar a rotina diária em blocos de tempo (estudo, academia, leitura, lazer e outras áreas) e acompanhar o progresso. A ideia central: o personagem evolui de fase conforme você cumpre a rotina. Uso individual, em um único aparelho Android, sem conta.
Paleta: roxo (#5B2BD6) como cor principal, azul (#2F6BFF) para destaques e progresso, lilás (#C9B8FF) para fundos de apoio e tinta escura (#1B1340) para textos.

## 2. Referências pesquisadas

- **Time blocking (TimeBox, Timeblockify, Routine48, TimeTone):** o modelo é dividir o dia em blocos de horário com atividades nomeadas. Os apps mais citados também oferecem modelos de dia reutilizáveis (ex.: "Dia de estudo", "Fim de semana"). Isso fica como possível evolução (seção 9).
- **Loop Habit Tracker (Android, código aberto):** foco em hábitos, sem anúncios, sem conta e funcionando offline. Mostra força do hábito e histórico em gráfico. Serve de referência para a aba Resumo e para a privacidade: dados só no aparelho.
- **Habitica e Tjime:** trazem gamificação e checklist de tarefas. A gamificação entra na v1 em forma enxuta (XP, níveis, missões e conquistas), com inspiração em apps de RPG de treino. Nomes, arte e textos são próprios.
- **Ponto de atenção:** a crítica mais recorrente a apps de time blocking é a falta de confiabilidade, como um app que deixa de funcionar nos primeiros dias. Por isso a v1 precisa funcionar offline e ter backup simples.

## 3. Usuário

Wendel, único usuário. Tela em português (pt-BR), uso no celular, com a rotina típica de dia útil e alguns blocos no fim de semana.

## 4. Escopo da v1

### Dentro

| # | Funcionalidade | Descrição |
|---|---|---|
| F1 | Áreas | Lista editável de áreas (padrão: Estudo, Academia, Leitura, Lazer, Outros). Criar, renomear e excluir. |
| F2 | Blocos de rotina | Criar, editar e excluir um bloco com título, área, horário de início, duração (múltiplos de 5 min) e dias da semana. |
| F3 | Hoje | Lista dos blocos do dia atual em ordem de horário, com status: pendente, feito ou pulado. |
| F4 | Metas semanais | Meta de sessões por semana para cada área, com progresso (sessões feitas / meta). |
| F5 | Resumo semanal | Minutos feitos por área na semana corrente (segunda a domingo) e total geral. |
| F6 | Backup | Copiar todos os dados em JSON e colar um JSON para restaurar. |
| F7 | XP e fases | Cada bloco marcado como "feito" dá XP igual à duração em minutos. O XP acumulado define a fase do personagem (seção 6A). |
| F8 | Personagem | Silhueta humana que muda de postura a cada fase (ver seção 6A). Mostra fase atual, nível, XP e barra de progresso. |
| F9 | Animações | Transições entre abas, XP flutuante ao concluir um bloco, pulso no cartão e tela de "Evoluiu" ao mudar de fase. Respeitam a preferência de movimento reduzido do aparelho. |
| F10 | Dicas | Cartão de dica no topo da aba Hoje e no Resumo, gerado a partir dos seus dados (ex.: blocos pulados repetidamente, horários com mais conclusões). |
| F11 | Sequência | Contador de dias seguidos com pelo menos um bloco feito. Dá bônus de XP a partir de 3 dias. |
| F12 | Níveis | Nível = 1 + XP dividido por 100 (ex.: 420 XP = nível 5). A fase muda em faixas de nível: Rastejante (1 a 5), Ereto (6 a 15), Atleta (16 a 35), Mestre (36 ou mais). Subir de nível mostra a tela "Novo nível". |
| F13 | Missões diárias | Três missões por dia com barra de progresso e recompensa em XP (ex.: concluir 3 blocos, 90 min de estudo, ofensiva de 3 dias). A recompensa só é recebida ao tocar em "Resgatar". |
| F14 | Conquistas | Lista de conquistas bloqueadas ou desbloqueadas (ex.: primeiro bloco, dia completo, nível 10). |
| F15 | Avisos do sistema | Cartões curtos no topo da tela para confirmar ações (bloco concluído, missão concluída). |

Decisão de tom: o app não terá penalidades por falhar, como perder XP ou dia de punição. Em vez disso, uma falha vira "recuperação": a missão do dia seguinte fica mais leve. A ideia é motivar sem gerar culpa.

Nota sobre referências: o app Rise New Hero (referência visual) tem nomes, arte e textos próprios. O Evolution usa só o conceito geral (ranking, missões, conquistas e avisos), com nomes, arte e textos próprios.

### Fora (fica para depois)

- Login, conta ou sincronização entre dispositivos.
- Ranking entre usuários.
- Modelos de dia reutilizáveis.
- Gráficos históricos além da semana corrente.
- Backend, banco de dados ou API.
- Publicação na Play Store.

## 5. Telas

Cabeçalho fixo no topo, com o nome "Evolution" e o selo do nível. Navegação: barra fixa embaixo com 5 abas (**decisão tomada:** Hoje, Rotina, Análise, Conquistas e Resumo; a aba Metas foi incorporada ao Resumo).

1. **Hoje:** painel do personagem (silhueta, fase, nível, XP e barra), com ofensiva em dias. Abaixo, as três missões do dia com barra de progresso e botão "Resgatar" quando prontas. Depois, a lista de blocos do dia em ordem de horário, com "Feito" e "Pulei". Cartão de dica no fim da tela. Estado vazio quando não há blocos no dia.
2. **Rotina:** lista de blocos cadastrados. Um botão circular "+" (rótulo de acessibilidade "Novo bloco") fica no canto superior direito da barra do topo, visível só nesta aba. Abre uma janela inferior com o formulário: título, área, início, duração, dias e botão "Salvar bloco". Fechar com "×" ou tocando fora da janela. Tocar em um bloco abre a edição, usando a mesma janela. Exclusão com dois toques (o botão muda para "Confirmar"). A área de gerenciar áreas (criar, renomear, excluir) fica no fim desta aba.
3. **Conquistas:** grade de cartões de conquistas, desbloqueadas em cor forte e bloqueadas em cor apagada, com a condição escrita em cada um.
4. **Resumo:** total de minutos e XP da semana. Abaixo, uma linha por área com minutos e sessões, e a meta semanal de cada uma com barra de progresso (campo numérico de meta, 0 = sem meta). No fim, a seção de backup.

Layout de uma coluna, largura máxima de 640 px, botões com pelo menos 44 px de altura. Tema escuro, com roxo, azul e lilás (paleta da seção 1).

## 6. Regras de negócio

- **Blocos e dias:** um bloco aparece no "Hoje" apenas nos dias da semana marcados. Ao escolher o dia, o bloco aparece conforme o calendário do aparelho.
- **Status do dia:** o status "feito" ou "pulado" vale só para a data do dia. Tocar no mesmo status de novo limpa o status (volta a pendente).
- **Semana:** começa na segunda-feira. Progresso e resumo contam apenas registros de segunda a domingo da semana atual.
- **Sessão:** cada bloco marcado como "feito" conta como uma sessão da área dele, e a duração do bloco conta como minutos.
- **Meta:** o progresso não passa de 100% na barra, mas o número real continua visível (ex.: "6 de 5").
- **Área excluída:** os blocos dessa área ficam sem área, aparecendo como "Sem área". Os registros passados desses blocos são mantidos.
- **Bloco excluído:** os registros de "feito" e "pulado" desse bloco são removidos.
- **Validações:** título obrigatório (até 60 caracteres). Duração entre 5 e 480 minutos. Pelo menos um dia marcado. Nome de área único, sem diferenciar maiúsculas de minúsculas.
- **Fuso e horário:** usa o fuso do aparelho. Não há horário de verão especial.

## 6A. Fases e XP

| Fase | XP acumulado | Visual do personagem |
|---|---|---|
| Rastejante | 0 a 499 | Silhueta humana rastejando, apoiada nos cotovelos e joelhos |
| Ereto | 500 a 1.499 | Silhueta humana se levantando, de joelhos ou meio curvada |
| Atleta | 1.500 a 3.499 | Silhueta humana de pé, postura firme, braços ao lado do corpo |
| Mestre | 3.500 ou mais | Silhueta humana de pé, braços erguidos, com um anel de luz acima da cabeça |

Regras do desenho: proporções humanas corretas (cabeça com cerca de 1/7 da altura do corpo), traço único, feito em SVG. Os quatro desenhos precisam ser revisados visualmente antes de aprovação, porque o protótipo anterior usou formas abstratas que não lembravam uma pessoa.

- XP por bloco feito = duração em minutos (ex.: 60 min = 60 XP).
- Bônus de sequência: a partir do 3º dia seguido, +10% do XP do dia.
- Desmarcar um bloco feito remove o XP correspondente (sem perder fase já conquistada).
- Subir de fase dispara a tela "Evoluiu" com o novo visual. Pode ser fechada com "Continuar".
- Ao descer de fase por desmarcar um bloco, a fase volta sem animação de evolução.

## 6B. Regras de dicas

- Dicas usam só dados do próprio app: nunca se baseiam em fontes externas.
- Exemplos de gatilhos: um bloco pulado 2 ou mais vezes na semana (sugerir reduzir a duração ou mudar o horário); um horário com muitas conclusões (sugerir mover blocos para lá); sequência prestes a quebrar.
- No máximo uma dica visível por vez. Muda ao concluir um bloco.

## 7. Dados

Armazenamento local (localStorage do WebView). Chave única `evolution-v1`. Estrutura:

```json
{
  "areas": [ { "id": "estudo", "nome": "Estudo", "meta": 5 } ],
  "blocos": [
    { "id": "b1", "titulo": "Estudar Power BI", "areaId": "estudo",
      "inicio": "08:00", "duracao": 60, "dias": [1, 2, 3, 4, 5] }
  ],
  "registros": { "2026-12-28": { "b1": "feito" } }
}
```

- `dias`: 0 = domingo até 6 = sábado.
- `registros`: data no formato ISO (AAAA-MM-DD), status `feito` ou `pulado`.
- Versão do esquema: incluir campo `versao: 1` no backup, para permitir migrações futuras.

## 8. Requisitos não funcionais

- **Offline:** 100% funcional sem internet.
- **Desempenho:** abrir em menos de 1 s em aparelho de linha intermediária; nenhuma ação espera rede.
- **Privacidade:** nenhum dado sai do aparelho. Sem analytics e sem anúncios.
- **Acessibilidade:** contraste mínimo AA, alvos de toque de 44 px, rótulos em todos os campos.
- **Compatibilidade:** Android 8.0 (API 26) ou superior, pela versão do Capacitor.
- **Idioma:** pt-BR, com datas no formato dd/mm/aaaa.

## 9. Evoluções possíveis (v2+)

- Modelos de dia (ex.: "Dia de estudo", "Fim de semana").
- Gráfico de constância dos últimos 30 dias, no estilo de histórico de hábitos.
- Sincronização entre dispositivos, com backend próprio ou serviço de nuvem.
- Arrastar blocos para reorganizar o dia.

## 10. Pontos em aberto

1. **Lembretes:** decidido, entraram na versão 1.6 (ver seção 10A).
2. **[DECIDIR] Dias e áreas padrão** estão bons como estão, ou você quer outras áreas?
3. **[DECIDIR] Gerar o APK:** você prefere gerar no seu computador (Android Studio) ou liberar o acesso ao SDK nas configurações da conta para eu gerar aqui?

## 10A. Decisões tomadas (padrão, ajustáveis)

- Nome do app: Evolution. Conferir disponibilidade na Play Store antes de publicar.
- Navegação: Hoje, Rotina, Análise, Conquistas e Resumo (sem aba Metas separada).
- Gamificação incluída na v1: XP, níveis, fases, missões diárias, conquistas e avisos do sistema.
- Sem penalidades por falha: uma falha vira missão mais leve no dia seguinte.
- **Lembretes** (pedido do Wendel): a tela Configurações, aberta pelo botão do topo, liga e desliga três tipos de aviso, todos desligados no início. Blocos: no horário de início ou em outro escolhido por bloco. Água: do primeiro ao último horário, no intervalo escolhido, até bater a meta. Fim do dia: se houver bloco sem marcar. São notificações locais, agendadas para 7 dias e refeitas a cada mudança e ao abrir o app. Ficam em `lembretes`, incluído no backup.
- Protótipo de referência: o layout das telas está descrito na seção 5. Os protótipos interativos estão no histórico desta conversa e não são arquivos do projeto.

Decisões registradas durante a implementação (28/12/2026):

- **Fase sempre derivada do XP.** A seção 6A diz "sem perder fase já conquistada" e também "ao descer de fase por desmarcar, a fase volta sem animação". Prevalece a regra mais específica: desmarcar pode descer de nível e de fase, sem animação. Só subir anima.
- **Missões do dia** (só em dias com blocos): 1) concluir até 3 blocos (limitado aos blocos do dia), +30 XP; 2) minutos na área com mais tempo agendado no dia, até 90 min, +40 XP; 3) ofensiva de N dias (mínimo 3), +30 XP.
- **Recuperação:** se ontem havia blocos e nenhum foi feito, a missão 1 pede um bloco a menos, a 2 pede metade dos minutos e a 3 vira "Começar uma nova ofensiva". Nenhum XP é removido.
- **Resgates** ficam no campo `resgates` (`{ "AAAA-MM-DD": { "idDaMissao": xp } }`), incluído no backup. XP resgatado não é removido se um bloco for desmarcado depois.
- **Ofensiva** conta dias de calendário seguidos com pelo menos um bloco feito. Se hoje ainda não tem bloco feito, a ofensiva conta até ontem. O bônus de 10% é arredondado para o inteiro mais próximo.
- **Áreas padrão** mantidas, com metas iniciais: Estudo 5, Academia 3, Leitura 4, Lazer 0, Outros 0.
- **Conquistas da v1 (12):** primeiro bloco, dia completo, ofensiva de 3 e de 7 dias, meta semanal batida, 600 minutos, 10 missões resgatadas, níveis 5 e 10, e as fases Ereto, Atleta e Mestre.
- **Personagem ilustrado** (substitui a "silhueta em SVG" da seção 6A): quatro ilustrações em estilo anime de fantasia criadas pelo Wendel com um gerador de imagens, em `www/personagem/`. No painel, a figura tem uma animação leve em CSS. Ao chegar às fases Ereto, Atleta e Mestre, a tela "Evoluiu" toca uma vez a cena feita a partir do GIF da fase. Com movimento reduzido, aparece só a ilustração parada.
- **Bloco de um dia só** (pedido do Wendel, complementa F2): no formulário, "Quando" oferece "Toda semana" ou "Só um dia". O bloco único guarda `data` (AAAA-MM-DD) e `dias` vazio, aparece só naquela data e vale XP, missões, ofensiva e meta como os outros. Depois da data ele sai da lista da Rotina, mas continua salvo com o histórico e o XP.
- **Mapa de níveis** (pedido do Wendel): o painel mostra 7 níveis seguidos (até dois concluídos, o atual e os próximos), e o trecho até o próximo nível enche com o XP. O nível que abre uma fase fica dourado, e uma linha abaixo diz quantos níveis faltam para ela.
- **Fonte:** Chakra Petch (escolha do Wendel), licença OFL, com os arquivos em `www/fontes/` para funcionar sem internet. Pesos 500, 600 e 700.
- **Botão voltar do Android:** fecha a janela aberta; sem janela, volta à aba anterior; na aba Hoje, minimiza o app. O "Salvar bloco" fica sempre visível no rodapé do formulário, inclusive com o teclado aberto.
- **Editar e excluir:** cada bloco em Hoje tem um lápis que abre o mesmo formulário da Rotina. "Excluir bloco" fica no fim do formulário, separado de "Salvar bloco". Excluir bloco, excluir área e importar backup abrem uma caixa de confirmação (pedido do Wendel, substitui a exclusão com dois toques), com "Cancelar" selecionado e o aviso de quanto XP será perdido.
- **Concluído e Perdido** (pedido do Wendel, substitui "tocar no mesmo status limpa"): depois de tocar em "Feito", os dois botões dão lugar a uma caixa verde "Concluído"; depois de "Pulei", a uma caixa vermelha "Perdido". No mesmo dia, tocar na caixa pergunta se quer desfazer. À meia-noite, o que não foi marcado também fica "Perdido" e aparece no calendário, sem poder mudar. Perder não tira XP. Cada bloco guarda `desde` (AAAA-MM-DD), para não contar como perdido um dia anterior à criação ou à troca dos dias.
- **Calendário** (pedido do Wendel): tocar na data do topo abre o mês. Cada dia tem um ponto verde (tudo feito), amarelo (parte) ou vermelho (perdido), e tocar em um dia lista os blocos e a água daquela data. Dias futuros mostram o que está agendado. Os pontos consideram só os blocos.
- **Água** (pedido do Wendel): cartão "Beber água" na seção Saúde da aba Hoje, com botões de 200, 300 e 500 ml, "Desfazer último" e meta própria (começa em 2 L; de 500 a 6000 ml). Zera a cada dia. Bater a meta dá 20 XP uma vez por dia. Fica em `agua` (`{ meta, dias: { "AAAA-MM-DD": { meta, goles } } }`), incluído no backup; backups antigos sem esse campo continuam válidos.
- **Análise** (pedido do Wendel): aba com o tempo gasto por semana ou mês, somando a duração dos blocos feitos. Mostra o total por tipo (desenvolvimento pessoal, lazer e diversão, saúde, outros) e por área. Cada área guarda `grupo`; em dados antigos ele é sugerido pelo nome, e dá para trocar em Rotina. Bloco sem área conta como outros.
- **Tema claro** (pedido do Wendel): em Configurações dá para escolher Escuro (padrão) ou Claro. A escolha fica em `tema`, incluída no backup. A tela de evolução continua escura nos dois.
- **Primeiro dia:** sem registros anteriores, as missões não entram em modo de recuperação.
- **Um só botão de criar** (pedido do Wendel, substitui a seção 5): o "+" do topo aparece em Hoje e em Rotina, sem outros botões de criar nas telas. O formulário começa com "O que você quer criar?": "Bloco" ou "Área". A área pede só o nome, sem horário nem dias. Também dá para criar uma área junto com o bloco, na opção "Criar nova área".
- **UX:** painel com o personagem em destaque e o mapa de níveis; missões em um único cartão; bloco "Agora" ou "Próximo" destacado; contagem de blocos feitos no dia; atalhos de duração; início sugerido na próxima meia hora; meta com botões de menos e mais; vibração curta ao concluir. Os avisos (F15) aparecem embaixo, acima da navegação, e não no topo, para não cobrir o cabeçalho.
- **APK:** versão de teste gerada no computador do Wendel. O backup automático do Android fica desligado, para os dados não saírem do aparelho; a cópia é feita pelo backup do próprio app. A permissão de vibração serve à vibração curta ao concluir.

## 11. Critérios de aceite (v1)

- [ ] Criar, editar e excluir área, com validação de nome único.
- [ ] Criar bloco com todos os campos e validações; ele aparece no "Hoje" apenas nos dias marcados.
- [ ] Marcar "feito" e "pulado", e desfazer tocando na caixa "Concluído" ou "Perdido".
- [ ] Meta semanal salva e progresso correto na semana corrente (segunda a domingo).
- [ ] Resumo mostra minutos e sessões por área e o total.
- [ ] Excluir área deixa blocos como "Sem área"; excluir bloco remove seus registros.
- [ ] Dados persistem após fechar e reabrir o app.
- [ ] Backup copia JSON válido com `versao: 1`; restaurar a partir dele reproduz o estado.
- [ ] Funciona sem internet, em modo avião.
- [ ] Layout legível em tela de 360 px de largura.
- [ ] Concluir bloco soma XP igual à duração; desmarcar remove esse XP.
- [ ] Nível e fase calculados pelas faixas da seção 6A; subir de fase mostra a tela "Evoluiu".
- [ ] Três missões do dia com progresso correto; recompensa só é recebida ao tocar em "Resgatar", uma única vez.
- [ ] Conquistas desbloqueiam conforme a condição escrita no cartão.
- [ ] Dica muda ao concluir um bloco e usa só dados do próprio app.
- [ ] Com movimento reduzido ativado no aparelho, as animações não rodam.
- [ ] Os quatro desenhos do personagem são silhuetas humanas reconhecíveis.

## 12. Plano de entrega

Detalhado no arquivo `PLAN.md`. Resumo das fases: modelo de dados e regras, telas, gamificação, backup e ajustes visuais, empacotamento com Capacitor e teste em aparelho real.
