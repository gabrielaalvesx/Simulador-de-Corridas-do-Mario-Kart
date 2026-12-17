import test from 'node:test';
import assert from 'node:assert/strict';
import { criarCorrida, pistas, jogarTrecho } from '../src/corrida.js';

const iniciar = () => criarCorrida(0, pistas[0], 1);
const correr = (j, usar = false) => jogarTrecho(j, { manobra: 'a', usar }, () => 0);

test('Turbo, manobra correta e habilidade reduzem o tempo', () => {
  const j = iniciar();
  const p = j.grid[0];
  correr(j, true);
  assert.equal(p.tempo, 11);
  assert.equal(p.item, null);
  correr(j);
  assert.equal(p.item, 'Turbo');
});

for (const [item, id, alvo] of [['Banana', 0, 1], ['Pulso', 1, 0]]) {
  test(item + ' atinge o vizinho correto', () => {
    const j = criarCorrida(id, pistas[0]);
    const p = j.grid[alvo];
    j.grid.forEach(k => k.item = null);
    j.grid[id].item = item;
    correr(j, true);
    assert.equal(p.tempo, 20 - p.reta);
  });
}

test('Escudo bloqueia ataque simultâneo', () => {
  const j = iniciar();
  const p = j.grid[0];
  p.item = 'Escudo';
  j.grid[1].item = 'Pulso';
  assert.match(correr(j, true).join(' '), /bloqueado/);
  assert.equal(p.tempo, 14);
});

test('Sem alvo, item é preservado e a rodada não avança', () => {
  const j = iniciar();
  j.grid[0].item = 'Pulso';
  assert.throws(() => correr(j, true), /indisponível/);
  assert.equal(j.rodada, 0);
  assert.equal(j.grid[0].item, 'Pulso');
});

test('Empate preserva ordem anterior', () => {
  const j = iniciar();
  j.grid.forEach(p => { p.reta = 2; p.item = null; });
  const ordem = [...j.grid];
  correr(j);
  assert.deepEqual(j.grid, ordem);
});

test('Três voltas terminam com classificação por tempo', () => {
  const j = criarCorrida(2, pistas[1]);
  for (let i = 0; i < 15; i++) correr(j);
  assert.ok(j.grid.every((p, i) => !i || p.tempo >= j.grid[i-1].tempo));
  assert.throws(() => correr(j), /encerrada/);
});

