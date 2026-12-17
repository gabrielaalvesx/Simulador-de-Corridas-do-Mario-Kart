import { mkdirSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { pilotos } from './corrida.js';

const pasta = process.env.KART_DADOS || fileURLToPath(new URL('../dados/', import.meta.url));
const arquivo = join(pasta, 'historico.json');

function valida(p) {
  return p && typeof p.pista === 'string' && Number.isFinite(Date.parse(p.data)) &&
    Array.isArray(p.chegada) && p.chegada.length === pilotos.length &&
    p.chegada.filter(c => c?.humano).length === 1 &&
    pilotos.every(k => p.chegada.some(c => c?.nome === k.nome &&
      Number.isFinite(c.tempo) && Number.isFinite(c.pontos)));
}

export function lerHistorico() {
  let texto;
  try {
    texto = readFileSync(arquivo, 'utf8');
  } catch (erro) {
    if (erro.code === 'ENOENT') return [];
    throw erro;
  }
  const provas = JSON.parse(texto);
  if (!Array.isArray(provas) || !provas.every(valida)) throw new Error('Formato inválido.');
  return provas;
}

export function salvar(prova) {
  const provas = lerHistorico();
  if (!valida(prova)) throw new Error('Resultado inválido.');
  if (provas.some(p => p.id === prova.id)) return;
  escrever(arquivo, [...provas, prova]);
}

const cadastro = join(pasta, 'perfis.json');

export function carregar() {
  let estado;
  try {
    estado = JSON.parse(readFileSync(cadastro, 'utf8'));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
    return { ativo: 0, perfis: [{ nome: 'Visitante', copa: null }] };
  }
  if (!Array.isArray(estado?.perfis) || !estado.perfis[estado.ativo] ||
      !estado.perfis.every(p => typeof p?.nome === 'string')) {
    throw new Error('Cadastro inválido. Verifique dados/perfis.json.');
  }
  return estado;
}

export function guardar(estado) {
  escrever(cadastro, estado);
}

function escrever(arquivo, dados) {
  mkdirSync(pasta, { recursive: true });
  const temp = arquivo + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temp, JSON.stringify(dados, null, 2) + '\n');
    renameSync(temp, arquivo);
  } finally {
    rmSync(temp, { force: true });
  }
}
