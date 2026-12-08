// Responsável: André
// Impede que o servidor publicado seja usado para espiar a própria rede interna.
//
// O motor abre no Chromium o endereço (ou o HTML) que qualquer pessoa enviar. Sem proteção,
// alguém poderia mandar http://localhost:3000/... ou um HTML com
// <iframe src="http://169.254.169.254/..."> e ver no print páginas que só o servidor enxerga.
// Por isso, em produção, todo endereço que aponta para uma rede interna é bloqueado:
// na rota (antes de criar a análise) e no motor (em cada requisição da página).
//
// No computador de quem desenvolve o bloqueio fica desligado, para dar para analisar
// http://localhost:3000 (o próprio Acessa+). Para testar o bloqueio: BLOQUEAR_REDE_INTERNA=true.
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

/** true quando o bloqueio está ligado (produção ou BLOQUEAR_REDE_INTERNA=true). */
export function bloquearRedeInterna() {
  return process.env.NODE_ENV === 'production' || process.env.BLOQUEAR_REDE_INTERNA === 'true';
}

const INTERNOS = new BlockList();
for (const [rede, prefixo] of [
  ['0.0.0.0', 8], // "esta rede"
  ['10.0.0.0', 8], // rede privada
  ['100.64.0.0', 10], // rede compartilhada de provedores
  ['127.0.0.0', 8], // localhost
  ['169.254.0.0', 16], // link-local (inclui 169.254.169.254, dados da nuvem)
  ['172.16.0.0', 12], // rede privada
  ['192.0.0.0', 24], // reservado
  ['192.168.0.0', 16], // rede privada
  ['198.18.0.0', 15], // testes de rede
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reservado
]) {
  INTERNOS.addSubnet(rede, prefixo, 'ipv4');
}
for (const [rede, prefixo] of [
  ['::', 128], // não especificado
  ['::1', 128], // localhost
  ['fc00::', 7], // rede privada
  ['fe80::', 10], // link-local
]) {
  INTERNOS.addSubnet(rede, prefixo, 'ipv6');
}

/** true se o IP é de uma rede interna. */
export function ipInterno(ip) {
  const versao = isIP(ip);
  if (versao === 4) return INTERNOS.check(ip, 'ipv4');
  if (versao === 6) {
    // IPv4 escrito como IPv6 (::ffff:127.0.0.1): confere o IPv4 de dentro.
    const ipv4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
    return ipv4 ? INTERNOS.check(ipv4, 'ipv4') : INTERNOS.check(ip, 'ipv6');
  }
  return false;
}

/**
 * true se o host pode ser acessado (não é da rede interna).
 * Nomes são resolvidos no DNS e todos os IPs devolvidos são conferidos.
 * Se o DNS falhar, devolve true: o Chromium vai falhar também e a mensagem de
 * "endereço não encontrado" é mais útil para o usuário.
 * @param {string} host  Ex.: "www.pi.gov.br", "127.0.0.1", "[::1]"
 */
export async function hostPermitido(host) {
  const nome = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (nome === 'localhost' || nome.endsWith('.localhost')) return false;
  if (isIP(nome)) return !ipInterno(nome);

  try {
    const enderecos = await lookup(nome, { all: true });
    return enderecos.every(({ address }) => !ipInterno(address));
  } catch {
    return true;
  }
}

/**
 * Versão de hostPermitido() com memória, para usar em todas as requisições de uma página
 * sem consultar o DNS de novo para o mesmo host.
 * @returns {(host: string) => Promise<boolean>}
 */
export function criarVerificadorDeHost() {
  const memoria = new Map();
  return (host) => {
    if (!memoria.has(host)) memoria.set(host, hostPermitido(host));
    return memoria.get(host);
  };
}
