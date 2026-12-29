# CLAUDE.md: projeto Evolution

Você está no projeto **Evolution**, um app pessoal de rotina com gamificação (XP, níveis, missões e conquistas), para Android. O dono do projeto é o Wendel, que fala português (pt-BR). Responda e escreva textos de interface em português.

## Leia primeiro

1. `SPEC.md`: a fonte de verdade do que o app faz. Em caso de conflito com qualquer outro arquivo, o SPEC vence.
2. `PLAN.md`: a ordem de trabalho em 8 etapas, com critério de pronto em cada uma.

Mudou uma regra? Altere primeiro `www/rules.js` e os testes, e só depois as telas.

## Regras do projeto

- Web em HTML, CSS e JavaScript puro. Sem framework e sem bundler na parte web.
- Toda regra de negócio fica em `www/rules.js`, como função pura, sem acessar DOM ou localStorage. Isso permite testar com `node --test`.
- Não use `position: fixed` nas janelas internas. Use posicionamento absoluto dentro do container do app, senão o layout do WebView quebra.
- Texto de interface sempre em frases com maiúscula só no início (sentence case). Nada de caixa alta forçada, exceto o título "EVOLUTION".
- Nenhuma penalidade por falhar no app. Uma falha vira missão mais leve no dia seguinte.
- Sem dados saindo do aparelho: sem analytics, sem chamadas de rede, sem login.
- Não copie nomes, arte ou textos de outros apps. O Evolution usa o conceito geral de ranking, missões e conquistas, com nomes e visual próprios.
- Acessibilidade: alvos de toque de pelo menos 44 px, rótulos em todos os campos, e animações desligadas quando o aparelho pede movimento reduzido.

## Estado atual

- Versão 1.5 confirmada no celular do Wendel; a 1.6 (lembretes) está em teste. Etapas 0 a 7 do PLAN feitas; a Etapa 8 (teste no aparelho) está em andamento.
- Abas: Hoje, Rotina, Análise, Conquistas e Resumo. O calendário abre ao tocar na data do topo, e Configurações pelo botão ao lado do nível.
- `tests/rules.test.js` cobre as regras. A interface é conferida manualmente, em 360 px de largura.
- A cada APK novo, aumente `versionCode` e `versionName` em `android/app/build.gradle` e a versão em `package.json`.
- Branches: `main` tem a versão publicada; as mudanças novas entram em `desenvolvimento`.

## Comandos úteis

```bash
npm install                  # dependências (Capacitor)
npm test                     # testes das regras
npx cap sync android         # copia www/ para o projeto Android
cd android && ./gradlew assembleDebug   # gera o APK de depuração
```

APK gerado em `android/app/build/outputs/apk/debug/app-debug.apk`. Para instalar, habilite "instalar apps desconhecidos" no aparelho.

## Decisões que ainda dependem do Wendel

Veja a seção 10 do SPEC (lembretes, áreas padrão e forma de gerar o APK). Enquanto não houver resposta, use os padrões da seção 10A do SPEC e registre a escolha no PLAN.

## Como trabalhar

- Antes de começar uma etapa, confirme o critério de pronto no PLAN.
- Ao terminar uma etapa, rode os testes e informe o que foi feito e o que falta, em poucas linhas.
- Se a especificação estiver ambígua, escolha a opção mais simples, registre a escolha em `SPEC.md` (seção 10A) e siga em frente.
