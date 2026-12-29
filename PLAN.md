# Plano de execução: Evolution v1

Referência funcional: `SPEC.md`. Este arquivo define a ordem de trabalho, as entregas e os critérios de pronto de cada etapa.

## Stack

- HTML, CSS e JavaScript puro, sem framework e sem etapa de build para a parte web.
- Armazenamento em localStorage, chave `evolution-v1`.
- Capacitor para empacotar a página como app Android (APK).
- Testes das regras de negócio com `node --test`, sem dependências extras.

## Estrutura de pastas (alvo)

```
minha-rotina/
  SPEC.md
  PLAN.md
  CLAUDE.md
  www/                  página web do app (fonte)
    index.html
    styles.css
    app.js
    rules.js            regras puras: XP, níveis, fases, semana, metas, missões, dicas
    avatar.js           SVG das quatro fases
  tests/
    rules.test.js
  capacitor.config.json
  package.json
  android/              gerado pelo Capacitor (não editar à mão)
```

O conteúdo atual de `www/` é um rascunho antigo, com as telas Hoje, Rotina, Metas e Resumo em tema claro. Ele serve só de ponto de partida. Reescreva conforme o SPEC, que é a fonte de verdade.

## Andamento (28/12/2026)

- Etapa 0: feita. Node 26, Capacitor 7 instalado.
- Etapa 1: feita. 33 testes passando em `tests/rules.test.js`.
- Etapas 2 a 6: feitas e conferidas no navegador em 360 px (criar bloco, validações, XP, "Novo nível", "Evoluiu", resgate único, conquistas, resumo, backup, exclusões). O personagem foi redesenhado em estilo anime a pedido do Wendel e a UX foi revisada (ver SPEC 10A); falta a aprovação visual dele.
- Etapa 7: APK de teste gerado em 28/12/2026 (`Evolution-1.0.apk`); instalou e abriu no celular do Wendel; falta confirmar em modo avião. Ferramentas em `C:/Users/Home/android-ferramentas` (JDK 21 e Android SDK 35): definir `JAVA_HOME` para o JDK antes do `gradlew`.
- Etapa 8: em andamento, com o Wendel testando no celular. Versão 1.1 corrigiu o "Salvar" coberto pelo teclado e o botão voltar (confirmados no aparelho). Versão 1.2 permite criar área só com o nome. Versão 1.3 permite editar e excluir blocos pela tela Hoje. Versão 1.4 traz as caixas "Concluído" e "Perdido", o calendário e o controle de água. Versão 1.5 traz a aba Análise. Versão 1.6 traz os lembretes, o tema claro e a tela Configurações.
- Decisões em aberto da seção 10 do SPEC: usados os padrões (áreas padrão, APK gerado no computador do Wendel).

## Etapas

### Etapa 0. Preparação
- Confirmar que Node 18 ou superior está instalado.
- Criar `package.json` e instalar `@capacitor/core`, `@capacitor/cli` e `@capacitor/android`.
- **Pronto quando:** `npm install` roda sem erro.

### Etapa 1. Regras de negócio (`rules.js`)
Funções puras, sem tocar no DOM:
- `nivelDeXp(xp)`: nível = 1 + floor(xp / 100).
- `faseDeNivel(nivel)`: Rastejante (1 a 5), Ereto (6 a 15), Atleta (16 a 35), Mestre (36 ou mais).
- `xpDoBloco(bloco)`: duração em minutos.
- `xpTotal(blocos, registros)`: soma do XP dos blocos marcados como feito, com bônus de sequência de 10% a partir do 3º dia seguido.
- `inicioDaSemana(data)`: segunda-feira.
- `progressoDeMetas(areas, blocos, registros, data)`: sessões e minutos por área na semana.
- `missoesDoDia(...)`: três missões com progresso e recompensa.
- `conquistas(...)`: lista com status desbloqueada ou bloqueada.
- `dicaDoDia(...)`: uma dica por vez, só com dados do app.
- **Testes obrigatórios** em `tests/rules.test.js`: faixas de nível nos limites (99, 100, 499, 500), semana começando na segunda, desmarcar bloco remove XP, missão só dá recompensa uma vez, bônus de sequência a partir do 3º dia.
- **Pronto quando:** `node --test` passa.

### Etapa 2. Dados e persistência
- Carregar e salvar o estado em `evolution-v1`.
- Exclusão de área deixa blocos como "Sem área"; exclusão de bloco remove seus registros.
- Backup: exportar JSON com `versao: 1` e importar a partir de texto colado, com validação do formato.
- **Pronto quando:** dados persistem após recarregar a página, e importar um backup reproduz o estado.

### Etapa 3. Tela Hoje
- Painel do personagem com silhueta, fase, nível, XP, barra e ofensiva.
- Missões do dia com botão "Resgatar".
- Lista de blocos com "Feito" e "Pulei".
- Cartão de dica.
- **Pronto quando:** concluir um bloco soma XP, anima o "+XP" flutuante e atualiza a barra.

### Etapa 4. Tela Rotina
- Lista de blocos.
- Botão "+" no topo, visível só nesta aba.
- Janela inferior com o formulário (criar e editar) e validações da seção 6 do SPEC.
- Gerenciamento de áreas no fim da tela.
- **Pronto quando:** criar, editar e excluir bloco funcionam, e o bloco aparece no Hoje só nos dias marcados.

### Etapa 5. Telas Conquistas e Resumo
- Grade de conquistas (bloqueadas e desbloqueadas).
- Resumo semanal com minutos, XP, metas por área e barra de progresso.
- Backup no fim do Resumo.
- **Pronto quando:** os números batem com os testes da Etapa 1.

### Etapa 6. Personagem e animações
- Quatro silhuetas humanas em SVG, conforme a seção 6A.
- Transição de fase com a tela "Evoluiu" e transição de nível com "Novo nível".
- Animações respeitam `prefers-reduced-motion`.
- **Pronto quando:** as quatro silhuetas são reconhecíveis e a troca de fase acontece ao cruzar a faixa de XP.

### Etapa 7. Empacotamento Android
- `npx cap add android` e `npx cap sync`.
- Gerar o APK de depuração:
  - `cd android && ./gradlew assembleDebug`
  - Saída: `android/app/build/outputs/apk/debug/app-debug.apk`
- Requisitos: JDK 17 ou superior e Android SDK. Com Android Studio, basta abrir a pasta `android/`.
- **Pronto quando:** o APK instala no aparelho e abre sem internet.

### Etapa 8. Teste em aparelho real
- Percorrer todos os critérios de aceite da seção 11 do SPEC.
- Testar em modo avião.
- Testar em tela de 360 px.
- **Pronto quando:** todos os itens da seção 11 estão marcados.

## Ordem e dependências

Etapa 0 → 1 → 2 → (3, 4, 5 em paralelo) → 6 → 7 → 8. A Etapa 1 é a base de tudo, porque as telas só exibem o que as regras calculam.

## Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| Sandbox sem acesso ao Android SDK e ao Maven | Não dá para gerar APK no ambiente de criação | A geração do APK é feita no computador do Wendel (Etapa 7) |
| Desenho das silhuetas ficar abstrato de novo | Personagem não comunica a evolução | Revisão visual obrigatória antes de aprovar (Etapa 6) |
| Regras de XP e missão com erro de contagem | Recompensa duplicada ou perdida | Testes da Etapa 1 cobrem os casos de borda |
| Nome "Evolution" já existir na Play Store | Bloqueio na publicação | Verificar antes da publicação; não bloqueia o APK de teste |

## Fora do escopo desta versão

Ranking, sincronização, login, modelos de dia e publicação na Play Store (ver seção 4 do SPEC).
