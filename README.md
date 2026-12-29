# Evolution

App Android de rotina diária em que cumprir o que você planejou faz um personagem evoluir. Funciona 100% offline, sem conta, e os dados ficam só no aparelho.

![Quatro telas do app: personagem e missões do dia, calendário do mês, análise de tempo e configurações de lembretes, as duas últimas no tema claro](docs/telas.png)

*Telas com dados de exemplo.*

**In English:** Evolution is an offline-first Android habit and time-blocking app with RPG-style progression. It is built with vanilla JavaScript and Capacitor, with pure, unit-tested business rules and no frontend framework.

## O problema

Planejar o dia em blocos de horário ajuda, mas manter o hábito é difícil, e muitos apps punem quem falha. O Evolution faz o contrário: um dia ruim não tira XP, e a missão do dia seguinte fica mais leve.

## O que o app faz

- **Rotina em blocos:** atividades que se repetem por dia da semana ou acontecem em uma única data.
- **Progressão:** cada minuto concluído vale 1 XP, com níveis, quatro fases do personagem e bônus a partir de 3 dias seguidos.
- **Missões e conquistas:** três missões por dia e 12 conquistas para desbloquear.
- **Calendário:** mostra o que foi feito ou perdido em cada dia.
- **Análise de tempo:** compara horas de desenvolvimento pessoal, lazer e saúde, por semana ou mês.
- **Água:** registro diário com meta ajustável.
- **Lembretes:** notificações locais por bloco, de água em intervalos e no fim do dia, com horários configuráveis.
- **Aparência:** tema escuro ou claro.
- **Backup:** exporta e importa todos os dados em JSON, com validação na entrada.

## Tecnologias

| Camada | Escolha |
|---|---|
| Interface | HTML, CSS e JavaScript puro, sem framework nem bundler |
| Android | Capacitor 7, com ajustes nativos em Java |
| Notificações | `@capacitor/local-notifications`, agendadas no próprio aparelho |
| Dados | `localStorage`, em uma única chave |
| Testes | `node:test`, nativo do Node.js |

## Decisões técnicas

**Regras separadas da tela.** Toda a regra de negócio está em [`www/rules.js`](www/rules.js), em funções puras que não acessam o DOM nem o armazenamento. O mesmo arquivo roda no app e no Node.js, então os testes não precisam de navegador nem de emulador.

**XP calculado, não armazenado.** O total é derivado do histórico a cada leitura. Desfazer um bloco corrige XP, nível, fase e conquistas de uma vez, sem um contador que possa sair de sincronia.

**Histórico que não muda sozinho.** Cada dia de água guarda a meta que valia nele, e cada bloco guarda a data em que passou a valer. Alterar uma meta hoje não reescreve o passado, e um bloco novo não cria falhas em dias anteriores.

**Dados antigos continuam válidos.** Novos campos são preenchidos na leitura, tanto ao atualizar o app quanto ao importar um backup antigo.

**Privacidade verificável.** A Content Security Policy usa `connect-src 'none'`, que impede o código da página de fazer requisições de rede. Não há login, anúncios nem analytics.

**Lembretes que acompanham o que você faz.** Uma função pura recebe o estado e o horário atual e devolve os avisos dos próximos 7 dias. A cada mudança o app refaz a agenda, então concluir um bloco ou bater a meta de água cancela os avisos que perderam o sentido. Não há servidor de push.

**Integração com o Android.** A [`MainActivity`](android/app/src/main/java/br/wendel/evolution/MainActivity.java) trata o teclado e as barras do sistema no Android 15 ou superior, onde o app ocupa a tela inteira, e integra o botão voltar à navegação do app.

**Acessibilidade.** Áreas de toque de pelo menos 44 px como regra do projeto, rótulos nos campos, navegação por teclado e animações desligadas quando o aparelho pede movimento reduzido. As cores do gráfico passaram por um validador de contraste e daltonismo, e os valores também aparecem em texto.

## Estrutura

```text
www/
  rules.js      regras de negócio, em funções puras
  app.js        telas, eventos e armazenamento
  avatar.js     personagem e animações
  index.html    estrutura das telas
  styles.css    estilos
tests/          testes das regras
android/        projeto Android do Capacitor
SPEC.md         especificação e decisões de produto
PLAN.md         etapas do trabalho
```

## Como rodar

**Testes** (33 testes; precisa do Node.js 20 ou superior):

```bash
npm install
npm test
```

**No navegador:**

```bash
python -m http.server 5173 --directory www
```

Depois, abra `http://localhost:5173`.

**APK de depuração** (precisa do JDK 21 e do Android SDK 35):

```bash
npm install
npx cap sync android
cd android
./gradlew assembleDebug
```

O arquivo sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Como foi desenvolvido

O projeto partiu de uma especificação escrita ([`SPEC.md`](SPEC.md)) e avançou em versões curtas. Os APKs foram testados em um celular real, e o que apareceu no uso virou a versão seguinte: o botão Salvar coberto pelo teclado, o botão voltar que fechava o app, a falta de uma forma segura de excluir um bloco.

O código foi escrito com o Claude Code, assistente de programação com IA. Defini o produto, orientei o visual, tomei as decisões e testei o app no aparelho.

## Limitações e próximos passos

- Só para Android, em português, e ainda fora da Play Store.
- Os testes automatizados cobrem as regras de negócio. A interface é testada manualmente.
- Os lembretes ficam agendados por 7 dias e são renovados ao abrir o app.

## Créditos

Fonte [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch), sob a [SIL Open Font License 1.1](www/fontes/OFL.txt).
