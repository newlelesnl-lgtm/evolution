/*
 * Evolution: personagem. Ilustrações do Wendel em www/personagem/, uma por fase,
 * e uma cena curta (folha de quadros) para a chegada às fases Ereto, Atleta e Mestre.
 */
(function (root) {
  'use strict';

  const FIGURAS = {
    rastejante: { l: 900, a: 652, texto: 'Herói de cabelo prateado, ferido e com roupas rasgadas, se arrastando pelo chão' },
    ereto: { l: 669, a: 900, texto: 'Herói com armadura de couro se erguendo de um joelho, apoiado na espada' },
    atleta: { l: 668, a: 900, texto: 'Herói de pé, com armadura roxa e dourada, capa azul e espada brilhante' },
    mestre: { l: 672, a: 900, texto: 'Herói de braços erguidos, com armadura branca e dourada, asas de energia e anel de luz' },
  };
  // Folhas com 6 colunas, 10 quadros por segundo
  const CENAS = {
    ereto: { l: 360, a: 640, quadros: 30 },
    atleta: { l: 480, a: 360, quadros: 30 },
    mestre: { l: 360, a: 640, quadros: 27 },
  };

  function figura(faseId, classe) {
    const id = FIGURAS[faseId] ? faseId : 'rastejante';
    const f = FIGURAS[id];
    return `<img class="${classe || 'avatar'} fase-${id}" src="personagem/${id}.webp" width="${f.l}" height="${f.a}" alt="${f.texto}">`;
  }

  /**
   * Toca a cena da fase uma vez dentro de `caixa`, por cima da figura parada, e depois a revela.
   * Se a fase não tem cena ou o arquivo falhar, a figura parada continua visível.
   * Retorna uma função que interrompe a cena.
   */
  function tocarCena(caixa, faseId) {
    const c = CENAS[faseId];
    if (!c) return () => {};
    let ativo = true;
    let quadroId = 0;
    const tela = document.createElement('canvas');
    tela.width = c.l; tela.height = c.a;
    tela.className = 'cena';
    tela.setAttribute('aria-hidden', 'true');
    const parar = () => { ativo = false; cancelAnimationFrame(quadroId); tela.remove(); caixa.classList.remove('em-cena'); };
    const folha = new Image();
    folha.src = `personagem/cena-${faseId}.webp`;
    folha.decode().then(() => {
      if (!ativo) return;
      const ctx = tela.getContext('2d');
      let inicio = 0; let ultimo = -1;
      const desenhar = (agora) => {
        if (!ativo) return;
        if (!inicio) inicio = agora;
        const q = Math.floor((agora - inicio) / 100);
        if (q >= c.quadros + 4) { parar(); return; } // segura o último quadro por um instante
        const n = Math.min(q, c.quadros - 1);
        if (n !== ultimo) {
          ctx.drawImage(folha, (n % 6) * c.l, Math.floor(n / 6) * c.a, c.l, c.a, 0, 0, c.l, c.a);
          ultimo = n;
        }
        quadroId = requestAnimationFrame(desenhar);
      };
      caixa.classList.add('em-cena');
      caixa.appendChild(tela);
      quadroId = requestAnimationFrame(desenhar);
    }).catch(() => {});
    return parar;
  }

  root.Avatar = { figura, tocarCena };
})(window);
