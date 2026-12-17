import test from 'node:test';
import assert from 'node:assert/strict';
import { cadastrar, estatisticas } from '../src/perfil.js';
import { criarCorrida, jogarTrecho, pistas } from '../src/corrida.js';

test('Apelidos únicos, sem comandos de terminal', () => {
  const estado = { perfis: [] };
  cadastrar(estado, '  Gabi  ');
  assert.throws(() => cadastrar(estado, 'GABI'));
  assert.throws(() => cadastrar(estado, 'a\x1b[2J'));
  assert.equal(estado.perfis[0].nome, 'Gabi');
});

function prova(venceu, copa = null) {
  const ordem = venceu ? ['Lia', 'Bia'] : ['Bia', 'Lia'];
  return { jogador: 'Gabi', dificuldade: 'Difícil', copa,
    chegada: ordem.map((nome, i) => ({ nome, humano: nome === 'Lia', tempo: 80 + i, pontos: i ? 7 : 10 })) };
}

test('Estatísticas iniciais não dividem por zero', () => {
  assert.equal(estatisticas([], 'Gabi').taxa, 0);
});

test('Percentual, bônus e subida de nível', () => {
  const e = estatisticas([prova(true), prova(false)], 'Gabi');
  assert.equal(e.taxa, 50);
  assert.equal(e.xp, 105);
  assert.equal(e.nivel, 2);
});

test('Título e conquistas exigem copa completa', () => {
  const etapas = Array.from({ length: 3 }, () => prova(true, 'copa'));
  assert.equal(estatisticas(etapas.slice(1), 'Gabi').titulos, 0);
  const e = estatisticas(etapas, 'Gabi');
  assert.equal(e.titulos, 1);
  assert.equal(e.conquistas.filter(([, ok]) => ok).length, 5);
});

test('Na mesma situação, o rival difícil escolhe a manobra ideal', () => {
  const tempos = ['Fácil', 'Difícil'].map(nivel => {
    const j = criarCorrida(0, pistas[0], 1, nivel);
    const rival = j.grid[1];
    jogarTrecho(j, { manobra: 'a', usar: false }, () => 0.6);
    return rival.tempo;
  });
  assert.equal(tempos[0] - tempos[1], 3);
});
