/*
 * Evolution: regras de negócio puras.
 * Nenhuma função aqui acessa DOM ou localStorage. Datas são strings ISO (AAAA-MM-DD)
 * no fuso do aparelho. Funciona no navegador (window.Rules) e no Node (module.exports).
 */
(function (root) {
  'use strict';

  const XP_POR_NIVEL = 100;
  const BONUS_SEQUENCIA = 0.1;
  const DIAS_PARA_BONUS = 3;

  const FASES = [
    { id: 'rastejante', nome: 'Rastejante', nivelMin: 1, nivelMax: 5 },
    { id: 'ereto', nome: 'Ereto', nivelMin: 6, nivelMax: 15 },
    { id: 'atleta', nome: 'Atleta', nivelMin: 16, nivelMax: 35 },
    { id: 'mestre', nome: 'Mestre', nivelMin: 36, nivelMax: Infinity },
  ];

  const AREAS_PADRAO = [
    { id: 'estudo', nome: 'Estudo', meta: 5, grupo: 'desenvolvimento' },
    { id: 'academia', nome: 'Academia', meta: 3, grupo: 'saude' },
    { id: 'leitura', nome: 'Leitura', meta: 4, grupo: 'desenvolvimento' },
    { id: 'lazer', nome: 'Lazer', meta: 0, grupo: 'lazer' },
    { id: 'outros', nome: 'Outros', meta: 0, grupo: 'outros' },
  ];

  // ---------- Datas ----------

  function pad(n) { return String(n).padStart(2, '0'); }

  function isoDe(data) {
    if (typeof data === 'string') return data;
    return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
  }

  function dataDeIso(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(a, m - 1, d);
  }

  function somarDias(iso, n) {
    const d = dataDeIso(isoDe(iso));
    d.setDate(d.getDate() + n);
    return isoDe(d);
  }

  function diaDaSemana(iso) { return dataDeIso(isoDe(iso)).getDay(); }

  /** Segunda-feira da semana da data, em ISO. */
  function inicioDaSemana(data) {
    const iso = isoDe(data);
    const dia = diaDaSemana(iso); // 0 = domingo
    const recuo = dia === 0 ? 6 : dia - 1;
    return somarDias(iso, -recuo);
  }

  function diasDaSemana(data) {
    const ini = inicioDaSemana(data);
    return Array.from({ length: 7 }, (_, i) => somarDias(ini, i));
  }

  function formatarData(iso) {
    const [a, m, d] = isoDe(iso).split('-');
    return `${d}/${m}/${a}`;
  }

  // ---------- Níveis e fases ----------

  function nivelDeXp(xp) {
    return 1 + Math.floor(Math.max(0, xp) / XP_POR_NIVEL);
  }

  function faseDeNivel(nivel) {
    return FASES.find((f) => nivel >= f.nivelMin && nivel <= f.nivelMax) || FASES[0];
  }

  function progressoDoNivel(xp) {
    const atual = Math.max(0, xp) % XP_POR_NIVEL;
    return { atual, total: XP_POR_NIVEL, falta: XP_POR_NIVEL - atual };
  }

  /** Janela de 7 níveis para o mapa: até dois já vencidos, o atual e os próximos. */
  function trilhaDeNiveis(nivel) {
    const inicio = Math.max(1, nivel - 2);
    return Array.from({ length: 7 }, (_, i) => {
      const n = inicio + i;
      const fase = FASES.find((f) => f.nivelMin === n && n > 1);
      return { nivel: n, estado: n < nivel ? 'passou' : n === nivel ? 'atual' : 'futuro', fase: fase ? fase.nome : null };
    });
  }

  /** Próxima fase e quantos níveis faltam, ou null na última. */
  function proximaFase(nivel) {
    const f = FASES.find((x) => x.nivelMin > nivel);
    return f ? { nome: f.nome, nivel: f.nivelMin, faltam: f.nivelMin - nivel } : null;
  }

  // ---------- Blocos do dia ----------

  function xpDoBloco(bloco) { return Number(bloco.duracao) || 0; }

  /** Bloco com `data` acontece só naquele dia; sem `data`, repete nos `dias` da semana. */
  function blocosDoDia(blocos, data) {
    const iso = isoDe(data);
    const dia = diaDaSemana(iso);
    return blocos
      .filter((b) => (b.data ? b.data === iso : Array.isArray(b.dias) && b.dias.includes(dia)))
      .slice()
      .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo));
  }

  /** Blocos listados na Rotina: os que repetem e os de um dia só que ainda não passaram. */
  function blocosDaRotina(blocos, hoje) {
    return blocos.filter((b) => !b.data || b.data >= isoDe(hoje));
  }

  /**
   * Blocos de uma data com a situação: 'feito', 'perdido' ou 'pendente'.
   * Em dia que já terminou, o que não foi feito é 'perdido'. `desde` é o dia em que o bloco
   * passou a valer: antes disso ele só aparece se tiver registro.
   */
  function blocosNaData(blocos, registros, data, hoje) {
    const iso = isoDe(data);
    const passou = iso < isoDe(hoje);
    const reg = registros[iso] || {};
    const agendados = new Set(blocosDoDia(blocos, iso).filter((b) => !passou || (b.desde && b.desde <= iso)).map((b) => b.id));
    return blocos
      .filter((b) => reg[b.id] || agendados.has(b.id))
      .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo))
      .map((b) => {
        const st = reg[b.id];
        return { bloco: b, situacao: st === 'feito' ? 'feito' : st === 'pulado' || passou ? 'perdido' : 'pendente' };
      });
  }

  /** Cor do dia no calendário: 'tudo', 'parte', 'perdido' ou null (sem blocos, futuro ou ainda em aberto). */
  function situacaoDoDia(blocos, registros, data, hoje) {
    if (isoDe(data) > isoDe(hoje)) return null;
    const lista = blocosNaData(blocos, registros, data, hoje);
    const feitos = lista.filter((x) => x.situacao === 'feito').length;
    if (lista.length === 0) return null;
    if (feitos === lista.length) return 'tudo';
    if (feitos > 0) return 'parte';
    return lista.some((x) => x.situacao === 'pendente') ? null : 'perdido';
  }

  /** Dias de um mês ('AAAA-MM') para a grade que começa na segunda-feira. */
  function mesDoCalendario(mes, blocos, registros, hoje) {
    const [ano, m] = mes.split('-').map(Number);
    const total = new Date(ano, m, 0).getDate();
    return {
      vazios: (new Date(ano, m - 1, 1).getDay() + 6) % 7,
      dias: Array.from({ length: total }, (_, k) => {
        const iso = `${mes}-${pad(k + 1)}`;
        return { iso, dia: k + 1, situacao: situacaoDoDia(blocos, registros, iso, hoje), futuro: iso > isoDe(hoje) };
      }),
    };
  }

  function somarMeses(mes, n) {
    const [ano, m] = mes.split('-').map(Number);
    const d = new Date(ano, m - 1 + n, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }

  // ---------- Água ----------
  // agua = { meta (ml), dias: { 'AAAA-MM-DD': { meta, goles: [ml] } } }. Cada dia guarda a própria meta,
  // para uma mudança de meta não alterar o XP dos dias anteriores.

  const XP_DA_AGUA = 20;
  const META_AGUA = { padrao: 2000, min: 500, max: 6000 };
  const MAX_AGUA_NO_DIA = 10000;

  function aguaDoDia(agua, data) {
    const dia = agua.dias[isoDe(data)];
    const meta = dia ? dia.meta : agua.meta;
    const total = dia ? dia.goles.reduce((t, ml) => t + ml, 0) : 0;
    return { total, meta, pct: Math.min(100, Math.round((total / meta) * 100)), concluida: total >= meta, temRegistro: total > 0 };
  }

  function mudarDiaDeAgua(agua, data, fn) {
    const iso = isoDe(data);
    const dia = fn(agua.dias[iso] || { meta: agua.meta, goles: [] });
    const dias = { ...agua.dias, [iso]: dia };
    if (dia.goles.length === 0) delete dias[iso];
    return { ...agua, dias };
  }

  function beberAgua(agua, data, ml) {
    if (!(ml > 0) || aguaDoDia(agua, data).total + ml > MAX_AGUA_NO_DIA) return agua;
    return mudarDiaDeAgua(agua, data, (d) => ({ ...d, goles: [...d.goles, ml] }));
  }

  function desfazerAgua(agua, data) {
    return mudarDiaDeAgua(agua, data, (d) => ({ ...d, goles: d.goles.slice(0, -1) }));
  }

  /** Aceita ml inteiro entre os limites. Retorna a mensagem de erro ou null. */
  function validarMetaAgua(ml) {
    return Number.isInteger(ml) && ml >= META_AGUA.min && ml <= META_AGUA.max ? null
      : `Use um valor de ${META_AGUA.min} a ${META_AGUA.max} ml.`;
  }

  /** A meta nova vale de hoje em diante. */
  function mudarMetaAgua(agua, data, meta) {
    return mudarDiaDeAgua({ ...agua, meta }, data, (d) => ({ ...d, meta }));
  }

  function xpDaAgua(agua, filtroDatas) {
    if (!agua) return 0;
    return Object.keys(agua.dias).filter((d) => (!filtroDatas || filtroDatas.includes(d)) && aguaDoDia(agua, d).concluida).length * XP_DA_AGUA;
  }

  /** 800 → '800 ml'; 1200 → '1,2 L'. */
  function formatarVolume(ml) {
    return ml > 0 && ml < 1000 ? `${ml} ml` : `${String(Math.round(ml / 10) / 100).replace('.', ',')} L`;
  }

  function aguaInicial() { return { meta: META_AGUA.padrao, dias: {} }; }

  /** Lê a água de um backup; versões antigas não têm esse campo. Retorna null se for inválida. */
  function lerAgua(agua) {
    if (agua === undefined) return aguaInicial();
    const diaOk = ([d, x]) => dataValida(d) && x && !validarMetaAgua(x.meta) && Array.isArray(x.goles) && x.goles.every((ml) => Number.isInteger(ml) && ml > 0);
    const ok = agua && typeof agua === 'object' && !validarMetaAgua(agua.meta) && agua.dias && typeof agua.dias === 'object'
      && Object.entries(agua.dias).every(diaOk);
    return ok ? { meta: agua.meta, dias: agua.dias } : null;
  }

  /** Preenche `desde` nos blocos de versões antigas: o primeiro registro do bloco ou, sem nenhum, hoje. */
  function preencherDesde(estado, hoje) {
    if (estado.blocos.every((b) => b.desde)) return estado;
    const datas = Object.keys(estado.registros).sort();
    return {
      ...estado,
      blocos: estado.blocos.map((b) => (b.desde ? b : { ...b, desde: datas.find((d) => estado.registros[d][b.id]) || isoDe(hoje) })),
    };
  }

  /** `desde` ao salvar uma edição: recomeça hoje se os dias mudaram, senão mantém. */
  function desdeAoEditar(antigo, novo, hoje) {
    const agenda = (b) => JSON.stringify([b.data || '', b.dias]);
    return antigo && antigo.desde && agenda(antigo) === agenda(novo) ? antigo.desde : isoDe(hoje);
  }

  function dataValida(iso) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(iso)) && isoDe(dataDeIso(iso)) === iso;
  }

  function feitosDoDia(blocos, registros, data) {
    const reg = registros[isoDe(data)] || {};
    return blocos.filter((b) => reg[b.id] === 'feito');
  }

  function xpBrutoDoDia(blocos, registros, data) {
    return feitosDoDia(blocos, registros, data).reduce((s, b) => s + xpDoBloco(b), 0);
  }

  function diaAtivo(blocos, registros, data) {
    return feitosDoDia(blocos, registros, data).length > 0;
  }

  /** Dias seguidos com pelo menos um bloco feito, terminando exatamente em `data`. */
  function sequenciaAte(blocos, registros, data) {
    let n = 0;
    let d = isoDe(data);
    while (diaAtivo(blocos, registros, d)) { n++; d = somarDias(d, -1); }
    return n;
  }

  /**
   * Ofensiva atual: se hoje já tem bloco feito, conta a partir de hoje;
   * senão, conta até ontem (a ofensiva ainda pode continuar hoje).
   */
  function ofensiva(blocos, registros, data) {
    const hoje = isoDe(data);
    const hojeFeito = diaAtivo(blocos, registros, hoje);
    const dias = hojeFeito ? sequenciaAte(blocos, registros, hoje) : sequenciaAte(blocos, registros, somarDias(hoje, -1));
    return { dias, hojeFeito };
  }

  function bonusDoDia(blocos, registros, data) {
    const bruto = xpBrutoDoDia(blocos, registros, data);
    if (bruto === 0) return 0;
    return sequenciaAte(blocos, registros, data) >= DIAS_PARA_BONUS ? Math.round(bruto * BONUS_SEQUENCIA) : 0;
  }

  function xpDoDia(blocos, registros, data) {
    return xpBrutoDoDia(blocos, registros, data) + bonusDoDia(blocos, registros, data);
  }

  function xpDeResgates(resgates, filtroDatas) {
    let total = 0;
    for (const [data, porMissao] of Object.entries(resgates || {})) {
      if (filtroDatas && !filtroDatas.includes(data)) continue;
      for (const xp of Object.values(porMissao)) total += Number(xp) || 0;
    }
    return total;
  }

  /** XP acumulado: blocos feitos + bônus de sequência + missões resgatadas. */
  function xpTotal(blocos, registros, resgates, agua) {
    let total = 0;
    for (const data of Object.keys(registros || {})) total += xpDoDia(blocos, registros, data);
    return total + xpDeResgates(resgates) + xpDaAgua(agua);
  }

  /** Alterna o status de um bloco numa data. Tocar no mesmo status limpa. Retorna novo objeto. */
  function alternarStatus(registros, data, blocoId, status) {
    const iso = isoDe(data);
    const novo = { ...registros, [iso]: { ...(registros[iso] || {}) } };
    if (novo[iso][blocoId] === status) delete novo[iso][blocoId];
    else novo[iso][blocoId] = status;
    if (Object.keys(novo[iso]).length === 0) delete novo[iso];
    return novo;
  }

  function minutosDe(hora) { const [h, m] = hora.split(':').map(Number); return h * 60 + m; }

  /** Bloco pendente que merece destaque: o que está em andamento ou o próximo do dia. */
  function blocoEmFoco(blocos, registros, data, agoraMin) {
    const reg = registros[isoDe(data)] || {};
    const b = blocosDoDia(blocos, data).find((x) => !reg[x.id] && minutosDe(x.inicio) + xpDoBloco(x) > agoraMin);
    return b ? { id: b.id, emAndamento: minutosDe(b.inicio) <= agoraMin } : null;
  }

  /** Próxima meia hora cheia, usada como início sugerido (limite 23:30). */
  function proximaMeiaHora(agoraMin) {
    const m = Math.min(23 * 60 + 30, Math.ceil(agoraMin / 30) * 30);
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  }

  // ---------- Metas e resumo ----------

  const SEM_AREA = { id: '', nome: 'Sem área', meta: 0 };

  function progressoDeMetas(areas, blocos, registros, data) {
    const semana = diasDaSemana(data);
    const linhas = areas.map((a) => ({ areaId: a.id, nome: a.nome, meta: Number(a.meta) || 0, sessoes: 0, minutos: 0 }));
    const porId = new Map(linhas.map((l) => [l.areaId, l]));
    let semArea = null;
    for (const dia of semana) {
      for (const b of feitosDoDia(blocos, registros, dia)) {
        let linha = porId.get(b.areaId);
        if (!linha) {
          if (!semArea) semArea = { areaId: '', nome: SEM_AREA.nome, meta: 0, sessoes: 0, minutos: 0 };
          linha = semArea;
        }
        linha.sessoes += 1;
        linha.minutos += xpDoBloco(b);
      }
    }
    if (semArea) linhas.push(semArea);
    for (const l of linhas) l.pct = l.meta > 0 ? Math.min(100, Math.round((l.sessoes / l.meta) * 100)) : 0;
    return linhas;
  }

  function resumoDaSemana(estado, data) {
    const semana = diasDaSemana(data);
    const areas = progressoDeMetas(estado.areas, estado.blocos, estado.registros, data);
    const minutos = areas.reduce((s, l) => s + l.minutos, 0);
    const sessoes = areas.reduce((s, l) => s + l.sessoes, 0);
    const xp = semana.reduce((s, d) => s + xpDoDia(estado.blocos, estado.registros, d), 0)
      + xpDeResgates(estado.resgates, semana) + xpDaAgua(estado.agua, semana);
    return { inicio: semana[0], fim: semana[6], minutos, sessoes, xp, areas };
  }

  // ---------- Missões ----------

  /** Ontem teve blocos agendados e nenhum foi feito. Vira recuperação, nunca penalidade. */
  function falhouOntem(blocos, registros, data) {
    const ontem = somarDias(data, -1);
    // Quem ainda não registrou nada antes de hoje está começando, não falhou.
    if (!Object.keys(registros).some((d) => d < isoDe(data))) return false;
    return blocosDoDia(blocos, ontem).length > 0 && !diaAtivo(blocos, registros, ontem);
  }

  function arredondar5(n) { return Math.max(5, Math.round(n / 5) * 5); }

  function missoesDoDia(blocos, registros, resgates, data) {
    const hoje = isoDe(data);
    const doDia = blocosDoDia(blocos, hoje);
    if (doDia.length === 0) return [];
    const recuperacao = falhouOntem(blocos, registros, hoje);
    const feitos = feitosDoDia(blocos, registros, hoje);
    const jaResgatadas = (resgates && resgates[hoje]) || {};
    const lista = [];

    // 1. Concluir blocos
    let alvoBlocos = Math.min(3, doDia.length);
    if (recuperacao) alvoBlocos = Math.max(1, alvoBlocos - 1);
    lista.push({
      id: 'blocos',
      titulo: alvoBlocos === 1 ? 'Concluir 1 bloco' : `Concluir ${alvoBlocos} blocos`,
      progresso: feitos.length, alvo: alvoBlocos, recompensa: 30,
    });

    // 2. Minutos na área com mais tempo agendado hoje
    const minPorArea = new Map();
    for (const b of doDia) minPorArea.set(b.areaId, (minPorArea.get(b.areaId) || 0) + xpDoBloco(b));
    const [areaAlvo, minAgendados] = [...minPorArea.entries()].sort((a, b) => b[1] - a[1])[0];
    let alvoMin = Math.min(90, minAgendados);
    if (recuperacao) alvoMin = arredondar5(alvoMin / 2);
    const minFeitos = feitos.filter((b) => b.areaId === areaAlvo).reduce((s, b) => s + xpDoBloco(b), 0);
    lista.push({
      id: 'minutos', areaId: areaAlvo,
      titulo: `${alvoMin} min de foco`,
      progresso: minFeitos, alvo: alvoMin, recompensa: 40,
    });

    // 3. Ofensiva
    const ofen = ofensiva(blocos, registros, hoje);
    if (recuperacao || ofen.dias === 0) {
      lista.push({
        id: 'ofensiva', titulo: 'Começar uma nova ofensiva',
        progresso: ofen.hojeFeito ? 1 : 0, alvo: 1, recompensa: 30,
      });
    } else {
      const alvo = Math.max(3, sequenciaAte(blocos, registros, somarDias(hoje, -1)) + 1);
      lista.push({
        id: 'ofensiva', titulo: `Ofensiva de ${alvo} dias`,
        progresso: ofen.dias, alvo, recompensa: 30,
      });
    }

    for (const m of lista) {
      m.recuperacao = recuperacao;
      m.concluida = m.progresso >= m.alvo;
      m.resgatada = Object.prototype.hasOwnProperty.call(jaResgatadas, m.id);
    }
    return lista;
  }

  /** Resgata a missão se estiver concluída e ainda não resgatada. Retorna { resgates, xp }. */
  function resgatarMissao(resgates, data, missao) {
    const hoje = isoDe(data);
    const atual = resgates || {};
    if (!missao || !missao.concluida || (atual[hoje] && missao.id in atual[hoje])) {
      return { resgates: atual, xp: 0 };
    }
    return {
      resgates: { ...atual, [hoje]: { ...(atual[hoje] || {}), [missao.id]: missao.recompensa } },
      xp: missao.recompensa,
    };
  }

  // ---------- Conquistas ----------

  function datasComRegistro(registros) { return Object.keys(registros || {}).sort(); }

  function maiorSequencia(blocos, registros) {
    let maior = 0;
    for (const d of datasComRegistro(registros)) {
      if (!diaAtivo(blocos, registros, d)) continue;
      if (diaAtivo(blocos, registros, somarDias(d, -1))) continue; // não é início de sequência
      let n = 0; let x = d;
      while (diaAtivo(blocos, registros, x)) { n++; x = somarDias(x, 1); }
      maior = Math.max(maior, n);
    }
    return maior;
  }

  function teveDiaCompleto(blocos, registros) {
    return datasComRegistro(registros).some((d) => {
      const doDia = blocosDoDia(blocos, d);
      const reg = registros[d] || {};
      return doDia.length > 0 && doDia.every((b) => reg[b.id] === 'feito');
    });
  }

  function bateuMetaAlgumaSemana(areas, blocos, registros) {
    const semanas = new Set(datasComRegistro(registros).map(inicioDaSemana));
    for (const s of semanas) {
      if (progressoDeMetas(areas, blocos, registros, s).some((l) => l.meta > 0 && l.sessoes >= l.meta)) return true;
    }
    return false;
  }

  function conquistas(estado) {
    const { areas, blocos, registros, resgates } = estado;
    const xp = xpTotal(blocos, registros, resgates, estado.agua);
    const nivel = nivelDeXp(xp);
    const totalFeitos = datasComRegistro(registros).reduce((s, d) => s + feitosDoDia(blocos, registros, d).length, 0);
    const totalMin = datasComRegistro(registros).reduce((s, d) => s + xpBrutoDoDia(blocos, registros, d), 0);
    const seq = maiorSequencia(blocos, registros);
    const missoes = Object.values(resgates || {}).reduce((s, m) => s + Object.keys(m).length, 0);

    const lista = [
      ['primeiro-bloco', 'Primeiro passo', 'Concluir o primeiro bloco', totalFeitos >= 1],
      ['dia-completo', 'Dia completo', 'Concluir todos os blocos de um dia', teveDiaCompleto(blocos, registros)],
      ['ofensiva-3', 'Três em sequência', 'Ter uma ofensiva de 3 dias', seq >= 3],
      ['ofensiva-7', 'Semana firme', 'Ter uma ofensiva de 7 dias', seq >= 7],
      ['meta-semana', 'Meta batida', 'Bater a meta semanal de uma área', bateuMetaAlgumaSemana(areas, blocos, registros)],
      ['horas-10', 'Dez horas de foco', 'Somar 600 minutos de blocos feitos', totalMin >= 600],
      ['missoes-10', 'Caçador de missões', 'Resgatar 10 missões', missoes >= 10],
      ['nivel-5', 'Nível 5', 'Chegar ao nível 5', nivel >= 5],
      ['fase-ereto', 'De pé', 'Chegar à fase Ereto (nível 6)', nivel >= 6],
      ['nivel-10', 'Nível 10', 'Chegar ao nível 10', nivel >= 10],
      ['fase-atleta', 'Em forma', 'Chegar à fase Atleta (nível 16)', nivel >= 16],
      ['fase-mestre', 'Mestre da rotina', 'Chegar à fase Mestre (nível 36)', nivel >= 36],
    ];
    return lista.map(([id, titulo, condicao, desbloqueada]) => ({ id, titulo, condicao, desbloqueada }));
  }

  // ---------- Dicas ----------

  function dicaDoDia(estado, data) {
    const { areas, blocos, registros } = estado;
    const hoje = isoDe(data);
    const candidatas = [];
    if (blocos.length === 0) return 'Cada minuto de um bloco feito vale 1 XP, e o XP faz o personagem evoluir.';

    // Bloco pulado 2 ou mais vezes nesta semana
    const pulos = new Map();
    for (const d of diasDaSemana(hoje)) {
      for (const [id, st] of Object.entries(registros[d] || {})) if (st === 'pulado') pulos.set(id, (pulos.get(id) || 0) + 1);
    }
    for (const [id, n] of pulos) {
      const b = blocos.find((x) => x.id === id);
      if (b && n >= 2) candidatas.push(`Você pulou "${b.titulo}" ${n} vezes nesta semana. Que tal reduzir a duração ou mudar o horário?`);
    }

    // Ofensiva prestes a quebrar
    const ofen = ofensiva(blocos, registros, hoje);
    if (!ofen.hojeFeito && ofen.dias >= 2) {
      candidatas.push(`Sua ofensiva de ${ofen.dias} dias continua se você concluir um bloco hoje.`);
    }

    // Horário com mais conclusões
    const porHora = new Map();
    for (const d of datasComRegistro(registros)) {
      for (const b of feitosDoDia(blocos, registros, d)) {
        const h = b.inicio.slice(0, 2);
        porHora.set(h, (porHora.get(h) || 0) + 1);
      }
    }
    const melhor = [...porHora.entries()].sort((a, b) => b[1] - a[1])[0];
    if (melhor && melhor[1] >= 3) {
      candidatas.push(`Você conclui mais blocos por volta das ${melhor[0]}h. Experimente colocar os blocos mais difíceis nesse horário.`);
    }

    // Meta da semana em andamento
    for (const l of progressoDeMetas(areas, blocos, registros, hoje)) {
      if (l.meta > 0 && l.sessoes < l.meta) {
        const f = l.meta - l.sessoes;
        candidatas.push(`Faltam ${f} ${f === 1 ? 'sessão' : 'sessões'} de ${l.nome} para bater a meta da semana.`);
      }
    }

    if (candidatas.length === 0) {
      if (blocos.length === 0) return 'Cada minuto de um bloco feito vale 1 XP, e o XP faz o personagem evoluir.';
      if (blocosDoDia(blocos, hoje).length === 0) return 'Hoje não tem blocos. Bom dia para descansar ou planejar a semana.';
      return 'Cada bloco feito vale XP igual à duração em minutos. Comece pelo mais curto.';
    }
    // Muda ao concluir um bloco: o índice depende de quantos blocos já foram feitos hoje.
    const indice = feitosDoDia(blocos, registros, hoje).length % candidatas.length;
    return candidatas[indice];
  }

  // ---------- Validações e operações de estado ----------

  function normalizarNome(nome) { return String(nome || '').trim().toLocaleLowerCase('pt-BR'); }

  function validarNomeArea(nome, areas, ignorarId) {
    const n = normalizarNome(nome);
    if (!n) return 'Digite um nome para a área.';
    if (n.length > 30) return 'Use até 30 caracteres.';
    if (areas.some((a) => a.id !== ignorarId && normalizarNome(a.nome) === n)) return 'Já existe uma área com esse nome.';
    return null;
  }

  /** Retorna um objeto { campo: mensagem } com os erros; vazio quando válido. */
  function validarBloco(b, hoje) {
    const erros = {};
    const titulo = String(b.titulo || '').trim();
    if (!titulo) erros.titulo = 'Digite um título.';
    else if (titulo.length > 60) erros.titulo = 'Use até 60 caracteres.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.inicio || ''))) erros.inicio = 'Escolha um horário de início.';
    const dur = Number(b.duracao);
    if (!Number.isInteger(dur) || dur < 5 || dur > 480) erros.duracao = 'A duração vai de 5 a 480 minutos.';
    else if (dur % 5 !== 0) erros.duracao = 'Use múltiplos de 5 minutos.';
    if (b.data !== undefined) {
      if (!dataValida(b.data)) erros.data = 'Escolha uma data.';
      else if (hoje && b.data < isoDe(hoje)) erros.data = 'Escolha hoje ou uma data futura.';
    } else if (!Array.isArray(b.dias) || b.dias.length === 0) erros.dias = 'Marque pelo menos um dia.';
    return erros;
  }

  function excluirArea(estado, areaId) {
    return {
      ...estado,
      areas: estado.areas.filter((a) => a.id !== areaId),
      blocos: estado.blocos.map((b) => (b.areaId === areaId ? { ...b, areaId: '' } : b)),
    };
  }

  function excluirBloco(estado, blocoId) {
    const registros = {};
    for (const [d, reg] of Object.entries(estado.registros)) {
      const resto = { ...reg };
      delete resto[blocoId];
      if (Object.keys(resto).length) registros[d] = resto;
    }
    const novo = { ...estado, blocos: estado.blocos.filter((b) => b.id !== blocoId), registros };
    if (estado.lembretes) {
      const itens = { ...estado.lembretes.blocos.itens };
      delete itens[blocoId];
      novo.lembretes = { ...estado.lembretes, blocos: { ...estado.lembretes.blocos, itens } };
    }
    return novo;
  }

  const lerTema = (tema) => (tema === 'claro' ? 'claro' : 'escuro');

  function estadoInicial() {
    return { areas: AREAS_PADRAO.map((a) => ({ ...a })), blocos: [], registros: {}, resgates: {}, agua: aguaInicial(), lembretes: lembretesPadrao(), tema: 'escuro' };
  }

  function paraBackup(estado) {
    return { versao: 1, areas: estado.areas, blocos: estado.blocos, registros: estado.registros, resgates: estado.resgates || {}, agua: estado.agua || aguaInicial(), lembretes: estado.lembretes || lembretesPadrao(), tema: lerTema(estado.tema) };
  }

  /** Valida um backup (objeto ou texto JSON). Retorna { ok, estado } ou { ok: false, erro }. */
  // ---------- Lembretes ----------
  // lembretes = { blocos: { ligado, itens: { blocoId: { ligado, hora } } }, agua: {...}, noite: {...} }.
  // Um bloco sem item segue o próprio horário de início.

  const DIAS_DE_LEMBRETES = 7;
  const MAX_LEMBRETES = 200; // o Android limita os alarmes por app
  const INTERVALOS_AGUA = [30, 60, 90, 120, 180, 240];
  const horaValida = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h || ''));

  function lembretesPadrao() {
    return {
      blocos: { ligado: false, itens: {} },
      agua: { ligado: false, inicio: '09:00', fim: '21:00', intervalo: 120 },
      noite: { ligado: false, hora: '21:30' },
    };
  }

  function lembreteDoBloco(lembretes, bloco) {
    const item = lembretes.blocos.itens[bloco.id] || {};
    return { ligado: item.ligado !== false, hora: item.hora || bloco.inicio };
  }

  /** Muda o lembrete de um bloco. Escolher o horário de início volta a seguir o bloco. */
  function mudarLembreteDoBloco(lembretes, bloco, mudanca) {
    const item = { ...lembretes.blocos.itens[bloco.id], ...mudanca };
    if (item.hora === bloco.inicio) delete item.hora;
    return { ...lembretes, blocos: { ...lembretes.blocos, itens: { ...lembretes.blocos.itens, [bloco.id]: item } } };
  }

  /** Retorna a mensagem de erro ou null. */
  function validarLembretes(l) {
    if (!horaValida(l.agua.inicio) || !horaValida(l.agua.fim) || !horaValida(l.noite.hora)) return 'Escolha um horário.';
    if (l.agua.fim <= l.agua.inicio) return 'O último aviso de água precisa ser depois do primeiro.';
    return null;
  }

  /** Lê os lembretes de um backup; o que faltar ou for inválido volta ao padrão. */
  function lerLembretes(obj) {
    const p = lembretesPadrao();
    if (!obj || typeof obj !== 'object') return p;
    const { blocos = {}, agua = {}, noite = {} } = obj;
    const itens = {};
    for (const [id, x] of Object.entries((blocos && blocos.itens) || {})) {
      if (!x || typeof x !== 'object') continue;
      itens[id] = { ...(typeof x.ligado === 'boolean' && { ligado: x.ligado }), ...(horaValida(x.hora) && { hora: x.hora }) };
    }
    const lido = {
      blocos: { ligado: Boolean(blocos && blocos.ligado), itens },
      agua: { ...p.agua, ...agua, ligado: Boolean(agua && agua.ligado) },
      noite: { ...p.noite, ...noite, ligado: Boolean(noite && noite.ligado) },
    };
    if (!INTERVALOS_AGUA.includes(lido.agua.intervalo)) lido.agua.intervalo = p.agua.intervalo;
    return validarLembretes(lido) ? { ...p, blocos: lido.blocos } : lido;
  }

  /**
   * Avisos dos próximos 7 dias, a partir de `agora` (Date), em ordem.
   * Não avisa de bloco já marcado, de água com a meta batida nem de dia sem bloco pendente.
   */
  function proximosLembretes(estado, agora) {
    const l = estado.lembretes;
    const hoje = isoDe(agora);
    const avisos = [];
    const incluir = (dia, minutos, titulo, texto) => {
      const quando = dataDeIso(dia);
      quando.setHours(0, minutos, 0, 0);
      if (quando > agora) avisos.push({ quando, titulo, texto });
    };
    for (let i = 0; i < DIAS_DE_LEMBRETES; i++) {
      const dia = somarDias(hoje, i);
      const pendentes = blocosDoDia(estado.blocos, dia).filter((b) => !(estado.registros[dia] || {})[b.id]);
      if (l.blocos.ligado) {
        for (const b of pendentes) {
          const x = lembreteDoBloco(l, b);
          if (x.ligado) incluir(dia, minutosDe(x.hora), b.titulo, `${b.inicio}, ${formatarDuracao(b.duracao)}`);
        }
      }
      const agua = aguaDoDia(estado.agua, dia);
      if (l.agua.ligado && !agua.concluida) {
        const texto = agua.temRegistro ? `Faltam ${formatarVolume(agua.meta - agua.total)} para a meta de hoje.` : `Sua meta de hoje é ${formatarVolume(agua.meta)}.`;
        for (let m = minutosDe(l.agua.inicio); m <= minutosDe(l.agua.fim); m += l.agua.intervalo) incluir(dia, m, 'Hora de beber água', texto);
      }
      if (l.noite.ligado && pendentes.length) incluir(dia, minutosDe(l.noite.hora), 'Ainda há blocos sem marcar', 'Marque o que você fez antes da meia-noite.');
    }
    return avisos.sort((a, b) => a.quando - b.quando).slice(0, MAX_LEMBRETES);
  }

  // ---------- Análise de tempo ----------
  // Cada área tem um grupo; a análise soma os minutos dos blocos feitos por grupo e por área.

  const GRUPOS = [
    { id: 'desenvolvimento', nome: 'Desenvolvimento pessoal' },
    { id: 'lazer', nome: 'Lazer e diversão' },
    { id: 'saude', nome: 'Saúde' },
    { id: 'outros', nome: 'Outros' },
  ];
  const grupoValido = (id) => GRUPOS.some((g) => g.id === id);

  /** Palpite do grupo pelo nome da área; a pessoa pode trocar. */
  function grupoSugerido(nome) {
    const n = String(nome).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/\b(games?|jog\w*|series?|filmes?|cinema|anime\w*|lazer|diversao|passeio|festa)\b/.test(n)) return 'lazer';
    if (/\b(academia|treino\w*|saude|corrida|caminhada|exercicios?|esportes?|sono|medit\w*)\b/.test(n)) return 'saude';
    if (/\b(estud\w*|leitura|livros?|cria\w*|cursos?|idiomas?|ingles|program\w*|desenvolv\w*|projetos?)\b/.test(n)) return 'desenvolvimento';
    return 'outros';
  }

  /** Início e fim da 'semana' (segunda a domingo) ou do 'mes' que contém a data. */
  function periodoDaAnalise(tipo, data) {
    if (tipo === 'semana') {
      const semana = diasDaSemana(data);
      return { inicio: semana[0], fim: semana[6] };
    }
    const mes = isoDe(data).slice(0, 7);
    return { inicio: `${mes}-01`, fim: somarDias(`${somarMeses(mes, 1)}-01`, -1) };
  }

  function moverPeriodo(tipo, data, n) {
    return tipo === 'semana' ? somarDias(data, 7 * n) : `${somarMeses(isoDe(data).slice(0, 7), n)}-01`;
  }

  /** Minutos de blocos feitos no período, por grupo e por área (da maior para a menor). */
  function analiseDeTempo(estado, tipo, data) {
    const { inicio, fim } = periodoDaAnalise(tipo, data);
    const areas = new Map(estado.areas.map((a) => [a.id, a]));
    const porArea = new Map();
    for (const dia of Object.keys(estado.registros).filter((d) => d >= inicio && d <= fim)) {
      for (const b of feitosDoDia(estado.blocos, estado.registros, dia)) {
        const a = areas.get(b.areaId) || { ...SEM_AREA, grupo: 'outros' };
        const linha = porArea.get(a.id) || { areaId: a.id, nome: a.nome, grupo: grupoValido(a.grupo) ? a.grupo : 'outros', minutos: 0 };
        linha.minutos += xpDoBloco(b);
        porArea.set(a.id, linha);
      }
    }
    const linhas = [...porArea.values()].sort((a, b) => b.minutos - a.minutos || a.nome.localeCompare(b.nome));
    const total = linhas.reduce((s, l) => s + l.minutos, 0);
    const pct = (min) => (total ? Math.round((min / total) * 100) : 0);
    return {
      inicio, fim, total,
      grupos: GRUPOS.map((g) => {
        const minutos = linhas.filter((l) => l.grupo === g.id).reduce((s, l) => s + l.minutos, 0);
        return { ...g, minutos, pct: pct(minutos) };
      }),
      areas: linhas.map((l) => ({ ...l, pct: pct(l.minutos) })),
    };
  }

  /** 45 → '45 min'; 60 → '1 h'; 90 → '1 h 30 min'. */
  function formatarDuracao(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? `${h} h` : '', m || !h ? `${m} min` : ''].filter(Boolean).join(' ');
  }

  function lerBackup(entrada) {
    let obj = entrada;
    if (typeof entrada === 'string') {
      try { obj = JSON.parse(entrada); } catch { return { ok: false, erro: 'O texto colado não é um JSON válido.' }; }
    }
    if (!obj || typeof obj !== 'object') return { ok: false, erro: 'Formato de backup não reconhecido.' };
    if (obj.versao !== 1) return { ok: false, erro: 'Este backup não é da versão 1 do Evolution.' };
    if (!Array.isArray(obj.areas) || !Array.isArray(obj.blocos) || typeof obj.registros !== 'object' || obj.registros === null) {
      return { ok: false, erro: 'O backup está incompleto: faltam áreas, blocos ou registros.' };
    }
    const areasOk = obj.areas.every((a) => a && typeof a.id === 'string' && typeof a.nome === 'string');
    const blocosOk = obj.blocos.every((b) => b && typeof b.id === 'string' && Object.keys(validarBloco(b)).length === 0);
    const regOk = Object.entries(obj.registros).every(([d, r]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && r && typeof r === 'object'
      && Object.values(r).every((s) => s === 'feito' || s === 'pulado'));
    const agua = lerAgua(obj.agua);
    if (!areasOk || !blocosOk || !regOk || !agua) return { ok: false, erro: 'O backup tem dados em formato inválido.' };
    return {
      ok: true,
      estado: {
        areas: obj.areas.map((a) => ({ id: a.id, nome: a.nome, meta: Number(a.meta) || 0, grupo: grupoValido(a.grupo) ? a.grupo : grupoSugerido(a.nome) })),
        blocos: obj.blocos.map((b) => ({ ...b, areaId: b.areaId || '' })),
        registros: obj.registros,
        resgates: obj.resgates && typeof obj.resgates === 'object' ? obj.resgates : {},
        agua,
        lembretes: lerLembretes(obj.lembretes),
        tema: lerTema(obj.tema),
      },
    };
  }

  const api = {
    FASES, AREAS_PADRAO, XP_POR_NIVEL, SEM_AREA,
    isoDe, dataDeIso, somarDias, diaDaSemana, inicioDaSemana, diasDaSemana, formatarData,
    nivelDeXp, faseDeNivel, progressoDoNivel, trilhaDeNiveis, proximaFase,
    xpDoBloco, blocosDoDia, blocosDaRotina, blocosNaData, situacaoDoDia, mesDoCalendario, somarMeses, preencherDesde, desdeAoEditar, feitosDoDia, xpDoDia, xpTotal, alternarStatus, blocoEmFoco, proximaMeiaHora,
    sequenciaAte, ofensiva, maiorSequencia,
    progressoDeMetas, resumoDaSemana,
    missoesDoDia, resgatarMissao,
    conquistas, dicaDoDia,
    validarNomeArea, validarBloco, excluirArea, excluirBloco,
    INTERVALOS_AGUA, lembretesPadrao, lembreteDoBloco, mudarLembreteDoBloco, validarLembretes, proximosLembretes,
    GRUPOS, grupoSugerido, analiseDeTempo, moverPeriodo, formatarDuracao,
    XP_DA_AGUA, META_AGUA, aguaInicial, aguaDoDia, beberAgua, desfazerAgua, validarMetaAgua, mudarMetaAgua, formatarVolume,
    estadoInicial, paraBackup, lerBackup,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
