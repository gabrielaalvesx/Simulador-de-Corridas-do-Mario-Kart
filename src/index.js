import { randomUUID } from 'node:crypto';
import { cabecalho, animarKarts, podio, painel, teclado, sair, destaque, ouro, largada, placar, tabela } from './terminal.js';
import { resultado, ranking } from './campeonato.js';
import { cadastrar, estatisticas } from './perfil.js';
import { carregar, guardar, lerHistorico, salvar } from './historico.js';
import { niveis, pilotos, pistas, itens, criarCorrida, trecho, alvo, podeUsar, jogarTrecho } from './corrida.js';

const { ler, menu, fechar } = teclado();

const estado = carregar();
const atual = () => estado.perfis[estado.ativo];

async function correr(jogo, copa, etapa) {
  const { pista, dificuldade } = jogo;
  const voltas = jogo.total / pista.trechos.length;
  const eu = jogo.grid.find(p => p.humano);
  console.log(destaque('\n' + pista.nome + ' • ' + dificuldade + ' | A na reta • D na curva • T na terra'));
  if (!jogo.rodada) await largada();
  else console.log('Retomando campeonato salvo.');
  console.log('\nVence o menor tempo acumulado. Uma boa manobra economiza 3 s.');
  console.log('Caixas a cada dois trechos para quem estiver sem item.');
  placar(jogo);
  while (jogo.rodada < jogo.total) {
    const n = pista.trechos.length;
    console.log('\n' + pista.nome + '  |  Volta ' + (1 + Math.floor(jogo.rodada / n)) +
      '/' + voltas + '  |  Trecho ' + (1 + jogo.rodada % n) + '/' + n + '  |  ' + trecho(jogo).toUpperCase());
    const destino = alvo(jogo, eu);
    if (eu.item) console.log(eu.item + ' — ' + itens[eu.item] +
      (destino ? ' (' + destino.nome + ')' : podeUsar(jogo, eu) ? '' : ' (sem alvo)'));
    const usar = podeUsar(jogo, eu) && await ler('Usar ' + eu.item + '? [S/N]', ['s', 'n']) === 's';
    const manobra = await ler('[A] Acelerar   [D] Derrapar   [T] Tração', ['a', 'd', 't']);
    const inicio = jogo.grid[0].tempo;
    const eventos = jogarTrecho(jogo, { manobra, usar });
    if (copa) guardar(estado);
    await animarKarts(jogo, inicio);
    for (const evento of eventos) console.log('  • ' + evento);
    placar(jogo);
  }
  const pos = jogo.grid.indexOf(eu) + 1;
  console.log('\nBANDEIRADA  |  ' + (pos === 1 ? 'Você venceu!' : 'Vitória de ' + jogo.grid[0].nome + '!'));
  console.log('Você terminou em ' + pos + 'º lugar com ' + eu.tempo + ' s.');
  podio(jogo.grid);
  const prova = { ...resultado(jogo, copa, etapa), jogador: atual().nome, dificuldade };
  // A última parcial pode ter sido salva um instante antes de uma interrupção.
  if (copa) prova.id = copa + '-' + etapa;
  const historico = lerHistorico();
  if (historico.some(p => p.id === prova.id)) return;
  const antes = estatisticas(historico, atual().nome);
  salvar(prova);
  const depois = estatisticas([...historico, prova], atual().nome);
  console.log(destaque('+' + (depois.xp - antes.xp) + ' XP  •  Nível ' + depois.nivel));
  depois.conquistas.forEach(([nome, ok], i) => {
    if (ok && !antes.conquistas[i][1]) console.log(ouro('Conquista desbloqueada: ' + nome));
  });
}

async function disputar(campeonato) {
  const perfil = atual();
  if (campeonato && perfil.copa) {
    const c = perfil.copa;
    console.log('Copa salva • Etapa ' + c.etapa + ' • ' + c.jogo.pista.nome +
      ' • ' + c.jogo.rodada + '/' + c.jogo.total + ' trechos completos');
    if (await ler('Continuar? [S/N]', ['s', 'n']) === 'n') return;
  } else {
    const id = await menu('PILOTOS  |  Habilidade de 1 a 3', pilotos.map(p =>
      p.nome.padEnd(7) + ' Reta ' + p.reta + '   Curva ' + p.curva + '   Terra ' + p.terra));
    const pista = campeonato ? pistas[0] : pistas[await menu('PISTAS',
      pistas.map(p => p.nome + '   ' + p.trechos.join(' → ')))];
    const voltas = [1, 3][await menu('DISTÂNCIA POR PROVA', ['1 volta', '3 voltas'])];
    const opcoes = Object.keys(niveis);
    const dificuldade = opcoes[await menu('DIFICULDADE', opcoes)];
    const jogo = criarCorrida(id, pista, voltas, dificuldade);
    if (!campeonato) return correr(jogo, null, 1);
    perfil.copa = { id: randomUUID(), etapa: 1, piloto: id, voltas, dificuldade, jogo };
    guardar(estado);
  }
  const c = perfil.copa;
  while (perfil.copa) {
    console.log(ouro('\nCOPA DA SERRA  |  Etapa ' + c.etapa + '/' + pistas.length));
    await correr(c.jogo, c.id, c.etapa);
    const ordem = ranking(lerHistorico().filter(p => p.copa === c.id));
    tabela('COPA DA SERRA  /  PONTUAÇÃO ACUMULADA', ordem);
    if (c.etapa === pistas.length) {
      perfil.copa = null;
      guardar(estado);
      console.log(ouro('Título da Copa da Serra: ' + ordem[0].nome + ' com ' + ordem[0].pontos + ' pontos!'));
      podio(ordem);
    } else {
      c.jogo = criarCorrida(c.piloto, pistas[c.etapa], c.voltas, c.dificuldade);
      c.etapa++;
      guardar(estado);
      await ler('Enter para a próxima etapa ou Q para sair e continuar depois', ['']);
    }
  }
}

async function escolherPerfil() {
  const i = await menu('JOGADORES LOCAIS', ['Cadastrar jogador', ...estado.perfis.map(p => p.nome)]);
  if (i === 0) {
    while (true) {
      const nome = await ler('Apelido (2 a 18 caracteres)');
      try {
        cadastrar(estado, nome);
        break;
      } catch (erro) {
        console.log(erro.message);
      }
    }
  } else estado.ativo = i - 1;
  guardar(estado);
}

async function consultar(geral) {
  let provas;
  try {
    provas = lerHistorico();
  } catch (erro) {
    return console.warn('Não foi possível ler dados/historico.json.', erro.message);
  }
  if (geral) return tabela('RANKING GERAL  /  TODOS OS PILOTOS', ranking(provas));
  if (!provas.length) return console.log('Nenhuma corrida registrada.');
  provas.reverse();
  for (let i = 0; i < provas.length; i += 5) {
    for (const prova of provas.slice(i, i + 5)) {
      const pos = prova.chegada.findIndex(p => p.humano);
      const eu = prova.chegada[pos];
      console.log(destaque('\n' + new Date(prova.data).toLocaleString('pt-BR') + '  |  ' +
        (prova.copa ? 'Copa • etapa ' + prova.etapa : 'Avulsa') + '  |  ' + prova.pista));
      console.log('  ' + (prova.jogador ?? 'Versão 2') + ' • ' + prova.voltas + ' volta(s)  •  ' + eu.nome + ' em ' + (pos + 1) +
        'º com ' + eu.tempo + ' s  •  Vitória de ' + prova.chegada[0].nome);
    }
    if (i + 5 < provas.length && await ler('Ver mais? [S/N]', ['s', 'n']) === 'n') break;
  }
}

try {
  cabecalho();
  while (true) {
    const escolha = await menu(atual().nome + '   •   Q para sair', [
      'Corrida avulsa', atual().copa ? 'Continuar Copa da Serra' : 'Copa da Serra • 3 etapas',
      'Ranking geral', 'Histórico', 'Cadastrar ou trocar jogador', 'Estatísticas e conquistas', 'Sair'
    ]);
    if (escolha === 6) break;
    if (escolha < 2) await disputar(escolha === 1);
    else if (escolha < 4) await consultar(escolha === 2);
    else if (escolha === 4) await escolherPerfil();
    else painel(atual().nome, estatisticas(lerHistorico(), atual().nome));
  }
} catch (erro) {
  if (erro !== sair) {
    console.error('Resultado não salvo ou leitura interrompida. Confira a pasta dados.', erro.message);
    process.exitCode = 1;
  }
} finally {
  fechar();
  console.log('\nAté a próxima corrida!');
}
