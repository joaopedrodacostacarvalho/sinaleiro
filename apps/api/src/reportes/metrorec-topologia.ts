import { Sentido } from '@sinaleiro/types/enums';

const ESTACOES_TRONCO_CENTRO = new Set([
  'Recife',
  'Joana Bezerra',
  'Afogados',
  'Ipiranga',
  'Mangueira',
  'Santa Luzia',
  'Werneck',
  'Barro',
  'Tejipió',
  'Coqueiral',
]);

const ESTACOES_INTEGRACAO_SUL = new Set(['Recife', 'Joana Bezerra']);

export function resolverSentidosEstacao(
  estacaoNome: string,
  sentidosLinhaPrincipal: Sentido[],
): Sentido[] {
  const sentidos = new Set<Sentido>(sentidosLinhaPrincipal);

  if (ESTACOES_TRONCO_CENTRO.has(estacaoNome)) {
    sentidos.add(Sentido.RECIFE);
    sentidos.add(Sentido.CAMARAGIBE);
    sentidos.add(Sentido.JABOATAO);
  }

  if (ESTACOES_INTEGRACAO_SUL.has(estacaoNome)) {
    sentidos.add(Sentido.CAJUEIRO_SECO);
  }

  if (estacaoNome === 'Cajueiro Seco') {
    sentidos.add(Sentido.RECIFE);
    sentidos.add(Sentido.CAJUEIRO_SECO);
    sentidos.add(Sentido.CABO);
    sentidos.add(Sentido.CURADO);
  }

  if (estacaoNome === 'Curado') {
    sentidos.add(Sentido.RECIFE);
    sentidos.add(Sentido.CAMARAGIBE);
    sentidos.add(Sentido.CURADO);
    sentidos.add(Sentido.CAJUEIRO_SECO);
  }

  return Array.from(sentidos);
}

export function estacaoAtendeLinha(
  estacao: { nome: string; linha_id: number },
  linhaAlvo: { id: number; nome: string },
): boolean {
  if (estacao.linha_id === linhaAlvo.id) {
    return true;
  }

  const nomeLinhaLower = linhaAlvo.nome.toLowerCase();

  // Ramal Jaboatão (Centro 2) passa por todo o tronco compartilhado Recife ↔ Coqueiral
  if (
    ESTACOES_TRONCO_CENTRO.has(estacao.nome) &&
    (nomeLinhaLower.includes('jaboatão') || nomeLinhaLower.includes('jaboatao'))
  ) {
    return true;
  }

  // Linha Sul compartilha Recife e Joana Bezerra
  if (
    ESTACOES_INTEGRACAO_SUL.has(estacao.nome) &&
    nomeLinhaLower.includes('sul') &&
    !nomeLinhaLower.includes('vlt') &&
    !nomeLinhaLower.includes('diesel')
  ) {
    return true;
  }

  // Integração VLT Cabo e VLT Curado em Cajueiro Seco
  if (
    estacao.nome === 'Cajueiro Seco' &&
    (nomeLinhaLower.includes('cabo') || nomeLinhaLower.includes('curado'))
  ) {
    return true;
  }

  // Integração VLT Curado em Curado
  if (estacao.nome === 'Curado' && nomeLinhaLower.includes('curado')) {
    return true;
  }

  return false;
}
