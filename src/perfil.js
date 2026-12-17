import { ranking } from './campeonato.js';

export function cadastrar(estado, nome) {
  nome = nome.trim().normalize('NFC');
  if (!/^[\p{L}\d][\p{L}\d _-]{1,17}$/u.test(nome)) {
    throw new Error('Use 2 a 18 caracteres. Comece com letra ou número.');
  }
  if (estado.perfis.some(p => p.nome.toLowerCase() === nome.toLowerCase())) {
    throw new Error('Nome já cadastrado.');
  }
  estado.ativo = estado.perfis.push({ nome, copa: null }) - 1;
}

export function estatisticas(historico, nome) {
  const provas = historico.filter(p => p.jogador === nome);
  const copas = new Map();
  let vitorias = 0, podios = 0, xp = 0, titulos = 0;
  for (const prova of provas) {
    const i = prova.chegada.findIndex(p => p.humano);
    if (i === 0) vitorias++;
    if (i < 3) podios++;
    xp += [50, 35, 25, 15][i] + ({ Fácil: 0, Normal: 5, Difícil: 10 }[prova.dificuldade] ?? 0);
    if (prova.copa) {
      if (!copas.has(prova.copa)) copas.set(prova.copa, []);
      copas.get(prova.copa).push(prova);
    }
  }
  for (const etapas of copas.values()) {
    const piloto = etapas[0].chegada.find(p => p.humano);
    if (etapas.length === 3 && ranking(etapas)[0].nome === piloto.nome) titulos++;
  }
  const conquistas = [
    ['Primeira bandeirada', provas.length > 0],
    ['Topo do pódio', vitorias > 0],
    ['Trinca de pódios', podios >= 3],
    ['Rei da serra', titulos > 0],
    ['Sem medo', provas.some(p => p.dificuldade === 'Difícil' && p.chegada[0].humano)],
    ['Veterano', provas.length >= 10]
  ];
  return { corridas: provas.length, vitorias, podios, titulos, xp,
    nivel: 1 + Math.floor(xp / 100), conquistas,
    taxa: provas.length ? 100 * vitorias / provas.length : 0 };
}
