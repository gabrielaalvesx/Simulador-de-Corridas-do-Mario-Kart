export const niveis = { Fácil: 0.35, Normal: 0.72, Difícil: 0.98 };
export const pilotos = [
  { nome: 'Lia', reta: 3, curva: 1, terra: 2 },
  { nome: 'Caio', reta: 1, curva: 3, terra: 2 },
  { nome: 'Lucky', reta: 2, curva: 1, terra: 3 },
  { nome: 'Bia', reta: 2, curva: 2, terra: 2 }
];

export const pistas = [
  { nome: 'Serra do Sol', trechos: ['reta', 'curva', 'terra', 'curva', 'reta'] },
  { nome: 'Vale Vermelho', trechos: ['terra', 'reta', 'terra', 'curva', 'terra'] },
  { nome: 'Alto da Neblina', trechos: ['curva', 'curva', 'reta', 'terra', 'curva'] }
];

export const itens = {
  Turbo: 'ganhe 3 segundos',
  Banana: 'atrase em 3 segundos quem estiver logo atrás',
  Pulso: 'atrase em 3 segundos quem estiver logo à frente',
  Escudo: 'bloqueie os ataques deste trecho'
};

export const manobras = { a: 'reta', d: 'curva', t: 'terra' };
const sortear = (lista, rng) => lista[Math.floor(rng() * lista.length)];

export function criarCorrida(id, pista, voltas = 3, dificuldade = 'Normal') {
  return {
    pista, dificuldade, rodada: 0, total: voltas * pista.trechos.length,
    grid: pilotos.map((p, i) => ({
      ...p, humano: id === i, parciais: [], tempo: 0, item: 'Turbo', ultimo: 0
    }))
  };
}

export function trecho(jogo) {
  const setores = jogo.pista.trechos;
  return setores[jogo.rodada % setores.length];
}

export function alvo(jogo, piloto) {
  const pos = jogo.grid.indexOf(piloto);
  if (piloto.item === 'Pulso') return jogo.grid[pos - 1];
  if (piloto.item === 'Banana') return jogo.grid[pos + 1];
}

export function podeUsar(jogo, piloto) {
  return piloto.item === 'Turbo' || piloto.item === 'Escudo' || !!alvo(jogo, piloto);
}

function computador(jogo, piloto, rng) {
  const opcoes = Object.keys(manobras);
  const ideal = opcoes.find(m => manobras[m] === trecho(jogo));
  return {
    manobra: rng() < niveis[jogo.dificuldade] ? ideal : sortear(opcoes, rng),
    usar: podeUsar(jogo, piloto) && rng() < 0.68
  };
}

export function jogarTrecho(jogo, escolha, rng = Math.random) {
  if (jogo.rodada >= jogo.total) throw new Error('Corrida encerrada.');
  const humano = jogo.grid.find(p => p.humano);
  if (!Object.hasOwn(manobras, escolha.manobra)) throw new Error('Manobra inválida.');
  if (escolha.usar && !podeUsar(jogo, humano)) throw new Error('Item indisponível.');

  const setor = trecho(jogo);
  const eventos = [];
  // Todos decidem com a mesma classificação, antes de qualquer ultrapassagem.
  const planos = new Map(jogo.grid.map(p => [
    p, p.humano ? escolha : computador(jogo, p, rng)
  ]));
  for (const [p, plano] of planos) {
    const bonus = manobras[plano.manobra] === setor ? 3 : 0;
    p.ultimo = 20 - p[setor] - bonus + Math.floor(rng() * 4);
  }
  for (const [p, plano] of planos) {
    if (!plano.usar) continue;
    if (p.item === 'Turbo') {
      p.ultimo -= 3;
      eventos.push(p.nome + ' ativou o Turbo (-3 s).');
    } else if (p.item === 'Escudo') {
      eventos.push(p.nome + ' ativou o Escudo.');
    } else {
      const vitima = alvo(jogo, p);
      const bloqueado = planos.get(vitima).usar && vitima.item === 'Escudo';
      if (!bloqueado) vitima.ultimo += 3;
      eventos.push(p.nome + ' usou ' + p.item + ' contra ' + vitima.nome +
        (bloqueado ? ' (bloqueado).' : ' (+3 s).'));
    }
  }

  jogo.rodada++;
  for (const [p, plano] of planos) {
    p.tempo += p.ultimo;
    p.parciais.push(p.tempo);
    if (plano.usar) p.item = null;
    if (!p.item && jogo.rodada % 2 === 0 && jogo.rodada < jogo.total) {
      p.item = sortear(Object.keys(itens), rng);
      if (p.humano) eventos.push('Você recebeu ' + p.item + '.');
    }
  }
  // A ordenação estável mantém a posição anterior em caso de empate.
  jogo.grid.sort((a, b) => a.tempo - b.tempo);
  return eventos;
}
