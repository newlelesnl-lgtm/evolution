/*
 * Evolution: interface. Toda regra de negócio vem de rules.js (window.Rules).
 * Aqui ficam só o DOM, o localStorage e as animações.
 */
(function () {
  'use strict';

  const R = window.Rules;
  const A = window.Avatar;
  const CHAVE = 'evolution-v1';
  const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
  const movimentoReduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Estado e persistência ----------

  let estado = carregar();
  let abaAtual = 'aba-hoje';

  function carregar() {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (!bruto) return R.estadoInicial();
      const lido = R.lerBackup(bruto);
      return lido.ok ? R.preencherDesde(lido.estado, new Date()) : R.estadoInicial();
    } catch {
      return R.estadoInicial();
    }
  }

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(R.paraBackup(estado))); }
    catch { avisar('Não foi possível salvar os dados neste aparelho.'); }
    pedirAgendamento();
  }

  const hoje = () => R.isoDe(new Date());
  const agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const focoAtual = () => R.blocoEmFoco(estado.blocos, estado.registros, hoje(), agoraMin());
  const xpAtual = () => R.xpTotal(estado.blocos, estado.registros, estado.resgates, estado.agua);
  const nomeArea = (id) => (estado.areas.find((a) => a.id === id) || R.SEM_AREA).nome;
  const novoId = (prefixo) => `${prefixo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  function esc(t) {
    return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /** Aplica uma mudança no estado, salva, redesenha e detecta troca de nível ou fase. */
  function mudar(fn) {
    const xpAntes = xpAtual();
    estado = fn(estado);
    salvar();
    const xpDepois = xpAtual();
    render();
    verificarEvolucao(xpAntes, xpDepois);
    return xpDepois - xpAntes;
  }

  // ---------- Avisos e animações ----------

  // Avisos que chegam durante a celebração esperam ela fechar, para não cobrir o botão.
  let avisosPendentes = [];

  function avisar(texto, tipo) {
    if (!$('#celebracao').hidden) { avisosPendentes.push([texto, tipo]); return; }
    const caixa = $('#avisos');
    const el = document.createElement('div');
    el.className = `aviso ${tipo || ''}`;
    el.textContent = texto;
    caixa.appendChild(el);
    while (caixa.children.length > 2) caixa.firstChild.remove();
    setTimeout(() => {
      if (movimentoReduzido()) { el.remove(); return; }
      el.classList.add('saindo');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }, 2400);
  }

  function xpFlutuante(origem, valor) {
    if (!origem || valor <= 0 || movimentoReduzido()) return;
    const app = $('#app');
    const ra = app.getBoundingClientRect();
    const ro = origem.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'xp-flutuante';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = `+${valor} XP`;
    el.style.left = `${ro.left - ra.left + ro.width / 2}px`;
    el.style.top = `${ro.top - ra.top - 8}px`;
    app.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }

  function vibrar() { if (navigator.vibrate) navigator.vibrate(15); }

  function pulsarPainel() {
    if (movimentoReduzido()) return;
    const p = $('#painel');
    p.classList.remove('pulso');
    void p.offsetWidth;
    p.classList.add('pulso');
  }

  // ---------- Celebração: Evoluiu / Novo nível ----------

  let focoAntesDaCamada = null;
  let pararCena = () => {};

  function verificarEvolucao(xpAntes, xpDepois) {
    if (xpDepois <= xpAntes) return; // descer de fase ou nível não anima
    const nAntes = R.nivelDeXp(xpAntes);
    const nDepois = R.nivelDeXp(xpDepois);
    if (nDepois <= nAntes) return;
    const fAntes = R.faseDeNivel(nAntes);
    const fDepois = R.faseDeNivel(nDepois);
    if (fDepois.id !== fAntes.id) {
      abrirCelebracao({
        avatar: A.figura(fDepois.id, 'avatar-grande'),
        cena: fDepois.id,
        sobre: 'Nova fase',
        titulo: 'Evoluiu!',
        texto: `Você chegou à fase ${fDepois.nome}, no nível ${nDepois}.`,
      });
    } else {
      abrirCelebracao({
        avatar: `<div class="cel-nivel" aria-hidden="true">${nDepois}</div>`,
        sobre: fDepois.nome,
        titulo: 'Novo nível',
        texto: `Você chegou ao nível ${nDepois}. ${proximaFaseTexto(nDepois)}.`,
      });
    }
  }

  function proximaFaseTexto(nivel) {
    const prox = R.FASES.find((f) => f.nivelMin > nivel);
    if (!prox) return 'Você já está na fase mais alta';
    const n = prox.nivelMin - nivel;
    return n === 1 ? `Falta 1 nível para a fase ${prox.nome}` : `Faltam ${n} níveis para a fase ${prox.nome}`;
  }

  function abrirCelebracao({ avatar, cena, sobre, titulo, texto }) {
    pararCena();
    $('#cel-avatar').innerHTML = avatar;
    if (cena && !movimentoReduzido()) pararCena = A.tocarCena($('#cel-avatar'), cena);
    $('#cel-sobre').textContent = sobre;
    $('#cel-titulo').textContent = titulo;
    $('#cel-texto').textContent = texto;
    focoAntesDaCamada = document.activeElement;
    $('#celebracao').hidden = false;
    $('#cel-continuar').focus();
  }

  function fecharCelebracao() {
    pararCena();
    $('#celebracao').hidden = true;
    if (focoAntesDaCamada && document.contains(focoAntesDaCamada)) focoAntesDaCamada.focus();
    const pendentes = avisosPendentes;
    avisosPendentes = [];
    pendentes.forEach((a) => avisar(...a));
  }

  // ---------- Render geral ----------

  function render() {
    const data = hoje();
    const d = R.dataDeIso(data);
    $('#data-atual').textContent = `${NOMES_DIAS[d.getDay()]}, ${R.formatarData(data)}`;
    const nivel = R.nivelDeXp(xpAtual());
    $('#selo-nivel').textContent = `Nv ${nivel}`;
    $('#selo-nivel').setAttribute('aria-label', `Nível ${nivel}`);
    renderHoje(data);
    renderRotina();
    renderConquistas();
    renderResumo(data);
    renderCalendario(data);
    renderAnalise(data);
    renderConfig(data);
  }

  // ---------- Hoje ----------

  const ICONE_FOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c1 3.5-1.5 5-1.5 8 0 1.4 1 2.5 2.2 2.5 1.5 0 2.3-1.3 2-3 2.2 1.6 3.3 4 3.3 6.2A6 6 0 0 1 6 15.5C6 10.5 11 8 12 2z"/></svg>';

  function renderHoje(data) {
    const xp = xpAtual();
    const nivel = R.nivelDeXp(xp);
    const fase = R.faseDeNivel(nivel);
    const prog = R.progressoDoNivel(xp);
    const prox = R.proximaFase(nivel);
    const ofen = R.ofensiva(estado.blocos, estado.registros, data);
    const pct = Math.round((prog.atual / prog.total) * 100);

    // Reaproveita a figura já carregada para ela não piscar a cada toque
    const palcoAtual = $(`#painel .palco[data-fase="${fase.id}"]`);
    $('#painel').innerHTML = `
      <div class="palco" data-fase="${fase.id}">${palcoAtual ? '' : A.figura(fase.id)}</div>
      <div class="painel-info">
        <p class="nivel">Nível ${nivel}</p>
        <p class="fase">Fase ${esc(fase.nome)}</p>
        <div class="xp-linha"><span>${xp} XP</span><span>Faltam ${prog.falta}</span></div>
        <div class="barra" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="${prog.total}" aria-valuenow="${prog.atual}"><span style="width:${pct}%"></span></div>
        <p class="ofensiva">${ICONE_FOGO}<span>${ofen.dias === 0 ? 'Sem ofensiva ainda' : `Ofensiva: ${ofen.dias} ${ofen.dias === 1 ? 'dia' : 'dias'}`}</span></p>
      </div>
      <ol class="trilha" aria-label="Mapa de níveis" style="--pct:${pct}%">${R.trilhaDeNiveis(nivel).map((x) => {
        const situacao = { passou: 'concluído', atual: 'nível atual', futuro: 'a alcançar' }[x.estado];
        return `<li class="${x.estado} ${x.fase ? 'nova-fase' : ''}" ${x.estado === 'atual' ? 'aria-current="step"' : ''}><span class="sr-only">Nível </span><span class="trilha-no">${x.nivel}</span><span class="sr-only">, ${situacao}${x.fase ? `, fase ${x.fase}` : ''}</span></li>`;
      }).join('')}</ol>
      <p class="trilha-meta">${prox ? `Fase ${prox.nome} no nível ${prox.nivel}: ${prox.faltam === 1 ? 'falta 1 nível' : `faltam ${prox.faltam} níveis`}` : 'Você está na última fase. Continue subindo de nível.'}</p>`;
    if (palcoAtual) $('#painel .palco').replaceWith(palcoAtual);

    // Missões
    const missoes = R.missoesDoDia(estado.blocos, estado.registros, estado.resgates, data);
    const ulM = $('#lista-missoes');
    if (missoes.length === 0) {
      ulM.innerHTML = '<li class="missao-vazia">As missões aparecem nos dias com blocos.</li>';
    } else {
      ulM.innerHTML = missoes.map((m) => {
        const p = Math.min(100, Math.round((m.progresso / m.alvo) * 100));
        let acao;
        if (m.resgatada) acao = '<span class="feito-texto">Resgatada</span>';
        else if (m.concluida) acao = `<button type="button" class="btn destaque" data-resgatar="${m.id}">Resgatar</button>`;
        else acao = `<span class="missao-progresso">${Math.min(m.progresso, m.alvo)}/${m.alvo}</span>`;
        return `<li class="missao ${m.resgatada ? 'resgatada' : ''}">
          <div>
            <p class="missao-titulo">${esc(m.titulo)}${m.recuperacao ? '<span class="selo-leve">mais leve hoje</span>' : ''}</p>
            <span class="missao-xp">+${m.recompensa} XP${m.id === 'minutos' ? ` · ${esc(nomeArea(m.areaId))}` : ''}</span>
          </div>
          ${acao}
          <div class="barra ${p >= 100 ? 'cheia' : ''}" role="progressbar" aria-label="Progresso da missão ${esc(m.titulo)}" aria-valuemin="0" aria-valuemax="${m.alvo}" aria-valuenow="${Math.min(m.progresso, m.alvo)}"><span style="width:${p}%"></span></div>
        </li>`;
      }).join('');
    }

    // Blocos
    const doDia = R.blocosDoDia(estado.blocos, data);
    const reg = estado.registros[data] || {};
    const foco = focoAtual();
    const feitosHoje = R.feitosDoDia(doDia, estado.registros, data).length;
    $('#vazio-hoje').hidden = doDia.length > 0;
    $('#progresso-dia').textContent = doDia.length ? `${feitosHoje} de ${doDia.length} ${feitosHoje === 1 ? 'feito' : 'feitos'}` : '';
    $('#lista-hoje').innerHTML = doDia.map((b) => {
      const st = reg[b.id] || '';
      const emFoco = foco && foco.id === b.id;
      return `<li class="cartao bloco ${st} ${emFoco ? 'foco' : ''}" data-id="${b.id}">
        <span class="bloco-hora">${b.inicio}</span>
        <div>
          <p class="bloco-titulo">${esc(b.titulo)}</p>
          <p class="bloco-meta">${emFoco ? `<strong class="foco-rotulo">${foco.emAndamento ? 'Agora' : 'Próximo'}</strong>` : ''}${esc(nomeArea(b.areaId))}, ${b.duracao} min</p>
        </div>
        <button type="button" class="bloco-editar" data-editar="${b.id}" aria-label="Editar ou excluir ${esc(b.titulo)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14.5 6l3 3"/></svg></button>
        ${st ? `<button type="button" class="situacao ${st === 'feito' ? 'feito' : 'perdido'}" data-desfazer="${st}" aria-label="${st === 'feito' ? 'Concluído' : 'Perdido'}. Toque para desfazer">${st === 'feito' ? 'Concluído' : 'Perdido'}</button>`
          : `<div class="bloco-acoes">
          <button type="button" class="btn b-feito" data-status="feito">Feito</button>
          <button type="button" class="btn b-pulei" data-status="pulado">Pulei</button>
        </div>`}
      </li>`;
    }).join('');

    renderAgua(data);

    const dica = R.dicaDoDia(estado, data);
    $('#dica-hoje').textContent = dica;
    $('#dica-resumo').textContent = dica;
  }

  // ---------- Água ----------

  const COPOS = [200, 300, 500];
  let aguaMais = false; // mostra os copos mesmo com a meta batida
  let aguaEditandoMeta = false;

  function renderAgua(data) {
    const a = R.aguaDoDia(estado.agua, data);
    const copos = !a.concluida || aguaMais;
    const texto = (acao, rotulo) => `<button type="button" class="btn-texto" data-agua="${acao}">${rotulo}</button>`;
    const caixa = $('#agua');
    // Não redesenha enquanto a pessoa digita a meta
    if (aguaEditandoMeta && caixa.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    caixa.classList.toggle('concluida', a.concluida);
    caixa.innerHTML = `
      <div class="agua-topo">
        <h4><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/></svg>Beber água</h4>
        <span class="missao-xp">+${R.XP_DA_AGUA} XP${a.concluida ? '' : ' na meta'}</span>
      </div>
      <p class="agua-total">${R.formatarVolume(a.total)} <small>de ${R.formatarVolume(a.meta)}</small></p>
      <div class="barra" role="progressbar" aria-label="Água de hoje" aria-valuemin="0" aria-valuemax="${a.meta}" aria-valuenow="${Math.min(a.total, a.meta)}"><span style="width:${a.pct}%"></span></div>
      ${a.concluida ? '<div class="situacao feito">Concluído</div>' : ''}
      ${aguaEditandoMeta ? `<form id="form-agua" class="form-agua" novalidate>
        <div class="campo">
          <label for="f-agua">Meta diária em ml (2000 ml = 2 L)</label>
          <input id="f-agua" type="number" inputmode="numeric" min="${R.META_AGUA.min}" max="${R.META_AGUA.max}" step="50" value="${a.meta}" aria-describedby="e-agua">
          <p id="e-agua" class="erro" hidden></p>
        </div>
        <div class="linha-botoes"><button type="button" class="btn" data-agua="cancelar">Cancelar</button><button type="submit" class="btn principal">Salvar meta</button></div>
      </form>` : `${copos ? `<div class="copos">${COPOS.map((ml) => `<button type="button" class="btn" data-ml="${ml}">+${ml} ml</button>`).join('')}</div>` : ''}
      <div class="agua-rodape">${a.temRegistro ? texto('desfazer', 'Desfazer último') : '<span></span>'}${copos ? texto('meta', 'Mudar meta') : texto('mais', 'Adicionar mais')}</div>`}`;
  }

  function focarAgua(...seletores) {
    const alvo = seletores.map((s) => $(s, $('#agua'))).find(Boolean);
    if ($('#celebracao').hidden) { if (alvo) alvo.focus(); } else focoAntesDaCamada = alvo;
  }

  function beber(botao) {
    const ml = Number(botao.dataset.ml);
    const antes = estado.agua;
    if (R.beberAgua(antes, hoje(), ml) === antes) { avisar('O limite de registro do dia é 10 L.'); return; }
    const ganho = mudar((s) => ({ ...s, agua: R.beberAgua(s.agua, hoje(), ml) }));
    if (ganho > 0) {
      xpFlutuante($('#agua .situacao'), ganho);
      pulsarPainel();
      vibrar();
      avisar(`Meta de água batida: +${ganho} XP`, 'sucesso');
    }
    focarAgua(`[data-ml="${ml}"]`, '[data-agua="mais"]');
  }

  function acaoDaAgua(acao) {
    if (acao === 'desfazer') {
      const ganho = mudar((s) => ({ ...s, agua: R.desfazerAgua(s.agua, hoje()) }));
      if (ganho < 0) avisar(`Meta de água desfeita: −${-ganho} XP`);
      focarAgua('[data-agua="desfazer"]', '[data-ml]');
      return;
    }
    if (acao === 'mais') aguaMais = true;
    aguaEditandoMeta = acao === 'meta';
    renderAgua(hoje());
    focarAgua(...{ mais: ['[data-ml]'], meta: ['#f-agua'], cancelar: ['[data-agua="meta"]', '[data-agua="mais"]'] }[acao]);
  }

  function salvarMetaAgua(ev) {
    ev.preventDefault();
    const campo = $('#f-agua');
    const meta = Number(campo.value);
    const erro = R.validarMetaAgua(meta);
    if (erro) {
      $('#e-agua').textContent = erro; $('#e-agua').hidden = false;
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
      return;
    }
    aguaEditandoMeta = false;
    mudar((s) => ({ ...s, agua: R.mudarMetaAgua(s.agua, hoje(), meta) }));
    avisar(`Meta de água: ${R.formatarVolume(meta)} por dia.`, 'sucesso');
    focarAgua('[data-agua="meta"]', '[data-agua="mais"]');
  }

  // ---------- Lembretes ----------
  // O plugin só existe dentro do app Android; no navegador a tela aparece desligada.

  const CANAL = 'lembretes';
  const notificacoes = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
  let semPermissao = false;
  const algumLigado = () => ['blocos', 'agua', 'noite'].some((g) => estado.lembretes[g].ligado);

  /** Refaz a agenda do zero: cancela o que estava marcado e agenda os próximos dias. */
  async function agendarLembretes() {
    const n = notificacoes();
    if (!n) return;
    const { display } = await n.checkPermissions();
    semPermissao = display !== 'granted';
    renderConfig(hoje());
    const { notifications: antigas } = await n.getPending();
    if (antigas.length) await n.cancel({ notifications: antigas.map(({ id }) => ({ id })) });
    const avisos = semPermissao ? [] : R.proximosLembretes(estado, new Date());
    if (!avisos.length) return;
    await n.createChannel({ id: CANAL, name: 'Lembretes', description: 'Blocos, água e fim do dia', importance: 4 });
    await n.schedule({
      notifications: avisos.map((a, i) => ({
        id: i + 1, title: a.titulo, body: a.texto, channelId: CANAL, schedule: { at: a.quando, allowWhileIdle: true },
      })),
    });
  }

  // Uma agenda por vez, e só a última mudança conta
  let fila = Promise.resolve();
  let esperaAgenda = 0;
  function agendarJa() {
    clearTimeout(esperaAgenda);
    esperaAgenda = 0;
    fila = fila.then(agendarLembretes).catch(() => avisar('Não foi possível agendar os lembretes.'));
  }
  function pedirAgendamento() {
    if (!notificacoes()) return;
    clearTimeout(esperaAgenda);
    esperaAgenda = setTimeout(agendarJa, 400);
  }

  function renderConfig(data) {
    document.documentElement.dataset.tema = estado.tema;
    $('meta[name="theme-color"]').content = estado.tema === 'claro' ? '#FFFFFF' : '#140E33';
    for (const b of $$('[data-escolher-tema]')) b.setAttribute('aria-pressed', String(b.dataset.escolherTema === estado.tema));
    const l = estado.lembretes;
    const n = notificacoes();
    const aviso = $('#config-aviso');
    aviso.hidden = Boolean(n) && !(semPermissao && algumLigado());
    aviso.textContent = n ? 'As notificações estão bloqueadas. Permita as notificações do Evolution nos ajustes do Android.' : 'Os lembretes funcionam só no app instalado no celular.';
    for (const campo of $$('[data-lembrete]')) {
      const [grupo, nome] = campo.dataset.lembrete.split('.');
      if (campo.type === 'checkbox') { campo.checked = l[grupo][nome]; campo.disabled = !n; }
      else if (campo !== document.activeElement) campo.value = l[grupo][nome];
    }
    $('[data-detalhe="agua"]').hidden = !l.agua.ligado;
    $('[data-detalhe="noite"]').hidden = !l.noite.ligado;

    const lista = $('#lembretes-blocos');
    lista.hidden = !l.blocos.ligado;
    const ativo = document.activeElement;
    if (ativo && ativo.type === 'time' && lista.contains(ativo)) return; // não atrapalha quem está digitando
    const focado = ativo && lista.contains(ativo) ? ativo.dataset.lembreteBloco : null;
    lista.innerHTML = R.blocosDaRotina(estado.blocos, data).map((b) => {
      const x = R.lembreteDoBloco(l, b);
      return `<li>
        <span class="analise-nome">${esc(b.titulo)}</span>
        <input type="time" value="${x.hora}" data-hora-bloco="${b.id}" aria-label="Horário do lembrete de ${esc(b.titulo)}" ${x.ligado ? '' : 'disabled'}>
        <label><input type="checkbox" role="switch" data-lembrete-bloco="${b.id}" aria-label="Lembrete de ${esc(b.titulo)}" ${x.ligado ? 'checked' : ''}></label>
      </li>`;
    }).join('') || '<li class="ajuda">Crie um bloco para receber lembretes dele.</li>';
    if (focado) $$('[data-lembrete-bloco]', lista).find((x) => x.dataset.lembreteBloco === focado).focus();
  }

  const mudarLembretes = (lembretes) => mudar((s) => ({ ...s, lembretes }));

  async function salvarLembrete(campo) {
    const [grupo, nome] = campo.dataset.lembrete.split('.');
    const ligar = campo.type === 'checkbox' && campo.checked;
    if (ligar) {
      const n = notificacoes();
      const { display } = await n.requestPermissions().catch(() => ({ display: 'denied' }));
      if (display !== 'granted') {
        renderConfig(hoje());
        avisar('Sem permissão. Libere as notificações do Evolution nos ajustes do Android.');
        return;
      }
    }
    const valor = campo.type === 'checkbox' ? campo.checked : nome === 'intervalo' ? Number(campo.value) : campo.value;
    const novo = { ...estado.lembretes, [grupo]: { ...estado.lembretes[grupo], [nome]: valor } };
    const erro = R.validarLembretes(novo);
    if (erro) { campo.value = estado.lembretes[grupo][nome]; avisar(erro); return; }
    mudarLembretes(novo);
  }

  function salvarLembreteDoBloco(id, mudanca) {
    const bloco = estado.blocos.find((b) => b.id === id);
    if (!bloco || mudanca.hora === '') { renderConfig(hoje()); return; }
    mudarLembretes(R.mudarLembreteDoBloco(estado.lembretes, bloco, mudanca));
  }

  function abrirConfig() {
    if (abaAtual === 'aba-config') window.aoVoltar();
    else irPara('aba-config');
  }

  // ---------- Análise ----------

  let anTipo = 'semana';
  let anData = hoje();
  const opcoesDeGrupo = (atual) => R.GRUPOS.map((g) => `<option value="${g.id}" ${g.id === atual ? 'selected' : ''}>${g.nome}</option>`).join('');

  function renderAnalise(data) {
    const a = R.analiseDeTempo(estado, anTipo, anData);
    for (const b of $$('[data-periodo]')) b.setAttribute('aria-pressed', String(b.dataset.periodo === anTipo));
    const [ano, m] = a.inicio.split('-').map(Number);
    $('#analise-periodo').textContent = anTipo === 'mes' ? `${MESES[m - 1]} de ${ano}`
      : `${R.formatarData(a.inicio).slice(0, 5)} a ${R.formatarData(a.fim).slice(0, 5)}`;
    $('[data-mover="1"]').disabled = a.fim >= data;
    if (a.total === 0) {
      $('#analise').innerHTML = '<p class="cartao ajuda">Nenhum bloco feito neste período. O tempo entra aqui quando você toca em Feito.</p>';
      return;
    }
    const cor = (grupo) => `background:var(--g-${grupo})`;
    const valor = (x) => `<span class="analise-valor">${R.formatarDuracao(x.minutos)} <small>${x.pct}%</small></span>`;
    const maior = a.areas[0].minutos;
    $('#analise').innerHTML = `
      <div class="cartao">
        <p class="analise-total">${R.formatarDuracao(a.total)} <small>no total</small></p>
        <div class="pilha" aria-hidden="true">${a.grupos.filter((g) => g.minutos).map((g) => `<span style="flex-grow:${g.minutos};${cor(g.id)}"></span>`).join('')}</div>
        <ul class="analise-lista">${a.grupos.map((g) => `<li><span class="analise-nome"><i class="chave" style="${cor(g.id)}"></i>${g.nome}</span>${valor(g)}</li>`).join('')}</ul>
      </div>
      <h3 class="titulo-secao">Por área</h3>
      <div class="cartao"><ul class="analise-lista" style="margin-top:0">${a.areas.map((l) => `<li><span class="analise-nome">${esc(l.nome)}</span>${valor(l)}<div class="barra-area" aria-hidden="true"><span style="width:${(l.minutos / maior) * 100}%;${cor(l.grupo)}"></span></div></li>`).join('')}</ul></div>
      <p class="ajuda">Conta a duração dos blocos feitos. Para mudar o tipo de uma área, vá em Rotina.</p>`;
  }

  // ---------- Calendário ----------

  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const NOME_SITUACAO = { feito: 'Concluído', perdido: 'Perdido', pendente: 'Pendente' };
  let calMes = hoje().slice(0, 7);
  let calDia = hoje();

  function renderCalendario(data) {
    const [ano, m] = calMes.split('-').map(Number);
    $('#mes-titulo').textContent = `${MESES[m - 1]} de ${ano}`;
    const mes = R.mesDoCalendario(calMes, estado.blocos, estado.registros, data);
    const nomeCor = { tudo: ', tudo feito', parte: ', parte feita', perdido: ', perdido' };
    $('#cal-dias').innerHTML = '<span></span>'.repeat(mes.vazios) + mes.dias.map((d) => `<button type="button" data-dia="${d.iso}" class="${d.situacao || ''} ${d.futuro ? 'futuro' : ''} ${d.iso === data ? 'hoje' : ''}" aria-pressed="${d.iso === calDia}" aria-label="${d.dia} de ${MESES[m - 1].toLowerCase()}${nomeCor[d.situacao] || ''}">${d.dia}</button>`).join('');

    const lista = R.blocosNaData(estado.blocos, estado.registros, calDia, data);
    const feitos = lista.filter((x) => x.situacao === 'feito').length;
    const nomeDia = DIAS_LONGOS[R.dataDeIso(calDia).getDay()];
    $('#dia-titulo').textContent = `${nomeDia[0].toUpperCase()}${nomeDia.slice(1)}, ${R.formatarData(calDia)}`;
    $('#dia-progresso').textContent = lista.length && calDia <= data ? `${feitos} de ${lista.length} ${feitos === 1 ? 'feito' : 'feitos'}` : '';
    const linha = (titulo, detalhe, situacao) => `<li><div><p class="bloco-titulo">${esc(titulo)}</p><p class="bloco-meta">${detalhe}</p></div><span class="situacao ${situacao}">${NOME_SITUACAO[situacao]}</span></li>`;
    const itens = lista.map(({ bloco: b, situacao }) => linha(b.titulo, `${b.inicio}, ${b.duracao} min`, situacao));
    const agua = R.aguaDoDia(estado.agua, calDia);
    if (agua.temRegistro) itens.push(linha('Beber água', `${R.formatarVolume(agua.total)} de ${R.formatarVolume(agua.meta)}`, agua.concluida ? 'feito' : calDia < data ? 'perdido' : 'pendente'));
    $('#lista-dia').innerHTML = itens.join('') || '<li class="ajuda">Nada registrado neste dia.</li>';
  }

  function abrirCalendario() {
    if (abaAtual === 'aba-calendario') { window.aoVoltar(); return; }
    calDia = hoje();
    calMes = calDia.slice(0, 7);
    renderCalendario(hoje());
    irPara('aba-calendario');
  }

  /** Tocar em Concluído ou Perdido, no próprio dia, pergunta antes de voltar o bloco para pendente. */
  function perguntarDesfazer(botao) {
    const { id } = botao.closest('[data-id]').dataset;
    const status = botao.dataset.desfazer;
    const data = hoje();
    const perde = xpAtual() - R.xpTotal(estado.blocos, R.alternarStatus(estado.registros, data, id, status), estado.resgates, estado.agua);
    perguntar({
      titulo: status === 'feito' ? 'Desfazer a conclusão?' : 'Reabrir este bloco?',
      texto: status === 'feito' ? `O bloco volta a ficar pendente e você perde ${perde} XP.` : 'Ele volta a ficar pendente e você ainda pode concluir hoje.',
      rotulo: status === 'feito' ? 'Desfazer' : 'Reabrir',
      acao: () => { if (data === hoje()) mudarStatus(id, status); },
    });
  }

  function mudarStatus(id, status) {
    const data = hoje();
    const anterior = (estado.registros[data] || {})[id];
    const conquistasAntes = new Set(R.conquistas(estado).filter((c) => c.desbloqueada).map((c) => c.id));
    const missoesAntes = R.missoesDoDia(estado.blocos, estado.registros, estado.resgates, data);

    const ganho = mudar((s) => ({ ...s, registros: R.alternarStatus(s.registros, data, id, status) }));

    const novo = (estado.registros[data] || {})[id];
    const botaoNovo = $(`#lista-hoje [data-id="${id}"] :is(.situacao, .b-feito)`);
    if (novo === 'feito' && anterior !== 'feito') {
      xpFlutuante(botaoNovo, ganho);
      pulsarPainel();
      vibrar();
      avisar(`Bloco concluído: +${ganho} XP`, 'sucesso');
    } else if (anterior === 'feito' && novo !== 'feito') {
      avisar(`Bloco desmarcado: ${ganho} XP`);
    } else if (novo === 'pulado') {
      avisar('Tudo bem. Amanhã tem outra chance.');
    }

    // Missões que ficaram prontas e conquistas novas
    const missoesDepois = R.missoesDoDia(estado.blocos, estado.registros, estado.resgates, data);
    for (const m of missoesDepois) {
      const antes = missoesAntes.find((x) => x.id === m.id);
      if (m.concluida && !m.resgatada && antes && !antes.concluida) avisar(`Missão concluída: ${m.titulo}. Toque em Resgatar.`, 'sucesso');
    }
    for (const c of R.conquistas(estado)) {
      if (c.desbloqueada && !conquistasAntes.has(c.id)) avisar(`Conquista desbloqueada: ${c.titulo}`, 'sucesso');
    }
    if (botaoNovo && $('#celebracao').hidden) botaoNovo.focus();
    else focoAntesDaCamada = botaoNovo;
  }

  function aoResgatar(botao) {
    const data = hoje();
    const m = R.missoesDoDia(estado.blocos, estado.registros, estado.resgates, data).find((x) => x.id === botao.dataset.resgatar);
    const r = R.resgatarMissao(estado.resgates, data, m);
    if (r.xp === 0) return;
    const rect = botao.getBoundingClientRect();
    const fantasma = { getBoundingClientRect: () => rect };
    mudar((s) => ({ ...s, resgates: r.resgates }));
    xpFlutuante(fantasma, r.xp);
    pulsarPainel();
    avisar(`Missão resgatada: +${r.xp} XP`, 'sucesso');
  }

  // ---------- Rotina ----------

  function diasCurtos(dias) {
    const ordem = [1, 2, 3, 4, 5, 6, 0];
    const s = ordem.filter((d) => dias.includes(d));
    if (s.length === 7) return 'Todos os dias';
    if (s.length === 5 && !s.includes(0) && !s.includes(6)) return 'Seg a sex';
    if (s.length === 2 && s.includes(0) && s.includes(6)) return 'Fim de semana';
    return s.map((d) => NOMES_DIAS[d]).join(', ');
  }

  function renderRotina() {
    const blocos = R.blocosDaRotina(estado.blocos, hoje()).sort((a, b) => a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo));
    $('#vazio-rotina').hidden = blocos.length > 0;
    $('#lista-blocos').innerHTML = blocos.map((b) => `<li>
      <button type="button" class="cartao item-rotina" data-editar="${b.id}" aria-label="Editar ${esc(b.titulo)}">
        <span class="bloco-hora">${b.inicio}</span>
        <span>
          <span class="bloco-titulo" style="display:block">${esc(b.titulo)}</span>
          <span class="bloco-meta" style="display:block">${esc(nomeArea(b.areaId))} · ${b.duracao} min</span>
          <span class="dias-curtos">${b.data ? (b.data === hoje() ? 'Só hoje' : `Só em ${R.formatarData(b.data)}`) : diasCurtos(b.dias)}</span>
        </span>
        <span class="seta" aria-hidden="true">›</span>
      </button>
    </li>`).join('');

    // Áreas: preserva o foco se o usuário estiver editando um nome
    const ativo = document.activeElement;
    if (ativo && ativo.tagName === 'INPUT' && ativo.closest('#lista-areas')) return;
    $('#lista-areas').innerHTML = estado.areas.map((a) => `<li class="cartao area-item" data-area="${a.id}">
      <div>
        <label for="area-${a.id}" class="sr-only">Nome da área ${esc(a.nome)}</label>
        <input id="area-${a.id}" value="${esc(a.nome)}" maxlength="30" data-renomear="${a.id}" autocomplete="off">
      </div>
      <button type="button" class="btn perigo" data-excluir-area="${a.id}">Excluir</button>
      <label class="area-grupo">Tipo<select data-grupo="${a.id}" aria-label="Tipo de tempo de ${esc(a.nome)}">${opcoesDeGrupo(a.grupo)}</select></label>
      <p class="erro" hidden></p>
    </li>`).join('') || '<li class="ajuda">Nenhuma área. Os blocos ficam como "Sem área".</li>';
  }

  // Janela inferior do bloco
  let editandoId = null;

  let grupoEscolhido = false; // enquanto a pessoa não escolhe, o tipo segue o nome da área

  function abrirJanela(bloco) {
    editandoId = bloco ? bloco.id : null;
    const form = $('#form-bloco');
    form.reset();
    grupoEscolhido = false;
    $('#f-grupo').innerHTML = opcoesDeGrupo('outros');
    limparErros();
    $('#campo-tipo').hidden = Boolean(bloco);
    $('#f-area').innerHTML = estado.areas.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join('')
      + `<option value="">Sem área</option><option value="${NOVA_AREA}">Criar nova área</option>`;
    const b = bloco || { titulo: '', areaId: estado.areas[0] ? estado.areas[0].id : '', inicio: R.proximaMeiaHora(agoraMin()), duracao: 30, dias: [1, 2, 3, 4, 5] };
    form.titulo.value = b.titulo;
    form.area.value = b.areaId;
    mostrarTipo();
    form.inicio.value = b.inicio;
    form.duracao.value = b.duracao;
    $$('input[name="dia"]', form).forEach((c) => { c.checked = b.dias.includes(Number(c.value)); });
    form.repete.value = b.data ? 'unico' : 'semana';
    form.data.min = hoje();
    form.data.value = b.data || hoje();
    mostrarRepeticao();
    marcarAtalho();
    const excluir = $('#btn-excluir-bloco');
    excluir.hidden = !bloco;
    focoAntesDaCamada = document.activeElement;
    $('#janela-bloco').hidden = false;
    // Ao editar, não abre o teclado sozinho: ele esconderia parte do formulário
    (bloco ? $('#janela-bloco .janela') : form.titulo).focus();
  }

  function fecharJanela() {
    $('#janela-bloco').hidden = true;
    editandoId = null;
    if (focoAntesDaCamada && document.contains(focoAntesDaCamada)) focoAntesDaCamada.focus();
    else $('#btn-novo').focus();
  }

  const NOVA_AREA = '__nova';
  const soArea = () => $('#form-bloco').tipo.value === 'area';
  function mostrarNovaArea() { $('#campo-nova-area').hidden = !soArea() && $('#f-area').value !== NOVA_AREA; }

  /** O mesmo formulário cria um bloco completo ou só uma área, que precisa apenas do nome. */
  function mostrarTipo() {
    $('#form-bloco').classList.toggle('so-area', soArea());
    $('#titulo-janela').textContent = editandoId ? 'Editar bloco' : soArea() ? 'Nova área' : 'Novo bloco';
    $('#btn-salvar').textContent = soArea() ? 'Salvar área' : 'Salvar bloco';
    mostrarNovaArea();
  }

  function salvarArea(form) {
    const nome = form.novaArea.value.trim();
    const erro = R.validarNomeArea(nome, estado.areas);
    if (erro) { mostrarErros({ novaArea: erro }); return; }
    mudar((s) => ({ ...s, areas: [...s.areas, { id: novoId('a'), nome, meta: 0, grupo: form.grupo.value }] }));
    fecharJanela();
    avisar(`Área ${nome} criada.`, 'sucesso');
  }

  function mostrarRepeticao() {
    const unico = $('#form-bloco').repete.value === 'unico';
    $('#campo-data').hidden = !unico;
    $('#campo-dias').hidden = unico;
  }

  function marcarAtalho() {
    const v = $('#f-duracao').value;
    $$('[data-duracao]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.duracao === v)));
  }

  function limparErros() {
    for (const c of ['titulo', 'novaArea', 'inicio', 'duracao', 'data', 'dias']) {
      const p = $(`#e-${c}`);
      p.hidden = true; p.textContent = '';
    }
    $$('#form-bloco [aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  }

  function mostrarErros(erros) {
    limparErros();
    const alvos = { titulo: '#f-titulo', novaArea: '#f-nova-area', inicio: '#f-inicio', duracao: '#f-duracao', data: '#f-data', dias: '.dias' };
    let primeiro = null;
    for (const [campo, msg] of Object.entries(erros)) {
      const p = $(`#e-${campo}`);
      p.textContent = msg; p.hidden = false;
      const el = $(alvos[campo], $('#form-bloco'));
      el.setAttribute('aria-invalid', 'true');
      if (!primeiro) primeiro = campo === 'dias' ? $('input[name="dia"]') : el;
    }
    if (primeiro) primeiro.focus();
  }

  function salvarBloco(ev) {
    ev.preventDefault();
    const form = ev.target;
    if (soArea()) { salvarArea(form); return; }
    const dados = {
      titulo: form.titulo.value.trim(),
      areaId: form.area.value,
      inicio: form.inicio.value,
      duracao: Number(form.duracao.value),
      dias: $$('input[name="dia"]:checked', form).map((c) => Number(c.value)).sort(),
    };
    const unico = form.repete.value === 'unico';
    if (unico) { dados.data = form.data.value; dados.dias = []; }
    const erros = R.validarBloco(dados, hoje());
    const novaArea = dados.areaId === NOVA_AREA ? { id: novoId('a'), nome: form.novaArea.value.trim(), meta: 0, grupo: form.grupo.value } : null;
    if (novaArea) {
      const erroArea = R.validarNomeArea(novaArea.nome, estado.areas);
      if (erroArea) erros.novaArea = erroArea;
      dados.areaId = novaArea.id;
    }
    if (Object.keys(erros).length) { mostrarErros(erros); return; }
    const id = editandoId;
    mudar((s) => ({
      ...s,
      areas: novaArea ? [...s.areas, novaArea] : s.areas,
      blocos: id ? s.blocos.map((b) => (b.id === id ? { id, ...dados, desde: R.desdeAoEditar(b, dados, hoje()) } : b)) : [...s.blocos, { id: novoId('b'), ...dados, desde: hoje() }],
    }));
    fecharJanela();
    const quando = unico && dados.data !== hoje() ? ` para ${R.formatarData(dados.data)}` : '';
    avisar(id ? 'Bloco atualizado.' : `Bloco criado${quando}.`, 'sucesso');
  }

  // Caixa de confirmação das ações que apagam dados
  let acaoDoDialogo = null;
  let focoAntesDoDialogo = null;

  function perguntar({ titulo, texto, rotulo, acao }) {
    $('#dialogo-titulo').textContent = titulo;
    $('#dialogo-texto').textContent = texto;
    $('#dialogo-ok').textContent = rotulo;
    acaoDoDialogo = acao;
    focoAntesDoDialogo = document.activeElement;
    $('#dialogo').hidden = false;
    $('#dialogo-cancelar').focus(); // a opção segura vem selecionada
  }

  function fecharDialogo(confirmado) {
    const acao = acaoDoDialogo;
    acaoDoDialogo = null;
    $('#dialogo').hidden = true;
    if (focoAntesDoDialogo && document.contains(focoAntesDoDialogo)) focoAntesDoDialogo.focus();
    if (confirmado && acao) acao();
  }

  // Áreas
  function renomearArea(input) {
    const id = input.dataset.renomear;
    const area = estado.areas.find((a) => a.id === id);
    if (!area) return;
    const nome = input.value.trim();
    const p = input.closest('.area-item').querySelector('.erro');
    if (nome === area.nome) { p.hidden = true; input.removeAttribute('aria-invalid'); return; }
    const erro = R.validarNomeArea(nome, estado.areas, id);
    if (erro) { p.textContent = erro; p.hidden = false; input.setAttribute('aria-invalid', 'true'); return; }
    p.hidden = true; input.removeAttribute('aria-invalid');
    input.blur();
    mudar((s) => ({ ...s, areas: s.areas.map((a) => (a.id === id ? { ...a, nome } : a)) }));
    avisar('Área renomeada.', 'sucesso');
  }

  // ---------- Conquistas ----------

  const ICONE_TROFEU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/></svg>';
  const ICONE_CADEADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function renderConquistas() {
    const lista = R.conquistas(estado);
    const n = lista.filter((c) => c.desbloqueada).length;
    $('#contagem-conquistas').textContent = `${n} de ${lista.length} desbloqueadas`;
    $('#grade-conquistas').innerHTML = lista.map((c) => `<li class="cartao conquista ${c.desbloqueada ? 'desbloqueada' : 'bloqueada'}">
      <span class="icone">${c.desbloqueada ? ICONE_TROFEU : ICONE_CADEADO}</span>
      <h3>${esc(c.titulo)}</h3>
      <p>${esc(c.condicao)}</p>
      <span class="estado">${c.desbloqueada ? 'Desbloqueada' : 'Bloqueada'}</span>
    </li>`).join('');
  }

  // ---------- Resumo ----------

  function renderResumo(data) {
    const r = R.resumoDaSemana(estado, data);
    $('#periodo').textContent = `De ${R.formatarData(r.inicio)} a ${R.formatarData(r.fim)}`;
    $('#total-min').textContent = r.minutos;
    $('#total-xp').textContent = r.xp;

    const ativo = document.activeElement;
    if (ativo && ativo.tagName === 'INPUT' && ativo.closest('#lista-resumo')) return;
    $('#lista-resumo').innerHTML = r.areas.map((l) => {
      const metaTexto = l.meta > 0 ? `${l.sessoes} de ${l.meta} sessões` : 'Sem meta';
      const campoMeta = l.areaId
        ? `<div class="meta-campo"><label for="meta-${l.areaId}">Meta<span class="sr-only"> semanal de ${esc(l.nome)}</span></label><div class="passos">
            <button type="button" data-passo="-1" data-area-meta="${l.areaId}" aria-label="Diminuir meta de ${esc(l.nome)}" ${l.meta <= 0 ? 'disabled' : ''}>−</button>
            <input id="meta-${l.areaId}" type="number" min="0" max="50" step="1" inputmode="numeric" value="${l.meta}" data-meta="${l.areaId}">
            <button type="button" data-passo="1" data-area-meta="${l.areaId}" aria-label="Aumentar meta de ${esc(l.nome)}" ${l.meta >= 50 ? 'disabled' : ''}>+</button>
          </div></div>`
        : '';
      return `<li class="cartao area-resumo">
        <h4>${esc(l.nome)}</h4>
        <p class="detalhe">${l.minutos} min · ${l.sessoes} ${l.sessoes === 1 ? 'sessão' : 'sessões'}</p>
        ${campoMeta}
        ${l.meta > 0 ? `<div class="barra ${l.pct >= 100 ? 'cheia' : ''}" role="progressbar" aria-label="Meta de ${esc(l.nome)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${l.pct}"><span style="width:${l.pct}%"></span></div>` : ''}
        <p class="progresso-meta">${metaTexto}</p>
      </li>`;
    }).join('') || '<li class="ajuda">Crie uma área no formulário de bloco para acompanhar metas.</li>';
  }

  function salvarMeta(input) {
    const id = input.dataset.meta;
    let meta = Math.round(Number(input.value));
    if (!Number.isFinite(meta) || meta < 0) meta = 0;
    if (meta > 50) meta = 50;
    input.value = meta;
    const area = estado.areas.find((a) => a.id === id);
    if (!area || area.meta === meta) return;
    input.blur();
    mudar((s) => ({ ...s, areas: s.areas.map((a) => (a.id === id ? { ...a, meta } : a)) }));
    avisar(`Meta de ${area.nome}: ${meta === 0 ? 'sem meta' : `${meta} por semana`}.`, 'sucesso');
  }

  function passoMeta(botao) {
    const { areaMeta: id, passo } = botao.dataset;
    mudar((s) => ({ ...s, areas: s.areas.map((a) => (a.id === id ? { ...a, meta: Math.min(50, Math.max(0, a.meta + Number(passo))) } : a)) }));
    const irmaos = $$('[data-passo]').filter((b) => b.dataset.areaMeta === id);
    const mesmo = irmaos.find((b) => b.dataset.passo === passo);
    (mesmo.disabled ? irmaos.find((b) => b !== mesmo) : mesmo).focus();
  }

  // Backup
  function msgBackup(texto) {
    const p = $('#msg-backup');
    p.textContent = texto; p.hidden = false;
  }

  async function copiarBackup() {
    const texto = JSON.stringify(R.paraBackup(estado), null, 2);
    const area = $('#backup');
    area.value = texto;
    try {
      await navigator.clipboard.writeText(texto);
      msgBackup('Dados copiados. Guarde o texto em um lugar seguro.');
    } catch {
      area.select();
      const ok = document.execCommand && document.execCommand('copy');
      msgBackup(ok ? 'Dados copiados. Guarde o texto em um lugar seguro.' : 'O texto está no campo acima. Selecione e copie.');
    }
  }

  function importarBackup() {
    const lido = R.lerBackup($('#backup').value.trim());
    if (!lido.ok) { msgBackup(lido.erro); return; }
    perguntar({
      titulo: 'Importar este backup?',
      texto: 'Ele substitui todos os dados atuais do app. Não dá para desfazer.',
      rotulo: 'Importar',
      acao: () => {
        estado = R.preencherDesde(lido.estado, new Date());
        salvar();
        render();
        $('#backup').value = '';
        msgBackup('Backup importado. Os dados anteriores foram substituídos.');
        avisar('Backup importado.', 'sucesso');
      },
    });
  }

  // ---------- Navegação ----------

  let abasVisitadas = [];

  function irPara(aba, voltando) {
    if (aba === abaAtual) return;
    // Hoje é a raiz: chegar nela limpa o caminho de volta
    if (aba === 'aba-hoje') abasVisitadas = [];
    else if (!voltando) abasVisitadas = [...abasVisitadas.filter((a) => a !== aba && a !== abaAtual), abaAtual];
    abaAtual = aba;
    for (const s of $$('.aba')) {
      const ativa = s.id === aba;
      s.hidden = !ativa;
      s.classList.toggle('ativa', ativa);
      s.classList.remove('entrando');
      if (ativa && !movimentoReduzido()) { void s.offsetWidth; s.classList.add('entrando'); }
    }
    for (const b of $$('.abas-nav button')) {
      const ativa = b.dataset.aba === aba;
      b.classList.toggle('ativa', ativa);
      if (ativa) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    $('#btn-novo').hidden = !['aba-hoje', 'aba-rotina', 'aba-calendario'].includes(aba);
    $('#btn-config').setAttribute('aria-pressed', String(aba === 'aba-config'));
    $('#btn-config').setAttribute('aria-label', aba === 'aba-config' ? 'Fechar configurações' : 'Abrir configurações');
    $('#btn-calendario').setAttribute('aria-label', aba === 'aba-calendario' ? 'Fechar calendário' : 'Abrir calendário');
    $('#conteudo').scrollTop = 0;
  }

  /** Fecha a janela aberta. Retorna false se não havia nenhuma. */
  function fecharCamadaAberta() {
    if (!$('#dialogo').hidden) { fecharDialogo(false); return true; }
    if (!$('#celebracao').hidden) { fecharCelebracao(); return true; }
    if (!$('#janela-bloco').hidden) { fecharJanela(); return true; }
    return false;
  }

  /** Botão voltar do Android (MainActivity). Retorna false quando o app pode ser minimizado. */
  window.aoVoltar = () => {
    if (fecharCamadaAberta()) return true;
    if (abaAtual === 'aba-hoje') return false;
    irPara(abasVisitadas.pop() || 'aba-hoje', true);
    return true;
  };

  // Quando o teclado abre ou fecha, desfaz qualquer deslocamento da página
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => window.scrollTo(0, 0));

  // ---------- Eventos ----------

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button, [data-fechar], [data-cancelar]');
    if (!t) return;
    if (t.matches('.abas-nav button')) irPara(t.dataset.aba);
    else if (t.dataset.status) mudarStatus(t.closest('[data-id]').dataset.id, t.dataset.status);
    else if (t.dataset.desfazer) perguntarDesfazer(t);
    else if (t.dataset.ml) beber(t);
    else if (t.dataset.agua) acaoDaAgua(t.dataset.agua);
    else if (t.id === 'btn-calendario') abrirCalendario();
    else if (t.id === 'btn-config') abrirConfig();
    else if (t.dataset.escolherTema) mudar((s) => ({ ...s, tema: t.dataset.escolherTema }));
    else if (t.dataset.periodo) { anTipo = t.dataset.periodo; anData = hoje(); renderAnalise(hoje()); }
    else if (t.dataset.mover) { anData = R.moverPeriodo(anTipo, anData, Number(t.dataset.mover)); renderAnalise(hoje()); }
    else if (t.dataset.mes) { calMes = R.somarMeses(calMes, Number(t.dataset.mes)); renderCalendario(hoje()); }
    else if (t.dataset.dia) { calDia = t.dataset.dia; renderCalendario(hoje()); $(`[data-dia="${calDia}"]`).focus(); }
    else if (t.dataset.passo) passoMeta(t);
    else if (t.dataset.duracao) { $('#f-duracao').value = t.dataset.duracao; marcarAtalho(); }
    else if (t.dataset.resgatar) aoResgatar(t);
    else if (t.id === 'btn-novo') abrirJanela(null);
    else if (t.dataset.editar) abrirJanela(estado.blocos.find((b) => b.id === t.dataset.editar));
    else if (t.hasAttribute('data-fechar')) fecharJanela();
    else if (t.id === 'btn-excluir-bloco') {
      const id = editandoId;
      const depois = R.excluirBloco(estado, id);
      const perde = xpAtual() - R.xpTotal(depois.blocos, depois.registros, depois.resgates, depois.agua);
      const { titulo } = estado.blocos.find((b) => b.id === id);
      perguntar({
        titulo: `Excluir "${titulo}"?`,
        texto: `${perde > 0 ? `Você perde os ${perde} XP que ganhou com ele. ` : 'O histórico dele também é apagado. '}Não dá para desfazer.`,
        rotulo: 'Excluir',
        acao: () => {
          mudar((s) => R.excluirBloco(s, id));
          fecharJanela();
          avisar('Bloco excluído.');
        },
      });
    } else if (t.dataset.excluirArea) {
      const id = t.dataset.excluirArea;
      const nome = nomeArea(id);
      perguntar({
        titulo: `Excluir a área "${nome}"?`,
        texto: 'Os blocos dela continuam, mas ficam sem área. Você não perde XP.',
        rotulo: 'Excluir',
        acao: () => {
          mudar((s) => R.excluirArea(s, id));
          avisar(`Área "${nome}" excluída. Os blocos dela ficaram sem área.`);
        },
      });
    } else if (t.id === 'btn-copiar') copiarBackup();
    else if (t.id === 'btn-importar') importarBackup();
    else if (t.id === 'cel-continuar') fecharCelebracao();
    else if (t.id === 'dialogo-ok') fecharDialogo(true);
    else if (t.hasAttribute('data-cancelar')) fecharDialogo(false);
  });

  $('#form-bloco').addEventListener('submit', salvarBloco);
  $('#agua').addEventListener('submit', salvarMetaAgua);
  $$('input[name="tipo"]').forEach((r) => r.addEventListener('change', () => {
    limparErros();
    mostrarTipo();
    $(soArea() ? '#f-nova-area' : '#f-titulo').focus();
  }));
  $$('input[name="repete"]').forEach((r) => r.addEventListener('change', mostrarRepeticao));
  $('#f-duracao').addEventListener('input', marcarAtalho);
  $('#f-grupo').addEventListener('change', () => { grupoEscolhido = true; });
  $('#f-nova-area').addEventListener('input', (ev) => { if (!grupoEscolhido) $('#f-grupo').value = R.grupoSugerido(ev.target.value); });
  $('#f-area').addEventListener('change', () => { mostrarNovaArea(); if (!$('#campo-nova-area').hidden) $('#f-nova-area').focus(); });

  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset.renomear) renomearArea(t);
    else if (t.dataset.lembrete) salvarLembrete(t);
    else if (t.dataset.lembreteBloco) salvarLembreteDoBloco(t.dataset.lembreteBloco, { ligado: t.checked });
    else if (t.dataset.horaBloco) salvarLembreteDoBloco(t.dataset.horaBloco, { hora: t.value });
    else if (t.dataset.grupo) {
      const { grupo: id } = t.dataset;
      mudar((s) => ({ ...s, areas: s.areas.map((a) => (a.id === id ? { ...a, grupo: t.value } : a)) }));
      $$('[data-grupo]').find((x) => x.dataset.grupo === id).focus();
    }
    else if (t.dataset.meta) salvarMeta(t);
  });

  document.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (ev.key === 'Enter' && (t.dataset.renomear || t.dataset.meta)) { ev.preventDefault(); t.dispatchEvent(new Event('change', { bubbles: true })); }
    if (ev.key === 'Escape') fecharCamadaAberta();
    // Mantém o foco dentro da janela aberta
    if (ev.key === 'Tab') {
      const camada = !$('#dialogo').hidden ? $('#dialogo') : !$('#celebracao').hidden ? $('#celebracao') : (!$('#janela-bloco').hidden ? $('#janela-bloco .janela') : null);
      if (!camada) return;
      const focaveis = $$('button:not([hidden]), input, select, textarea', camada).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focaveis.length) return;
      const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
      if (ev.shiftKey && document.activeElement === primeiro) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primeiro.focus(); }
    }
  });

  // Troca de dia com o app aberto ou ao voltar do segundo plano
  let ultimoMomento = '';
  const momento = () => `${hoje()} ${JSON.stringify(focoAtual())}`;
  function conferirDia() {
    if (momento() !== ultimoMomento) { ultimoMomento = momento(); render(); }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { conferirDia(); pedirAgendamento(); } // renova os 7 dias
    else if (esperaAgenda) agendarJa(); // não deixa mudança pendente ao sair do app
  });
  setInterval(conferirDia, 60 * 1000);

  $('#l-intervalo').innerHTML = R.INTERVALOS_AGUA.map((m) => `<option value="${m}">A cada ${R.formatarDuracao(m)}</option>`).join('');
  salvar(); // grava o que foi completado ao carregar dados de versões antigas
  conferirDia();
})();
