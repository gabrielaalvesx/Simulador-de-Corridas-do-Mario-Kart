import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ranking } from '../src/campeonato.js';
import { progresso } from '../src/terminal.js';

function ambiente(t) {
  const pasta = mkdtempSync(join(tmpdir(), 'kart-'));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  return {
    arquivo: join(pasta, 'historico.json'),
    executar(input, status = 0) {
      const r = spawnSync(process.execPath, ['src/index.js'], {
        input, encoding: 'utf8', timeout: 5000, env: { ...process.env, KART_DADOS: pasta }
      });
      assert.equal(r.status, status, r.stderr);
      return r.stdout + r.stderr;
    }
  };
}

// Guardar o Turbo mantém os comandos previsíveis, mesmo com rivais aleatórios.
const volta = 'n\na\nn\nd\nn\nt\nn\nd\nn\na\n';
const avulsa = '1\n2\n1\n1\n1\n' + volta + 'q\n';

test('Terminal rejeita entrada inválida e completa uma volta', t => {
  const { executar } = ambiente(t);
  const texto = executar('x\n' + avulsa);
  assert.match(texto, /opções disponíveis/);
  assert.match(texto, /BANDEIRADA/);
  assert.match(texto, /100%/);
  assert.match(texto, /\[3\]  \[2\]  \[1\]   VAI!/);
});

test('Copa completa, corrida avulsa e ranking após reiniciar', t => {
  const { executar, arquivo } = ambiente(t);
  const texto = executar('2\n3\n1\n2\n' + [volta, volta, volta].join('\n') + 'q\n');
  assert.match(texto, /Título da Copa/);
  executar(avulsa);
  const provas = JSON.parse(readFileSync(arquivo, 'utf8'));
  assert.equal(provas.length, 4);
  assert.deepEqual(provas.slice(0, 3).map(p => p.etapa), [1, 2, 3]);
  assert.equal(new Set(provas.map(p => p.copa)).size, 2);
  assert.equal(ranking(provas).reduce((s, p) => s + p.pontos, 0), 100);
  const consulta = executar('3\n4\nq\n');
  assert.match(consulta, /RANKING GERAL/);
  assert.match(consulta, /Copa • etapa 3/);
  assert.match(consulta, /Avulsa/);
  assert.match(consulta, /Lucky em/);
});

test('Arquivo inválido é preservado', t => {
  const { executar, arquivo } = ambiente(t);
  writeFileSync(arquivo, '{');
  assert.match(executar(avulsa, 1), /Resultado não salvo/);
  assert.equal(readFileSync(arquivo, 'utf8'), '{');
});

test('Barra interpola o tempo dentro do trecho', () => {
  assert.equal(progresso({ parciais: [20, 40] }, 30, 5), 0.3);
});

test('Desempate por menor tempo quando pontos e vitórias são iguais', () => {
  const prova = (a, b) => ({ chegada: [
    { nome: a, tempo: 12, pontos: 10 }, { nome: b, tempo: b === 'Bia' ? 13 : 16, pontos: 7 }
  ] });
  assert.equal(ranking([prova('Lia', 'Bia'), prova('Bia', 'Lia')])[0].nome, 'Bia');
});

test('Copa retoma no trecho correto e depois na etapa seguinte', t => {
  const { executar, arquivo } = ambiente(t);
  executar('5\n1\nGabriela\n2\n3\n1\n3\nn\nt\nq\n');
  const segundo = executar('2\ns\n' + volta.slice(4) + 'q\n');
  assert.match(segundo, /Trecho 2\/5/);
  assert.match(segundo, /Retomando campeonato/);
  const fim = executar('2\ns\n' + volta + '\n' + volta + '6\nq\n');
  assert.match(fim, /Etapa 2\/3/);
  assert.match(fim, /Corridas: 3/);
  const provas = JSON.parse(readFileSync(arquivo, 'utf8'));
  assert.equal(provas.length, 3);
  assert.ok(provas.every(p => p.jogador === 'Gabriela' && p.dificuldade === 'Difícil'));
  assert.doesNotMatch(executar('q\n'), /Continuar Copa/);
});

test('Os perfis não compartilham copas nem XP', t => {
  const { executar } = ambiente(t);
  executar('5\n1\nGabi\n2\n1\n1\n1\nq\n');
  const novo = executar('5\n1\nLuna\n6\nq\n');
  assert.match(novo, /Luna  \/  Nível 1  •  0 XP/);
  assert.doesNotMatch(executar('q\n'), /Continuar Copa/);
  assert.match(executar('5\n3\nq\n'), /Continuar Copa/);
});

test('Histórico v2 permanece no ranking sem gerar XP', t => {
  const { executar, arquivo } = ambiente(t);
  executar(avulsa);
  const [p] = JSON.parse(readFileSync(arquivo, 'utf8'));
  delete p.jogador;
  delete p.dificuldade;
  writeFileSync(arquivo, JSON.stringify([p]));
  const tela = executar('3\n4\n6\nq\n');
  assert.match(tela, /Versão 2/);
  assert.match(tela, /Corridas: 0/);
  assert.match(tela, /Lucky/);
  executar(avulsa);
  assert.deepEqual(JSON.parse(readFileSync(arquivo, 'utf8'))[0], p);
});

test('Pódio e XP aparecem ao concluir a primeira prova', t => {
  const tela = ambiente(t).executar(avulsa);
  assert.match(tela, /PÓDIO/);
  assert.match(tela, /Conquista desbloqueada: Primeira bandeirada/);
  assert.match(tela, /\+\d+ XP/);
});
