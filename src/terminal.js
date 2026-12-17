import { createInterface } from 'node:readline';
import { setTimeout as esperar } from 'node:timers/promises';

const interativo = process.stdout.isTTY && process.stdin.isTTY;
const pintar = (codigo, texto) => interativo && !('NO_COLOR' in process.env)
  ? '\x1b[' + codigo + 'm' + texto + '\x1b[0m' : texto;
export const destaque = texto => pintar('1;36', texto);
export const ouro = texto => pintar('1;33', texto);
export const sair = Symbol('sair');

export function teclado() {
  const terminal = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const linhas = terminal[Symbol.asyncIterator]();
  async function ler(texto, opcoes) {
    while (true) {
      process.stdout.write(destaque(texto + ' > '));
      const { value, done } = await linhas.next();
      const resposta = value?.trim().toLowerCase();
      if (done || resposta === 'q') throw sair;
      if (!opcoes) return value.trim();
      if (opcoes.includes(resposta)) return resposta;
      console.log(ouro('Digite uma das opções disponíveis ou Q para sair.'));
    }
  }
  async function menu(titulo, lista) {
    console.log('\n' + ouro(titulo));
    lista.forEach((linha, i) => console.log('  ' + destaque('[' + (i + 1) + ']') + '  ' + linha));
    return Number(await ler('Escolha', lista.map((_, i) => String(i + 1)))) - 1;
  }
  return { ler, menu, fechar: () => terminal.close() };
}

// Interpola a posição de cada kart no instante em que o líder fecha o trecho.
export function progresso(p, instante, total) {
  const i = p.parciais.findIndex(t => t > instante);
  if (i < 0) return p.parciais.length / total;
  const inicio = p.parciais[i - 1] ?? 0;
  return (i + (instante - inicio) / (p.parciais[i] - inicio)) / total;
}

export function placar(jogo) {
  const fim = jogo.rodada === jogo.total;
  console.log('\nPOS  PILOTO         PROGRESSO                 TEMPO   ITEM');
  jogo.grid.forEach((p, i) => {
    const f = fim ? 1 : progresso(p, jogo.grid[0].tempo, jogo.total);
    const n = Math.floor(f * 18);
    const barra = '█'.repeat(n) + '░'.repeat(18 - n);
    const linha = (i + 1) + 'º   ' + (p.nome + (p.humano ? ' (você)' : '')).padEnd(15)
      + barra + String(Math.floor(f * 100)).padStart(4) + '%   '
      + String(p.tempo).padStart(4) + ' s   ' + (p.item ?? '—');
    console.log(p.humano ? destaque(linha) : i === 0 ? ouro(linha) : linha);
  });
}

export function tabela(titulo, linhas) {
  console.log(ouro('\n' + titulo));
  if (!linhas.length) return console.log('Complete uma corrida para pontuar.');
  console.log('POS  PILOTO      PONTOS   VITÓRIAS   PROVAS    TEMPO');
  linhas.forEach((p, i) => {
    const texto = (i + 1) + 'º   ' + p.nome.padEnd(10) + String(p.pontos).padStart(6)
      + String(p.vitorias).padStart(10) + String(p.provas).padStart(9)
      + String(p.tempo).padStart(9) + ' s';
    console.log(i ? texto : ouro(texto));
  });
}

const animar = interativo && !process.env.KART_SEM_ANIMACAO;

export function cabecalho() {
  console.log(destaque(String.raw`
  _  __    _    ____ _____     __
 | |/ /   / \  |  _ \_   _|   /_ /   NA SERRA
 | ' /   / _ \ | |_) || |    /_ /    --------
 | . \  / ___ \|  _ < | |   /_ /     V. 3.0
 |_|\_\/_/   \_\_| \_\|_|  /__/
`));
}

export async function largada() {
  if (!animar) return console.log('  [3]  [2]  [1]   VAI!');
  for (const [i, cor] of [91, 93, 92].entries()) {
    const luzes = [0, 1, 2].map(n => n === i ? pintar(cor, '(●)') : '( )');
    process.stdout.write('\r  ' + luzes.join('  ') + '    ' + (3 - i));
    await esperar(550);
  }
  console.log(pintar('1;32', '   VAI!'));
}

export async function animarKarts(jogo, inicio) {
  if (!animar || process.stdout.columns < 38) return;
  const largura = Math.min(54, process.stdout.columns - 20);
  const fim = jogo.grid[jogo.rodada === jogo.total ? jogo.grid.length - 1 : 0].tempo;
  const raias = [...jogo.grid].sort((a, b) => a.nome.localeCompare(b.nome));
  for (let quadro = 0; quadro <= 16; quadro++) {
    if (quadro) process.stdout.write('\x1b[4A');
    const agora = inicio + (fim - inicio) * quadro / 16;
    for (const p of raias) {
      const x = Math.floor(largura * progresso(p, agora, jogo.total));
      const kart = p.humano ? destaque('o=^o>') : ouro('o=^o>');
      console.log('  ' + p.nome.padEnd(7) + '|' + '·'.repeat(x) + kart +
        ' '.repeat(largura - x) + '|');
    }
    await esperar(36);
  }
}

export function podio(ordem) {
  const centro = nome => nome.padStart(6 + Math.floor(nome.length / 2)).padEnd(12);
  console.log(ouro('\n             ★ PÓDIO ★'));
  console.log('            ' + ouro(centro(ordem[0].nome)));
  console.log(centro(ordem[1].nome) + ouro('┌──────────┐') + centro(ordem[2].nome));
  console.log('┌──────────┐' + ouro('│    1º    │') + '┌──────────┐');
  console.log('│    2º    │' + ouro('│          │') + '│    3º    │');
  console.log('└──────────┘└──────────┘└──────────┘');
}

export function painel(nome, e) {
  console.log(ouro('\n' + nome + '  /  Nível ' + e.nivel + '  •  ' + e.xp + ' XP'));
  console.log('Corridas: ' + e.corridas + '   Vitórias: ' + e.vitorias + ' (' +
    e.taxa.toFixed(1).replace('.', ',') + '%)   Pódios: ' + e.podios + '   Títulos: ' + e.titulos);
  console.log((100 - e.xp % 100) + ' XP para o próximo nível');
  for (const [titulo, ok] of e.conquistas) console.log(ok ? destaque('  [✓] ' + titulo) : '  [ ] ' + titulo);
}
