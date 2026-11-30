import type { LinhaMapa } from '../api/mapa';

export const LABEL_SENTIDO: Record<string, string> = {
  RECIFE: 'Recife (Centro)',
  CAMARAGIBE: 'Camaragibe (Centro 1)',
  JABOATAO: 'Jaboatão (Centro 2)',
  CAJUEIRO_SECO: 'Cajueiro Seco (Linha Sul)',
  CABO: 'Cabo (VLT)',
  SOTAVE: 'Sotave / Curado (VLT)',
};

export function formatarLabelSentido(sentido: string): string {
  const chave = sentido.trim().toUpperCase();
  return LABEL_SENTIDO[chave] ?? sentido;
}

export function formatarNomeLinhaCurto(nome: string): string {
  const lower = nome.toLowerCase();
  if (lower.includes('camaragibe')) return 'Centro · Camaragibe';
  if (lower.includes('jaboatão') || lower.includes('jaboatao')) return 'Centro · Jaboatão';
  if (lower.includes('sul')) return 'Linha Sul';
  if (lower.includes('cabo')) return 'VLT · Cabo';
  if (lower.includes('curado')) return 'VLT · Curado';
  return nome.replace(/^linha\s+/i, '');
}

export function resolverCorLinha(linha: LinhaMapa): string {
  if (linha.cor && linha.cor.startsWith('#')) return linha.cor;
  const lower = linha.nome.toLowerCase();
  if (lower.includes('jaboatão') || lower.includes('jaboatao')) return '#f97316';
  if (lower.includes('camaragibe') || lower.includes('centro')) return '#dc2626';
  if (lower.includes('sul')) return '#2563eb';
  if (lower.includes('cabo')) return '#059669';
  if (lower.includes('curado')) return '#0d9488';
  return '#2563eb';
}

export function formatarTempoRestante(expiracaoIso: string, agoraMs: number): string {
  const diffMs = new Date(expiracaoIso).getTime() - agoraMs;
  if (diffMs <= 0) return 'Expirando...';
  const minutos = Math.ceil(diffMs / 60_000);
  return minutos === 1 ? 'Expira em 1 min' : `Expira em ${minutos} min`;
}

export function resolverLinhaIdParaSentido(
  sentido: string,
  linhas: LinhaMapa[],
  linhaFallbackId: number | null,
): number | null {
  const chave = sentido.trim().toUpperCase();

  if (chave === 'JABOATAO') {
    const ramalJaboatao = linhas.find((l) => {
      const lower = l.nome.toLowerCase();
      return lower.includes('jaboatão') || lower.includes('jaboatao');
    });
    if (ramalJaboatao) return ramalJaboatao.id;
  }

  if (chave === 'CAMARAGIBE') {
    const ramalCamaragibe = linhas.find((l) =>
      l.nome.toLowerCase().includes('camaragibe'),
    );
    if (ramalCamaragibe) return ramalCamaragibe.id;
  }

  if (chave === 'CAJUEIRO_SECO') {
    const linhaSul = linhas.find((l) => l.nome.toLowerCase().includes('sul'));
    if (linhaSul) return linhaSul.id;
  }

  if (chave === 'CABO') {
    const vltCabo = linhas.find((l) => l.nome.toLowerCase().includes('cabo'));
    if (vltCabo) return vltCabo.id;
  }

  if (chave === 'SOTAVE') {
    const vltCurado = linhas.find((l) =>
      l.nome.toLowerCase().includes('curado'),
    );
    if (vltCurado) return vltCurado.id;
  }

  const linhaAtual = linhas.find((l) => l.id === linhaFallbackId);
  if (linhaAtual && linhaAtual.sentidos.includes(chave)) {
    return linhaAtual.id;
  }

  const primeiraComSentido = linhas.find((l) => l.sentidos.includes(chave));
  return primeiraComSentido?.id ?? linhaFallbackId;
}
