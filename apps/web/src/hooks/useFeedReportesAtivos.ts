import { useCallback, useMemo, useState } from 'react';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import {
  TipoReporte,
  type EstacaoProxima,
  type Reporte,
} from '../api/types';
import {
  CHAVE_STORAGE_ONBOARDING_FEED,
  LIMITE_ABERTURA_GUIADA_FEED,
  type EscopoFeedReportes,
} from '../constants/reportesFeed';
import {
  formatarLabelSentido,
  formatarNomeLinhaCurto,
} from '../utils/metrorecFormatters';

export interface ItemFeedReporte {
  chaveGrupo: string;
  reportePrincipal: Reporte;
  reporteIds: string[];
  autorIds: string[];
  quantidadeReportes: number;
  confiancaCombinada: number;
  tituloAlvo: string;
  subtituloAlvo: string;
  distanciaTexto: string | null;
  naEstacao: boolean;
  estacaoId: number | null;
  linhaId: number | null;
}

interface UseFeedReportesAtivosParams {
  reportes: Reporte[];
  proximas: EstacaoProxima[];
  linhas: LinhaMapa[];
}

function lerContadorOnboarding(): number {
  try {
    const raw = window.localStorage.getItem(CHAVE_STORAGE_ONBOARDING_FEED);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function registrarVisualizacaoOnboarding(novoValor: number): void {
  try {
    window.localStorage.setItem(CHAVE_STORAGE_ONBOARDING_FEED, String(novoValor));
  } catch {
    // Ignora falha de storage em navegação privada
  }
}

function gerarChaveAgrupamento(reporte: Reporte): string {
  if (reporte.tipo === TipoReporte.ESTACAO) {
    return `ESTACAO:${reporte.estacao_id ?? 'x'}:${reporte.status_estacao ?? 'x'}`;
  }
  if (reporte.tipo === TipoReporte.TREM) {
    return `TREM:${reporte.trem_id ?? `${reporte.linha_id ?? 'x'}:${reporte.estacao_id ?? 'x'}`}:${reporte.status_trem ?? 'x'}`;
  }
  return `LINHA:${reporte.linha_id ?? 'x'}:${reporte.status_linha ?? 'x'}`;
}

function calcularConfiancaCombinada(reportesGrupo: Reporte[]): number {
  if (reportesGrupo.length === 1) {
    return Math.min(100, Math.max(0, Math.round(reportesGrupo[0].confianca)));
  }

  let probIncerteza = 1;
  for (const r of reportesGrupo) {
    const c = Math.min(99, Math.max(0, r.confianca)) / 100;
    probIncerteza *= 1 - c;
  }
  return Math.min(100, Math.round((1 - probIncerteza) * 100));
}

export function useFeedReportesAtivos({
  reportes,
  proximas,
  linhas,
}: UseFeedReportesAtivosParams) {
  const [aberto, setAberto] = useState(false);
  const [escopo, setEscopo] = useState<EscopoFeedReportes>('PROXIMOS');
  const [reporteRecemCriadoId, setReporteRecemCriadoId] = useState<string | null>(null);
  const [exibindoDicaOnboarding, setExibindoDicaOnboarding] = useState(false);

  const mapasReferencia = useMemo(() => {
    const estacoesPorId = new Map<number, EstacaoMapa>();
    const linhasPorId = new Map<number, LinhaMapa>();
    const trensPorId = new Map<string, TremMapa>();

    for (const linha of linhas) {
      linhasPorId.set(linha.id, linha);
      for (const est of linha.estacoes ?? []) {
        estacoesPorId.set(est.id, est);
      }
      for (const trem of linha.trens ?? []) {
        trensPorId.set(trem.id, trem);
      }
    }

    const proximasPorEstacaoId = new Map<number, EstacaoProxima>();
    for (const item of proximas) {
      proximasPorEstacaoId.set(item.estacao.id, item);
    }

    return { estacoesPorId, linhasPorId, trensPorId, proximasPorEstacaoId };
  }, [linhas, proximas]);

  const itensTodos = useMemo<ItemFeedReporte[]>(() => {
    const { estacoesPorId, linhasPorId, trensPorId, proximasPorEstacaoId } = mapasReferencia;

    const ativosOrdenados = reportes
      .filter((r) => r.ativo)
      .sort(
        (a, b) =>
          new Date(b.data_hora_criacao).getTime() -
          new Date(a.data_hora_criacao).getTime(),
      );

    const gruposMap = new Map<string, Reporte[]>();
    for (const reporte of ativosOrdenados) {
      const chave = gerarChaveAgrupamento(reporte);
      const lista = gruposMap.get(chave);
      if (lista) {
        lista.push(reporte);
      } else {
        gruposMap.set(chave, [reporte]);
      }
    }

    const resultado: ItemFeedReporte[] = [];

    for (const [chaveGrupo, grupo] of gruposMap.entries()) {
      const reportePrincipal = grupo[0];
      const estacao =
        reportePrincipal.estacao_id != null
          ? estacoesPorId.get(reportePrincipal.estacao_id)
          : undefined;
      const linha =
        reportePrincipal.linha_id != null
          ? linhasPorId.get(reportePrincipal.linha_id)
          : undefined;
      const trem =
        reportePrincipal.trem_id != null
          ? trensPorId.get(reportePrincipal.trem_id)
          : undefined;
      const proxima =
        reportePrincipal.estacao_id != null
          ? proximasPorEstacaoId.get(reportePrincipal.estacao_id)
          : undefined;

      const distanciaTexto = proxima
        ? proxima.na_estacao
          ? 'Na estação'
          : `${Math.round(proxima.distancia_metros)} m`
        : null;

      const reporteIds = grupo.map((r) => r.id);
      const autorIds = Array.from(new Set(grupo.map((r) => r.usuario_id)));
      const confiancaCombinada = calcularConfiancaCombinada(grupo);

      if (reportePrincipal.tipo === TipoReporte.TREM) {
        const prefixo = trem?.id_vagao ? `#${trem.id_vagao}` : '';
        const destino = trem?.sentido ? ` → ${formatarLabelSentido(trem.sentido)}` : '';
        resultado.push({
          chaveGrupo,
          reportePrincipal,
          reporteIds,
          autorIds,
          quantidadeReportes: grupo.length,
          confiancaCombinada,
          tituloAlvo: `Trem ${prefixo}${destino}`.trim(),
          subtituloAlvo: estacao
            ? `Avistado em ${estacao.nome}`
            : linha
              ? formatarNomeLinhaCurto(linha.nome)
              : 'Em circulação',
          distanciaTexto,
          naEstacao: Boolean(proxima?.na_estacao),
          estacaoId: reportePrincipal.estacao_id,
          linhaId: reportePrincipal.linha_id,
        });
        continue;
      }

      if (reportePrincipal.tipo === TipoReporte.LINHA) {
        resultado.push({
          chaveGrupo,
          reportePrincipal,
          reporteIds,
          autorIds,
          quantidadeReportes: grupo.length,
          confiancaCombinada,
          tituloAlvo: linha ? formatarNomeLinhaCurto(linha.nome) : 'Linha do Metrorec',
          subtituloAlvo: 'Ocorrência na via / linha',
          distanciaTexto: null,
          naEstacao: false,
          estacaoId: null,
          linhaId: reportePrincipal.linha_id,
        });
        continue;
      }

      resultado.push({
        chaveGrupo,
        reportePrincipal,
        reporteIds,
        autorIds,
        quantidadeReportes: grupo.length,
        confiancaCombinada,
        tituloAlvo: estacao ? `Estação ${estacao.nome}` : 'Estação',
        subtituloAlvo: linha ? formatarNomeLinhaCurto(linha.nome) : 'Metrorec',
        distanciaTexto,
        naEstacao: Boolean(proxima?.na_estacao),
        estacaoId: reportePrincipal.estacao_id,
        linhaId: reportePrincipal.linha_id,
      });
    }

    return resultado;
  }, [reportes, mapasReferencia]);

  const itensProximos = useMemo(
    () =>
      itensTodos.filter(
        (item) =>
          item.estacaoId !== null &&
          mapasReferencia.proximasPorEstacaoId.has(item.estacaoId),
      ),
    [itensTodos, mapasReferencia.proximasPorEstacaoId],
  );

  const itensFiltrados = escopo === 'PROXIMOS' ? itensProximos : itensTodos;

  const abrirFeed = useCallback(
    (escopoInicial?: EscopoFeedReportes) => {
      if (escopoInicial) {
        setEscopo(escopoInicial);
      } else {
        setEscopo(itensProximos.length > 0 ? 'PROXIMOS' : 'TODOS');
      }
      setAberto(true);
    },
    [itensProximos.length],
  );

  const fecharFeed = useCallback(() => {
    setAberto(false);
    setExibindoDicaOnboarding(false);
  }, []);

  const notificarReporteCriado = useCallback((novoReporteId: string) => {
    setReporteRecemCriadoId(novoReporteId);
    setEscopo('TODOS');

    const visualizacoes = lerContadorOnboarding();
    if (visualizacoes < LIMITE_ABERTURA_GUIADA_FEED) {
      registrarVisualizacaoOnboarding(visualizacoes + 1);
      setExibindoDicaOnboarding(true);
      setAberto(true);
    }
  }, []);

  return {
    aberto,
    escopo,
    setEscopo,
    itensFiltrados,
    totalProximos: itensProximos.length,
    totalAtivos: itensTodos.length,
    reporteRecemCriadoId,
    exibindoDicaOnboarding,
    abrirFeed,
    fecharFeed,
    notificarReporteCriado,
  };
}
