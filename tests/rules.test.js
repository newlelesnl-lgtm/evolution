const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../www/rules.js');

const TODOS = [0, 1, 2, 3, 4, 5, 6];
const b1 = { id: 'b1', titulo: 'Estudar', areaId: 'estudo', inicio: '08:00', duracao: 60, dias: TODOS };
const b2 = { id: 'b2', titulo: 'Academia', areaId: 'academia', inicio: '18:00', duracao: 45, dias: TODOS };
const areas = [{ id: 'estudo', nome: 'Estudo', meta: 2, grupo: 'desenvolvimento' }, { id: 'academia', nome: 'Academia', meta: 0, grupo: 'saude' }];

test('nível nos limites das faixas', () => {
  assert.equal(R.nivelDeXp(0), 1);
  assert.equal(R.nivelDeXp(99), 1);
  assert.equal(R.nivelDeXp(100), 2);
  assert.equal(R.nivelDeXp(420), 5);
  assert.equal(R.nivelDeXp(499), 5);
  assert.equal(R.nivelDeXp(500), 6);
});

test('fases pelas faixas de nível e de XP da seção 6A', () => {
  const fase = (xp) => R.faseDeNivel(R.nivelDeXp(xp)).nome;
  assert.equal(fase(0), 'Rastejante');
  assert.equal(fase(499), 'Rastejante');
  assert.equal(fase(500), 'Ereto');
  assert.equal(fase(1499), 'Ereto');
  assert.equal(fase(1500), 'Atleta');
  assert.equal(fase(3499), 'Atleta');
  assert.equal(fase(3500), 'Mestre');
});

test('semana começa na segunda-feira', () => {
  assert.equal(R.inicioDaSemana('2026-12-28'), '2026-12-28'); // segunda
  assert.equal(R.inicioDaSemana('2026-12-31'), '2026-12-28'); // quinta
  assert.equal(R.inicioDaSemana('2027-01-03'), '2026-12-28'); // domingo
  assert.equal(R.inicioDaSemana('2027-01-04'), '2027-01-04'); // segunda seguinte
});

test('XP do bloco é a duração; desmarcar remove o XP', () => {
  assert.equal(R.xpDoBloco(b1), 60);
  let reg = R.alternarStatus({}, '2026-12-28', 'b1', 'feito');
  assert.equal(R.xpTotal([b1], reg), 60);
  reg = R.alternarStatus(reg, '2026-12-28', 'b1', 'feito');
  assert.equal(R.xpTotal([b1], reg), 0);
  assert.deepEqual(reg, {});
});

test('pulado não dá XP e troca de status funciona', () => {
  let reg = R.alternarStatus({}, '2026-12-28', 'b1', 'pulado');
  assert.equal(R.xpTotal([b1], reg), 0);
  reg = R.alternarStatus(reg, '2026-12-28', 'b1', 'feito');
  assert.equal(reg['2026-12-28'].b1, 'feito');
});

test('bônus de sequência só a partir do 3º dia seguido', () => {
  const reg = {
    '2026-12-26': { b1: 'feito' },
    '2026-12-27': { b1: 'feito' },
    '2026-12-28': { b1: 'feito' },
  };
  assert.equal(R.xpDoDia([b1], reg, '2026-12-26'), 60);
  assert.equal(R.xpDoDia([b1], reg, '2026-12-27'), 60);
  assert.equal(R.xpDoDia([b1], reg, '2026-12-28'), 66);
  assert.equal(R.xpTotal([b1], reg), 186);
  // Um dia sem bloco feito quebra a sequência
  const quebrada = { '2026-12-25': { b1: 'feito' }, '2026-12-26': { b1: 'feito' }, '2026-12-28': { b1: 'feito' } };
  assert.equal(R.xpDoDia([b1], quebrada, '2026-12-28'), 60);
});

test('missão só dá recompensa uma vez', () => {
  const hoje = '2026-12-28';
  const reg = { '2026-12-27': { b1: 'feito' }, [hoje]: { b1: 'feito', b2: 'feito' } };
  const missoes = R.missoesDoDia([b1, b2], reg, {}, hoje);
  const m = missoes.find((x) => x.id === 'blocos');
  assert.equal(m.alvo, 2);
  assert.equal(m.concluida, true);
  const r1 = R.resgatarMissao({}, hoje, m);
  assert.equal(r1.xp, 30);
  const m2 = R.missoesDoDia([b1, b2], reg, r1.resgates, hoje).find((x) => x.id === 'blocos');
  assert.equal(m2.resgatada, true);
  const r2 = R.resgatarMissao(r1.resgates, hoje, m2);
  assert.equal(r2.xp, 0);
  assert.equal(R.xpTotal([b1, b2], reg, r2.resgates), 60 + 105 + 30);
});

test('missão não concluída não pode ser resgatada', () => {
  const hoje = '2026-12-28';
  const m = R.missoesDoDia([b1, b2], {}, {}, hoje).find((x) => x.id === 'blocos');
  assert.equal(m.concluida, false);
  assert.equal(R.resgatarMissao({}, hoje, m).xp, 0);
});

test('falha ontem vira missão mais leve, sem perder XP', () => {
  const b3 = { ...b1, id: 'b3', titulo: 'Ler', inicio: '21:00' };
  const blocos = [b1, b2, b3];
  const normal = R.missoesDoDia(blocos, { '2026-12-27': { b1: 'feito' } }, {}, '2026-12-28');
  const leve = R.missoesDoDia(blocos, { '2026-12-25': { b1: 'feito' } }, {}, '2026-12-28');
  const primeiroDia = R.missoesDoDia(blocos, {}, {}, '2026-12-28');
  assert.equal(primeiroDia[0].recuperacao, false);
  assert.equal(primeiroDia[0].alvo, 3);
  assert.equal(normal[0].alvo, 3);
  assert.equal(leve[0].alvo, 2);
  assert.ok(leve[1].alvo < normal[1].alvo);
  assert.equal(leve[0].recuperacao, true);
});

test('metas e resumo contam só segunda a domingo da semana atual', () => {
  const reg = {
    '2026-12-27': { b1: 'feito' }, // domingo da semana anterior
    '2026-12-28': { b1: 'feito', b2: 'feito' },
    '2026-12-30': { b1: 'feito' },
    '2027-01-03': { b1: 'feito' },
  };
  const linhas = R.progressoDeMetas(areas, [b1, b2], reg, '2026-12-31');
  const estudo = linhas.find((l) => l.areaId === 'estudo');
  assert.equal(estudo.sessoes, 3);
  assert.equal(estudo.minutos, 180);
  assert.equal(estudo.pct, 100); // 3 de 2, barra limitada a 100%
  const resumo = R.resumoDaSemana({ areas, blocos: [b1, b2], registros: reg, resgates: {} }, '2026-12-31');
  assert.equal(resumo.minutos, 225);
});

test('bloco aparece só nos dias marcados, em ordem de horário', () => {
  const seg = { ...b1, id: 's', inicio: '09:00', dias: [1] };
  const cedo = { ...b1, id: 'c', inicio: '06:30', dias: [1, 2] };
  assert.deepEqual(R.blocosDoDia([seg, cedo], '2026-12-28').map((b) => b.id), ['c', 's']);
  assert.deepEqual(R.blocosDoDia([seg, cedo], '2026-12-29').map((b) => b.id), ['c']);
  assert.deepEqual(R.blocosDoDia([seg, cedo], '2026-12-30'), []);
});

test('excluir área deixa blocos sem área e mantém registros', () => {
  const estado = { areas, blocos: [b1], registros: { '2026-12-28': { b1: 'feito' } }, resgates: {} };
  const novo = R.excluirArea(estado, 'estudo');
  assert.equal(novo.blocos[0].areaId, '');
  assert.deepEqual(novo.registros, estado.registros);
  const linhas = R.progressoDeMetas(novo.areas, novo.blocos, novo.registros, '2026-12-28');
  assert.equal(linhas.at(-1).nome, 'Sem área');
  assert.equal(linhas.at(-1).minutos, 60);
});

test('excluir bloco remove seus registros', () => {
  const estado = { areas, blocos: [b1, b2], registros: { '2026-12-28': { b1: 'feito', b2: 'pulado' } }, resgates: {} };
  const novo = R.excluirBloco(estado, 'b1');
  assert.deepEqual(novo.registros, { '2026-12-28': { b2: 'pulado' } });
  assert.equal(novo.blocos.length, 1);
});

test('validações de bloco e área', () => {
  assert.deepEqual(R.validarBloco(b1), {});
  const e = R.validarBloco({ titulo: ' ', inicio: '', duracao: 3, dias: [] });
  assert.ok(e.titulo && e.inicio && e.duracao && e.dias);
  assert.ok(R.validarBloco({ ...b1, titulo: 'x'.repeat(61) }).titulo);
  assert.ok(R.validarBloco({ ...b1, duracao: 485 }).duracao);
  assert.ok(R.validarBloco({ ...b1, duracao: 32 }).duracao);
  assert.equal(R.validarNomeArea('ESTUDO', areas), 'Já existe uma área com esse nome.');
  assert.equal(R.validarNomeArea('Estudo', areas, 'estudo'), null);
  assert.equal(R.validarNomeArea('Música', areas), null);
});

test('backup com versao 1 reproduz o estado', () => {
  const estado = { areas, blocos: [b1], registros: { '2026-12-28': { b1: 'feito' } }, resgates: { '2026-12-28': { blocos: 30 } }, agua: { meta: 2500, dias: { '2026-12-28': { meta: 2000, goles: [500, 300] } } }, lembretes: { ...R.lembretesPadrao(), blocos: { ligado: true, itens: { b1: { ligado: false, hora: '07:30' } } } }, tema: 'claro' };
  const texto = JSON.stringify(R.paraBackup(estado));
  assert.equal(JSON.parse(texto).versao, 1);
  const lido = R.lerBackup(texto);
  assert.equal(lido.ok, true);
  assert.deepEqual(lido.estado, estado);
  assert.equal(R.lerBackup('não é json').ok, false);
  assert.equal(R.lerBackup({ versao: 2, areas: [], blocos: [], registros: {} }).ok, false);
  assert.equal(R.lerBackup({ versao: 1, areas: [], blocos: [{ id: 'x' }], registros: {} }).ok, false);
});

test('conquistas desbloqueiam conforme a condição', () => {
  const vazio = R.conquistas({ areas, blocos: [b1], registros: {}, resgates: {} });
  assert.ok(vazio.every((c) => !c.desbloqueada));
  const reg = { '2026-12-26': { b1: 'feito' }, '2026-12-27': { b1: 'feito' }, '2026-12-28': { b1: 'feito' } };
  const c = Object.fromEntries(R.conquistas({ areas, blocos: [b1], registros: reg, resgates: {} }).map((x) => [x.id, x.desbloqueada]));
  assert.equal(c['primeiro-bloco'], true);
  assert.equal(c['dia-completo'], true);
  assert.equal(c['ofensiva-3'], true);
  assert.equal(c['ofensiva-7'], false);
  assert.equal(c['meta-semana'], true); // 26 e 27 somam 2 sessões de Estudo na semana anterior (meta 2)
});

test('dica muda ao concluir um bloco e usa só dados do app', () => {
  const estado = {
    areas, blocos: [b1, b2],
    registros: { '2026-12-28': { b2: 'pulado' }, '2026-12-29': { b2: 'pulado' } },
    resgates: {},
  };
  const antes = R.dicaDoDia(estado, '2026-12-30');
  const depois = R.dicaDoDia({ ...estado, registros: R.alternarStatus(estado.registros, '2026-12-30', 'b1', 'feito') }, '2026-12-30');
  assert.notEqual(antes, depois);
  assert.match(antes + depois, /Academia/);
});

test('ofensiva conta até ontem se hoje ainda não tem bloco feito', () => {
  const reg = { '2026-12-26': { b1: 'feito' }, '2026-12-27': { b1: 'feito' } };
  assert.deepEqual(R.ofensiva([b1], reg, '2026-12-28'), { dias: 2, hojeFeito: false });
  assert.deepEqual(R.ofensiva([b1], { ...reg, '2026-12-28': { b1: 'feito' } }, '2026-12-28'), { dias: 3, hojeFeito: true });
});

test('bloco em foco: em andamento, próximo ou nenhum', () => {
  const d = '2026-12-28';
  assert.deepEqual(R.blocoEmFoco([b1, b2], {}, d, 8 * 60 + 30), { id: 'b1', emAndamento: true });
  assert.deepEqual(R.blocoEmFoco([b1, b2], {}, d, 9 * 60), { id: 'b2', emAndamento: false });
  assert.deepEqual(R.blocoEmFoco([b1, b2], { [d]: { b1: 'feito' } }, d, 8 * 60), { id: 'b2', emAndamento: false });
  assert.equal(R.blocoEmFoco([b1, b2], {}, d, 22 * 60), null);
});

test('início sugerido é a próxima meia hora', () => {
  assert.equal(R.proximaMeiaHora(8 * 60 + 1), '08:30');
  assert.equal(R.proximaMeiaHora(8 * 60 + 30), '08:30');
  assert.equal(R.proximaMeiaHora(23 * 60 + 50), '23:30');
});

const unico = { id: 'u', titulo: 'Criar app', areaId: 'estudo', inicio: '20:00', duracao: 60, dias: [], data: '2026-12-28' };

test('bloco de um dia só aparece apenas na data, vale XP e sai da rotina depois', () => {
  assert.deepEqual(R.blocosDoDia([unico], '2026-12-28').map((b) => b.id), ['u']);
  assert.deepEqual(R.blocosDoDia([unico], '2027-01-04'), []); // segunda seguinte
  assert.equal(R.blocosDaRotina([unico, b1], '2026-12-28').length, 2);
  assert.deepEqual(R.blocosDaRotina([unico, b1], '2026-12-29').map((b) => b.id), ['b1']);
  const reg = { '2026-12-28': { u: 'feito' } };
  assert.equal(R.xpTotal([unico], reg), 60); // continua valendo depois que a data passa
  assert.equal(R.progressoDeMetas(areas, [unico], reg, '2026-12-30')[0].sessoes, 1);
});

test('validação e backup do bloco de um dia só', () => {
  assert.deepEqual(R.validarBloco(unico, '2026-12-28'), {});
  assert.ok(R.validarBloco(unico, '2026-12-29').data);
  assert.ok(R.validarBloco({ ...unico, data: '' }).data);
  assert.ok(R.validarBloco({ ...unico, data: '2026-02-31' }).data);
  const estado = { areas, blocos: [unico], registros: { '2026-12-28': { u: 'feito' } }, resgates: {}, agua: R.aguaInicial(), lembretes: R.lembretesPadrao(), tema: 'escuro' };
  assert.deepEqual(R.lerBackup(JSON.stringify(R.paraBackup(estado))).estado, estado);
});

test('mapa de níveis avança de um em um e aponta a próxima fase', () => {
  const niveis = (n) => R.trilhaDeNiveis(n).map((x) => x.nivel);
  assert.deepEqual(niveis(1), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(niveis(3), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(niveis(4), [2, 3, 4, 5, 6, 7, 8]);
  const t = R.trilhaDeNiveis(4);
  assert.deepEqual(t.filter((x) => x.estado === 'atual').map((x) => x.nivel), [4]);
  assert.equal(t.find((x) => x.nivel === 6).fase, 'Ereto');
  assert.deepEqual(R.proximaFase(5), { nome: 'Ereto', nivel: 6, faltam: 1 });
  assert.equal(R.proximaFase(6).nome, 'Atleta');
  assert.equal(R.proximaFase(40), null);
});

test('dia que terminou: feito fica concluído; pulado ou sem marcar fica perdido', () => {
  const base = { titulo: 'X', areaId: 'estudo', inicio: '08:00', duracao: 30, dias: [1], desde: '2026-12-21' };
  const bs = [{ ...base, id: 'f' }, { ...base, id: 'p' }, { ...base, id: 'n' }, { ...base, id: 'novo', desde: '2026-12-29' }];
  const reg = { '2026-12-28': { f: 'feito', p: 'pulado' } };
  const r = R.blocosNaData(bs, reg, '2026-12-28', '2026-12-29').map((x) => [x.bloco.id, x.situacao]);
  assert.deepEqual(r, [['f', 'feito'], ['p', 'perdido'], ['n', 'perdido']]); // criado depois não conta
  assert.equal(R.xpTotal(bs, reg), 30); // perder não tira XP
});

test('desde: preenchido em dados antigos e reiniciado só quando os dias mudam', () => {
  const b = { id: 'x', titulo: 'X', areaId: '', inicio: '08:00', duracao: 30, dias: [1, 2] };
  const e = R.preencherDesde({ areas: [], blocos: [b, { ...b, id: 'y' }], registros: { '2026-12-22': { x: 'feito' } }, resgates: {} }, '2026-12-28');
  assert.deepEqual(e.blocos.map((k) => k.desde), ['2026-12-22', '2026-12-28']);
  assert.equal(R.preencherDesde(e, '2026-12-30'), e);
  const antigo = e.blocos[0];
  assert.equal(R.desdeAoEditar(antigo, { ...b, titulo: 'Outro' }, '2026-12-29'), '2026-12-22');
  assert.equal(R.desdeAoEditar(antigo, { ...b, dias: [3] }, '2026-12-29'), '2026-12-29');
  assert.equal(R.desdeAoEditar(null, b, '2026-12-29'), '2026-12-29');
});

test('água: soma, meta, XP uma vez por dia e desfazer', () => {
  const d = '2026-12-28';
  let a = R.aguaInicial();
  assert.deepEqual([R.aguaDoDia(a, d).total, R.aguaDoDia(a, d).meta], [0, 2000]);
  for (const ml of [500, 500, 500, 300]) a = R.beberAgua(a, d, ml);
  assert.equal(R.xpTotal([], {}, {}, a), 0);
  a = R.beberAgua(a, d, 200);
  assert.equal(R.aguaDoDia(a, d).concluida, true);
  a = R.beberAgua(a, d, 500);
  assert.equal(R.xpTotal([], {}, {}, a), 20); // passar da meta não dá mais XP
  a = R.desfazerAgua(R.desfazerAgua(a, d), d);
  assert.equal(R.xpTotal([], {}, {}, a), 0);
  assert.equal(R.aguaDoDia(a, '2026-12-29').total, 0); // zera no dia seguinte
  assert.deepEqual(R.desfazerAgua(R.aguaInicial(), d), R.aguaInicial());
});

test('água: mudar a meta não altera os dias anteriores; limites e formato', () => {
  let a = R.beberAgua({ meta: 1000, dias: {} }, '2026-12-27', 1000);
  a = R.mudarMetaAgua(a, '2026-12-28', 3000);
  assert.equal(R.xpTotal([], {}, {}, a), 20);
  assert.equal(R.aguaDoDia(a, '2026-12-28').meta, 3000);
  assert.equal(R.validarMetaAgua(2000), null);
  for (const ruim of [0, 499, 6001, 1.5, NaN]) assert.ok(R.validarMetaAgua(ruim));
  assert.deepEqual([0, 800, 1000, 1200, 2050].map(R.formatarVolume), ['0 L', '800 ml', '1 L', '1,2 L', '2,05 L']);
  const cheio = { meta: 2000, dias: { '2026-12-28': { meta: 2000, goles: [10000] } } };
  assert.equal(R.beberAgua(cheio, '2026-12-28', 200), cheio);
});

test('backup antigo sem água é aceito; água inválida é recusada', () => {
  const base = { versao: 1, areas: [], blocos: [], registros: {} };
  assert.deepEqual(R.lerBackup(base).estado.agua, R.aguaInicial());
  assert.equal(R.lerBackup({ ...base, agua: { meta: 'x', dias: {} } }).ok, false);
  assert.equal(R.lerBackup({ ...base, agua: { meta: 2000, dias: { '2026-12-28': { meta: 2000, goles: [-5] } } } }).ok, false);
});

test('calendário: cor de cada dia, grade e troca de mês', () => {
  const b = (id) => ({ id, titulo: id, areaId: '', inicio: '08:00', duracao: 30, dias: [0, 1, 2, 3, 4, 5, 6], desde: '2026-12-24' });
  const bs = [b('a'), b('b')];
  const reg = { '2026-12-24': { a: 'feito', b: 'feito' }, '2026-12-25': { a: 'feito' }, '2026-12-28': { a: 'pulado' } };
  const cor = (d) => R.situacaoDoDia(bs, reg, d, '2026-12-28');
  assert.deepEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-28', '2026-12-29'].map(cor),
    [null, 'tudo', 'parte', 'perdido', null, null]);
  assert.equal(R.situacaoDoDia(bs, { '2026-12-28': { a: 'pulado', b: 'pulado' } }, '2026-12-28', '2026-12-28'), 'perdido');
  // registro continua aparecendo se o bloco mudou de dia depois
  assert.equal(R.situacaoDoDia([{ ...bs[0], dias: [], data: '2026-12-28' }], reg, '2026-12-24', '2026-12-28'), 'tudo');
  const m = R.mesDoCalendario('2026-12', bs, reg, '2026-12-28');
  assert.deepEqual([m.vazios, m.dias.length, m.dias[28].futuro], [1, 31, true]);
  assert.deepEqual([R.somarMeses('2026-12', 1), R.somarMeses('2026-01', -1)], ['2027-01', '2025-12']);
});

test('análise: soma só blocos feitos, por grupo e área, na semana e no mês', () => {
  const as = [{ id: 'e', nome: 'Estudo', meta: 0, grupo: 'desenvolvimento' }, { id: 'g', nome: 'Games', meta: 0, grupo: 'lazer' }, { id: 's', nome: 'Séries', meta: 0, grupo: 'lazer' }];
  const b = (id, areaId, duracao) => ({ id, titulo: id, areaId, inicio: '08:00', duracao, dias: [1] });
  const e = {
    areas: as, blocos: [b('x', 'e', 60), b('y', 'g', 90), b('z', 's', 30), b('w', 'apagada', 20)],
    registros: { '2026-12-01': { x: 'feito' }, '2026-12-28': { x: 'feito', y: 'feito', z: 'pulado' }, '2027-01-03': { z: 'feito', w: 'feito' }, '2027-01-04': { x: 'feito' } },
  };
  const sem = R.analiseDeTempo(e, 'semana', '2026-12-29');
  assert.deepEqual([sem.inicio, sem.fim, sem.total], ['2026-12-28', '2027-01-03', 200]);
  assert.deepEqual(sem.grupos.map((g) => [g.id, g.minutos, g.pct]), [['desenvolvimento', 60, 30], ['lazer', 120, 60], ['saude', 0, 0], ['outros', 20, 10]]);
  assert.deepEqual(sem.areas.map((a) => a.nome), ['Games', 'Estudo', 'Séries', 'Sem área']);
  const mes = R.analiseDeTempo(e, 'mes', '2026-12-29');
  assert.deepEqual([mes.inicio, mes.fim, mes.total], ['2026-12-01', '2026-12-31', 210]);
  assert.equal(R.analiseDeTempo(e, 'mes', '2026-10-10').total, 0);
  assert.deepEqual([R.moverPeriodo('semana', '2026-12-29', -1), R.moverPeriodo('mes', '2026-12-31', -1)], ['2026-12-22', '2026-11-01']);
  assert.deepEqual([0, 45, 60, 90].map(R.formatarDuracao), ['0 min', '45 min', '1 h', '1 h 30 min']);
});

test('grupo da área: sugerido pelo nome e preenchido em dados antigos', () => {
  assert.deepEqual(['Games', 'Séries e filmes', 'Criação', 'Estudo', 'Academia', 'Mercado'].map(R.grupoSugerido),
    ['lazer', 'lazer', 'desenvolvimento', 'desenvolvimento', 'saude', 'outros']);
  const lido = R.lerBackup({ versao: 1, areas: [{ id: 'l', nome: 'Lazer', meta: 0 }, { id: 'm', nome: 'Lazer', meta: 0, grupo: 'outros' }], blocos: [], registros: {} });
  assert.deepEqual(lido.estado.areas.map((a) => a.grupo), ['lazer', 'outros']);
});

test('lembretes: horário de cada bloco, água por intervalo e aviso da noite', () => {
  const bi = { id: 'bi', titulo: 'Estudar BI', areaId: '', inicio: '20:00', duracao: 60, dias: [1, 2] };
  const livro = { id: 'lv', titulo: 'Ler livro', areaId: '', inicio: '10:00', duracao: 30, dias: [1] };
  const l = R.lembretesPadrao();
  let e = { ...R.estadoInicial(), blocos: [bi, livro], lembretes: l };
  const agora = new Date(2026, 11, 28, 8, 0); // segunda
  const ver = (x, quando = agora) => R.proximosLembretes(x, quando).map((a) => `${R.isoDe(a.quando).slice(8)} ${a.quando.getHours()}:${String(a.quando.getMinutes()).padStart(2, '0')} ${a.titulo}`);
  assert.deepEqual(ver(e), []); // tudo começa desligado

  e = { ...e, lembretes: R.mudarLembreteDoBloco({ ...l, blocos: { ligado: true, itens: {} } }, livro, { hora: '09:00' }) };
  assert.deepEqual(ver(e), ['28 9:00 Ler livro', '28 20:00 Estudar BI', '29 20:00 Estudar BI']);
  assert.deepEqual(ver(e, new Date(2026, 11, 28, 20, 0)), ['29 20:00 Estudar BI']); // horário que já passou não avisa
  assert.deepEqual(ver({ ...e, registros: { '2026-12-28': { bi: 'feito', lv: 'pulado' } } }), ['29 20:00 Estudar BI']);
  assert.deepEqual(ver({ ...e, lembretes: R.mudarLembreteDoBloco(e.lembretes, bi, { ligado: false }) }), ['28 9:00 Ler livro']);
  const voltou = R.mudarLembreteDoBloco(e.lembretes, livro, { hora: '10:00' });
  assert.equal(R.lembreteDoBloco(voltou, { ...livro, inicio: '11:00' }).hora, '11:00'); // volta a seguir o bloco
  assert.deepEqual(R.excluirBloco(e, 'lv').lembretes.blocos.itens, {});

  const agua = { ...e, blocos: [], lembretes: { ...l, agua: { ...l.agua, ligado: true } } };
  assert.equal(ver(agua).length, 7 * 7); // 9h às 21h, de 2 em 2 horas, por 7 dias
  assert.equal(ver({ ...agua, agua: R.beberAgua(agua.agua, '2026-12-28', 2000) }).length, 6 * 7);
  assert.match(R.proximosLembretes({ ...agua, agua: R.beberAgua(agua.agua, '2026-12-28', 500) }, agora)[0].texto, /Faltam 1,5 L/);

  const noite = { ...e, lembretes: { ...l, noite: { ligado: true, hora: '21:30' } } };
  assert.deepEqual(ver(noite).map((x) => x.slice(0, 8)), ['28 21:30', '29 21:30']); // só dias com bloco
});

test('lembretes: validação, limite e dados antigos', () => {
  const l = R.lembretesPadrao();
  assert.equal(R.validarLembretes(l), null);
  assert.ok(R.validarLembretes({ ...l, agua: { ...l.agua, fim: '08:00' } }));
  assert.ok(R.validarLembretes({ ...l, noite: { ...l.noite, hora: '' } }));
  const base = { versao: 1, areas: [], blocos: [], registros: {} };
  assert.deepEqual(R.lerBackup(base).estado.lembretes, l);
  assert.equal(R.lerBackup({ ...base, tema: 'x' }).estado.tema, 'escuro');
  assert.deepEqual(R.lerBackup({ ...base, lembretes: { agua: { ligado: true, intervalo: 1 }, noite: null, blocos: null } }).estado.lembretes, { ...l, agua: { ...l.agua, ligado: true } });
  const muitos = { ...R.estadoInicial(), lembretes: { ...l, agua: { ligado: true, inicio: '00:00', fim: '23:59', intervalo: 30 } } };
  assert.equal(R.proximosLembretes(muitos, new Date(2026, 11, 28, 0, 0)).length, 200);
});
