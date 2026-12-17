import { randomUUID } from 'node:crypto';

const pontos = [10, 7, 5, 3];

export function resultado(jogo, copa = null, etapa = 1) {
  if (jogo.rodada !== jogo.total) throw new Error('Corrida incompleta.');
  return {
    id: randomUUID(), data: new Date().toISOString(), copa, etapa,
    pista: jogo.pista.nome, voltas: jogo.total / jogo.pista.trechos.length,
    chegada: jogo.grid.map(({ nome, tempo, humano }, i) =>
      ({ nome, tempo, humano, pontos: pontos[i] }))
  };
}

export function ranking(provas) {
  const tabela = new Map();
  for (const prova of provas) {
    prova.chegada.forEach(({ nome, pontos, tempo }, i) => {
      const linha = tabela.get(nome) ?? { nome, pontos: 0, vitorias: 0, tempo: 0, provas: 0 };
      linha.pontos += pontos;
      linha.tempo += tempo;
      linha.provas++;
      if (i === 0) linha.vitorias++;
      tabela.set(nome, linha);
    });
  }
  return [...tabela.values()].sort((a, b) =>
    b.pontos - a.pontos || b.vitorias - a.vitorias ||
    a.tempo - b.tempo || a.nome.localeCompare(b.nome, 'pt-BR'));
}
