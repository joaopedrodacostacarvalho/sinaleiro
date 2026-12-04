import { lazy, startTransition, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../api/mapa';
import {
  confirmarReporte,
  criarReporte,
  fetchReportesAtivos,
} from '../api/reportes';
import {
  StatusEstacao,
  StatusLinha,
  StatusTrem,
  TipoConfirmacao,
  TipoReporte,
  type Reporte,
  type TrechoViaSingela,
} from '../api/types';
import type { AbaReporte } from '../components/DrawerReporte';
import { FiltroLinhasBar } from '../components/FiltroLinhasBar';
import { MapaMetrorec } from '../components/MapaMetrorec';
import { SinaleiroAppBar } from '../components/SinaleiroAppBar';
import {
  getVisualEstacao,
  getVisualTrem,
} from '../constants/statusVisual';
import { useEstacoesProximas } from '../hooks/estacoesProximas';
import {
  useFeedReportesAtivos,
  type ItemFeedReporte,
} from '../hooks/useFeedReportesAtivos';
import { useGeolocation } from '../hooks/useGeolocation';
import { useMapaRealtime } from '../hooks/useMapaRealtime';
import { useAuth } from '../auth/useAuth';
import { ApiError } from '../api/client';
import {
  formatarNomeLinhaCurto,
  resolverLinhaIdParaSentido,
} from '../utils/metrorecFormatters';
import { registrarEvento, registrarNps } from '../lib/telemetry';
import { NavegacaoInferiorMapa } from '../components/NavegacaoInferiorMapa';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { usePwaStatus } from '../pwa/usePwaStatus';
import { BannerStatusPwa } from '../components/BannerStatusPwa';

const NPS_RESPONDIDO_KEY = 'sinaleiro_nps_enviado';

const DrawerReporte = lazy(() =>
  import('../components/DrawerReporte').then((mod) => ({
    default: mod.DrawerReporte,
  })),
);

export function Home() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, perfil, syncError, refreshPerfil, signOutUser } = useAuth();
  const geo = useGeolocation();
  const { proximas } = useEstacoesProximas(geo.coords);

  const [erroMsg, setErroMsg] = useState<string | null>(null);
  const handleErroMapa = useCallback((msg: string) => setErroMsg(msg), []);
  const pwaStatus = usePwaStatus();
  const {
    mapa,
    loadingMapa,
    sseConectado,
    usandoCacheOffline,
    ultimaSincronizacaoEm,
    recarregarMapa,
  } = useMapaRealtime(handleErroMapa);

  const [linhaFiltroId, setLinhaFiltroId] = useState<number | null>(null);
  const [centroFoco, setCentroFoco] = useState<[number, number] | null>(null);
  const [focoInicialAplicado, setFocoInicialAplicado] = useState(false);
  const [focoTrigger, setFocoTrigger] = useState(0);

  // Seleção contextual no Drawer
  const [drawerAberto, setDrawerAberto] = useState(false);
  const [drawerMontado, setDrawerMontado] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<AbaReporte>('ESTACAO');
  const [estacaoIdSelecionada, setEstacaoIdSelecionada] = useState<number | null>(null);
  const [linhaIdSelecionada, setLinhaIdSelecionada] = useState<number | null>(null);
  const [tremIdSelecionado, setTremIdSelecionado] = useState<string | null>(null);

  // Campos de reporte de Trem
  const [sentidoTrem, setSentidoTrem] = useState<string>('');
  const [idVagao, setIdVagao] = useState<string>('');

  // Feed global de reportes ativos (alimenta o badge e o popover da AppBar)
  const [reportesGlobais, setReportesGlobais] = useState<Reporte[]>([]);
  const [loadingReportesGlobais, setLoadingReportesGlobais] = useState(false);
  const [erroReportesGlobais, setErroReportesGlobais] = useState<string | null>(null);

  const [enviandoReporte, setEnviandoReporte] = useState(false);
  const [votandoIds, setVotandoIds] = useState<Set<string>>(() => new Set());
  const [snackbar, setSnackbar] = useState<{
    mensagem: string;
    severidade: 'success' | 'info';
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [agoraMs, setAgoraMs] = useState(() => Date.now());

  // Pesquisa NPS discreta
  const [mostrarNps, setMostrarNps] = useState(
    () => localStorage.getItem(NPS_RESPONDIDO_KEY) !== 'true',
  );
  const [notaNps, setNotaNps] = useState<number | null>(null);
  const [enviandoNps, setEnviandoNps] = useState(false);

  const [votosUsuario, setVotosUsuario] = useState<
    Record<string, TipoConfirmacao>
  >({});

  const feed = useFeedReportesAtivos({
    reportes: reportesGlobais,
    proximas,
    linhas: mapa?.linhas ?? [],
  });

  const registradoRef = useRef(false);

  const pullToRefresh = usePullToRefresh({
    habilitado: isMobile,
    onRefresh: async () => {
      await recarregarMapa();
      setRefreshTick((t) => t + 1);
    },
  });

  useEffect(() => {
    if (registradoRef.current) return;
    registradoRef.current = true;
    registrarEvento(
      { categoria: 'uso', nome: 'map_viewed' },
      { unicoNaSessao: true },
    );
  }, []);

  useEffect(() => {
    if (!drawerAberto && !feed.aberto) return;
    const timer = window.setInterval(() => setAgoraMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [drawerAberto, feed.aberto]);

  const abrirDrawerComTransicao = useCallback((proximaAba: AbaReporte) => {
    setDrawerMontado(true);
    window.requestAnimationFrame(() => {
      startTransition(() => {
        setAbaAtiva(proximaAba);
        setDrawerAberto(true);
      });
    });
  }, []);

  const carregarReportesGlobais = useCallback(async () => {
    setLoadingReportesGlobais(true);
    setErroReportesGlobais(null);
    try {
      const lista = await fetchReportesAtivos();
      setReportesGlobais(lista);
    } catch (err) {
      setErroReportesGlobais(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar os reportes ativos.',
      );
    } finally {
      setLoadingReportesGlobais(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    void (async () => {
      try {
        const lista = await fetchReportesAtivos();
        if (ativo) {
          setReportesGlobais(lista);
          setErroReportesGlobais(null);
        }
      } catch (err) {
        if (ativo) {
          setErroReportesGlobais(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar os reportes ativos.',
          );
        }
      } finally {
        if (ativo) {
          setLoadingReportesGlobais(false);
        }
      }
    })();

    return () => {
      ativo = false;
    };
  }, [refreshTick, mapa?.atualizado_em]);
  const estacaoIdEfetiva =
    estacaoIdSelecionada ?? (proximas.length > 0 ? proximas[0].estacao.id : null);
  const linhaIdEfetiva =
    linhaIdSelecionada ?? (proximas.length > 0 ? proximas[0].estacao.linha_id : null);

  const contextoAtual = (() => {
    if (!mapa?.linhas) return { estacao: null, linha: null, trem: null };

    let estacaoEncontrada: EstacaoMapa | null = null;
    let linhaDaEstacao: LinhaMapa | null = null;

    if (estacaoIdEfetiva != null) {
      for (const linha of mapa.linhas) {
        const est = (linha.estacoes ?? []).find((e) => e.id === estacaoIdEfetiva);
        if (est) {
          estacaoEncontrada = est;
          linhaDaEstacao = linha;
          break;
        }
      }
    }

    const linhaExplicitamenteEscolhida =
      linhaIdSelecionada != null
        ? (mapa.linhas.find((l) => l.id === linhaIdSelecionada) ?? null)
        : null;

    const linhaResolvida =
      linhaExplicitamenteEscolhida ??
      linhaDaEstacao ??
      mapa.linhas.find((l) => l.id === linhaIdEfetiva) ??
      mapa.linhas[0] ??
      null;

    let tremEncontrado: TremMapa | null = null;
    if (tremIdSelecionado) {
      for (const linha of mapa.linhas) {
        const t = (linha.trens ?? []).find((item) => item.id === tremIdSelecionado);
        if (t) {
          tremEncontrado = t;
          break;
        }
      }
    }

    return { estacao: estacaoEncontrada, linha: linhaResolvida, trem: tremEncontrado };
  })();

  const sentidosDisponiveis = (() => {
    const sentidosEstacao = contextoAtual.estacao?.sentidos_disponiveis ?? [];
    if (sentidosEstacao.length > 0) return sentidosEstacao;
    return contextoAtual.linha?.sentidos ?? [];
  })();

  const sentidoTremEfetivo = sentidosDisponiveis.includes(sentidoTrem)
    ? sentidoTrem
    : (sentidosDisponiveis[0] ?? '');

  const tremAlvoEfetivo: TremMapa | null = (() => {
    if (contextoAtual.trem) return contextoAtual.trem;
    const linhaDestinoId = resolverLinhaIdParaSentido(
      sentidoTremEfetivo,
      mapa?.linhas ?? [],
      contextoAtual.linha?.id ?? null,
    );
    const linhaAlvo = (mapa?.linhas ?? []).find((l) => l.id === linhaDestinoId);
    if (!linhaAlvo) return null;
    const vagaoTrim = idVagao.trim().toLowerCase();
    return (
      (linhaAlvo.trens ?? []).find(
        (t) =>
          t.sentido?.toUpperCase() === sentidoTremEfetivo &&
          (!vagaoTrim || (t.id_vagao ?? '').toLowerCase() === vagaoTrim),
      ) ?? null
    );
  })();

  const primeiraProxima = !focoInicialAplicado ? (proximas[0]?.estacao ?? null) : null;
  const latInicial = primeiraProxima ? Number(primeiraProxima.latitude) : null;
  const lngInicial = primeiraProxima ? Number(primeiraProxima.longitude) : null;

  const centroFocoEfetivo = useMemo<[number, number] | null>(() => {
    if (centroFoco) return centroFoco;
    if (latInicial !== null && lngInicial !== null) return [latInicial, lngInicial];
    return null;
  }, [centroFoco, latInicial, lngInicial]);

  const todasEstacoes = useMemo(
    () =>
      (mapa?.linhas ?? []).flatMap((linha) =>
        (linha.estacoes ?? []).map((est) => ({ estacao: est, linha })),
      ),
    [mapa?.linhas],
  );

  const handleSelectEstacao = useCallback(
    (estacao: EstacaoMapa, linha: LinhaMapa) => {
      setEstacaoIdSelecionada(estacao.id);
      setLinhaIdSelecionada(linha.id);
      setTremIdSelecionado(null);
      setSentidoTrem('');
      setFocoInicialAplicado(true);
      setCentroFoco([Number(estacao.latitude), Number(estacao.longitude)]);
      setFocoTrigger((n) => n + 1);
      abrirDrawerComTransicao('ESTACAO');

      registrarEvento({
        categoria: 'uso',
        nome: 'station_selected',
        propriedades: {
          estacao_id: estacao.id,
          estacao_nome: estacao.nome,
          linha_id: linha.id,
          status_atual: estacao.status_efetivo,
          origem: 'mapa',
        },
      });
      registrarEvento({
        categoria: 'uso',
        nome: 'report_drawer_opened',
        propriedades: {
          origem: 'estacao',
          aba: 'ESTACAO',
          estacao_id: estacao.id,
        },
      });
    },
    [abrirDrawerComTransicao],
  );

  const handleSelectTrem = useCallback(
    (trem: TremMapa, linha: LinhaMapa) => {
      setLinhaIdSelecionada(linha.id);
      setTremIdSelecionado(trem.id);
      setSentidoTrem(trem.sentido);
      setIdVagao(trem.id_vagao ?? '');
      if (trem.estacao_atual_id != null) {
        setEstacaoIdSelecionada(trem.estacao_atual_id);
      }
      abrirDrawerComTransicao('TREM');

      registrarEvento({
        categoria: 'uso',
        nome: 'train_selected',
        propriedades: {
          trem_id: trem.id,
          linha_id: linha.id,
          sentido: trem.sentido,
          status_atual: trem.status_efetivo,
        },
      });
      registrarEvento({
        categoria: 'uso',
        nome: 'report_drawer_opened',
        propriedades: {
          origem: 'trem',
          aba: 'TREM',
          estacao_id: trem.estacao_atual_id ?? null,
        },
      });
    },
    [abrirDrawerComTransicao],
  );

  function handleCentralizarGPS() {
    if (geo.coords) {
      setFocoInicialAplicado(true);
      setCentroFoco([geo.coords.lat, geo.coords.lng]);
      setFocoTrigger((n) => n + 1);
      geo.refresh();
      return;
    }

    if (geo.error) {
      setErroMsg(geo.error);
    }
    geo.refresh();
  }

  async function enviarReporteEstacao(status: StatusEstacao) {
    if (!contextoAtual.estacao) return;
    const estacaoAlvo = contextoAtual.estacao;
    setEnviandoReporte(true);
    setErroMsg(null);
    try {
      const criado = await criarReporte({
        tipo: TipoReporte.ESTACAO,
        estacao_id: estacaoAlvo.id,
        status_estacao: status,
        latitude: geo.coords?.lat,
        longitude: geo.coords?.lng,
      });

      registrarEvento({
        categoria: 'uso',
        nome: 'report_submitted',
        propriedades: {
          tipo: 'ESTACAO',
          status,
          estacao_id: estacaoAlvo.id,
          linha_id: estacaoAlvo.linha_id,
          confianca: criado.confianca,
        },
      });

      setDrawerAberto(false);
      setFocoInicialAplicado(true);
      setCentroFoco([Number(estacaoAlvo.latitude), Number(estacaoAlvo.longitude)]);
      setAgoraMs(Date.now());
      feed.notificarReporteCriado(criado.id);

      setSnackbar(
        criado.confianca < 15
          ? {
            severidade: 'info',
            mensagem:
              criado.confianca === 0
                ? `Reporte enviado para ${estacaoAlvo.nome}! Por estar fora do horário padrão ou a mais de 2 km da estação, ele aguardará confirmação de outro passageiro.`
                : `Reporte registrado em ${estacaoAlvo.nome} (confiança ${criado.confianca}%). Aguardando confirmação.`
          }
          : {
            severidade: 'success',
            mensagem: `Status "${getVisualEstacao(status).label}" registrado em ${estacaoAlvo.nome}!`,
          },
      );

      void recarregarMapa();
      setRefreshTick((t) => t + 1);
      await refreshPerfil();
    } catch (err) {
      setErroMsg(err instanceof ApiError ? err.message : 'Erro ao enviar reporte.');
    } finally {
      setEnviandoReporte(false);
    }
  }

  async function enviarReporteTrem(statuses: StatusTrem[]) {
    if (!sentidoTremEfetivo || statuses.length === 0) return;
    const linhaDestinoId = resolverLinhaIdParaSentido(
      sentidoTremEfetivo,
      mapa?.linhas ?? [],
      contextoAtual.linha?.id ?? null,
    );
    if (!linhaDestinoId) return;

    const estacaoAvistamento = contextoAtual.estacao;
    setEnviandoReporte(true);
    setErroMsg(null);
    try {
      const [primeiroStatus, ...demaisStatuses] = statuses;
      const payloadBase = {
        tipo: TipoReporte.TREM as const,
        linha_id: linhaDestinoId,
        estacao_id: estacaoAvistamento?.id,
        sentido: sentidoTremEfetivo,
        id_vagao: idVagao.trim() || undefined,
        latitude: geo.coords?.lat,
        longitude: geo.coords?.lng,
      };

      const primeiroCriado = await criarReporte({
        ...payloadBase,
        status_trem: primeiroStatus,
      });

      const demaisCriados =
        demaisStatuses.length > 0
          ? await Promise.all(
            demaisStatuses.map((status) =>
              criarReporte({
                ...payloadBase,
                trem_id: primeiroCriado.trem_id ?? undefined,
                status_trem: status,
              }),
            ),
          )
          : [];

      const todosCriados = [primeiroCriado, ...demaisCriados];
      const menorConfianca = Math.min(...todosCriados.map((r) => r.confianca));
      const resumoLabels = statuses
        .map((st) => getVisualTrem(st).label)
        .join(' + ');

      registrarEvento({
        categoria: 'uso',
        nome: 'report_submitted',
        propriedades: {
          tipo: 'TREM',
          status: primeiroStatus,
          estacao_id: estacaoAvistamento?.id,
          linha_id: linhaDestinoId,
          confianca: menorConfianca,
        },
      });

      if (primeiroCriado.trem_id) setTremIdSelecionado(primeiroCriado.trem_id);
      setDrawerAberto(false);
      if (estacaoAvistamento) {
        setFocoInicialAplicado(true);
        setCentroFoco([
          Number(estacaoAvistamento.latitude),
          Number(estacaoAvistamento.longitude),
        ]);
      }
      setAgoraMs(Date.now());
      feed.notificarReporteCriado(primeiroCriado.id);

      setSnackbar(
        menorConfianca < 10
          ? {
            severidade: 'info',
            mensagem:
              menorConfianca === 0
                ? 'Reporte de trem enviado! Como sua localização está a mais de 2 km da estação, o trem aparecerá no mapa assim que outro passageiro confirmar.'
                : `Reporte de trem registrado (confiança ${menorConfianca}%). Aguardando confirmação para exibir no mapa.`,
          }
          : {
            severidade: 'success',
            mensagem: estacaoAvistamento
              ? `Trem (${resumoLabels}) avistado em ${estacaoAvistamento.nome}!`
              : `Reporte de trem (${resumoLabels}) registrado!`,
          },
      );

      void recarregarMapa();
      setRefreshTick((t) => t + 1);
      await refreshPerfil();
    } catch (err) {
      setErroMsg(err instanceof ApiError ? err.message : 'Erro ao reportar trem.');
    } finally {
      setEnviandoReporte(false);
    }
  }

  async function enviarReporteLinha(status: StatusLinha, trecho?: TrechoViaSingela) {
    if (!contextoAtual.linha) return;
    const linhaAlvo = contextoAtual.linha;
    setEnviandoReporte(true);
    setErroMsg(null);
    try {
      const criado = await criarReporte({
        tipo: TipoReporte.LINHA,
        linha_id: linhaAlvo.id,
        status_linha: status,
        ...(trecho ?? {}),
        latitude: geo.coords?.lat,
        longitude: geo.coords?.lng,
      });

      registrarEvento({
        categoria: 'uso',
        nome: 'report_submitted',
        propriedades: {
          tipo: 'LINHA',
          status,
          linha_id: linhaAlvo.id,
          ...(trecho ?? {}),
          confianca: criado.confianca,
        },
      });

      setDrawerAberto(false);
      setAgoraMs(Date.now());
      feed.notificarReporteCriado(criado.id);

      const nomeLinhaCurto = formatarNomeLinhaCurto(linhaAlvo.nome);
      const descricaoTrecho =
        status === StatusLinha.VIA_SINGELA && trecho
          ? (() => {
            const nomeDe =
              todasEstacoes.find((x) => x.estacao.id === trecho.estacao_de_id)
                ?.estacao.nome ?? '';
            const nomePara =
              todasEstacoes.find((x) => x.estacao.id === trecho.estacao_para_id)
                ?.estacao.nome ?? '';
            return nomeDe && nomePara
              ? ` em via singela (de ${nomeDe} para ${nomePara})`
              : ' em via singela';
          })()
          : '';

      setSnackbar(
        criado.confianca < 15
          ? {
            severidade: 'info',
            mensagem:
              criado.confianca === 0
                ? `Reporte${descricaoTrecho} enviado para ${nomeLinhaCurto}! Como você está a mais de 2 km das estações, aguardará confirmação.`
                : `Reporte${descricaoTrecho} registrado para ${nomeLinhaCurto} (confiança ${criado.confianca}%).`,
          }
          : {
            severidade: 'success',
            mensagem:
              status === StatusLinha.VIA_SINGELA
                ? `Alerta${descricaoTrecho} registrado na ${nomeLinhaCurto}!`
                : `Status da linha ${nomeLinhaCurto} atualizado!`,
          },
      );

      void recarregarMapa();
      setRefreshTick((t) => t + 1);
      await refreshPerfil();
    } catch (err) {
      setErroMsg(err instanceof ApiError ? err.message : 'Erro ao reportar linha.');
    } finally {
      setEnviandoReporte(false);
    }
  }

  async function handleConfirmacaoGrupo(reporteIds: string[], tipo: TipoConfirmacao) {
    if (reporteIds.length === 0) return;

    setVotandoIds((prev) => {
      const proximo = new Set(prev);
      for (const id of reporteIds) proximo.add(id);
      return proximo;
    });
    setErroMsg(null);

    try {
      const coordsPayload = geo.coords
        ? { latitude: geo.coords.lat, longitude: geo.coords.lng }
        : undefined;

      const resultados = await Promise.allSettled(
        reporteIds.map((id) => confirmarReporte(id, tipo, coordsPayload)),
      );

      const algumSucesso = resultados.some((r) => r.status === 'fulfilled');
      if (!algumSucesso) {
        const primeiraFalha = resultados.find((r) => r.status === 'rejected');
        const motivo = primeiraFalha?.reason;
        throw motivo instanceof Error ? motivo : new Error('Não foi possível registrar seu voto.');
      }

      setVotosUsuario((prev) => {
        const atualizado = { ...prev };
        resultados.forEach((res, idx) => {
          if (res.status === 'fulfilled') {
            atualizado[reporteIds[idx]] = tipo;
          }
        });
        return atualizado;
      });

      registrarEvento({
        categoria: 'uso',
        nome: 'report_voted',
        propriedades: {
          reporte_id: reporteIds[0],
          tipo_voto: tipo === TipoConfirmacao.CONFIRMAR ? 'CONFIRMAR' : 'DISCORDAR',
        },
      });

      setSnackbar({
        severidade: 'success',
        mensagem:
          tipo === TipoConfirmacao.CONFIRMAR
            ? reporteIds.length > 1
              ? `Reporte confirmado (${reporteIds.length} relatos validados)!`
              : 'Reporte confirmado!'
            : 'Discordância registrada.',
      });
      void recarregarMapa();
      setRefreshTick((t) => t + 1);
      await refreshPerfil();
    } catch (err) {
      setErroMsg(err instanceof ApiError ? err.message : 'Não foi possível registrar seu voto.');
    } finally {
      setVotandoIds((prev) => {
        const proximo = new Set(prev);
        for (const id of reporteIds) proximo.delete(id);
        return proximo;
      });
    }
  }

  async function handleEnviarNps() {
    if (notaNps === null || enviandoNps) return;
    setEnviandoNps(true);
    await registrarNps(notaNps);
    localStorage.setItem(NPS_RESPONDIDO_KEY, 'true');
    setEnviandoNps(false);
    setMostrarNps(false);
    setSnackbar({
      severidade: 'success',
      mensagem: 'Obrigado por avaliar o Sinaleiro!',
    });
  }

  function handleSelecionarAlvoFeed(item: ItemFeedReporte) {
    if (item.estacaoId != null) {
      const match = todasEstacoes.find((x) => x.estacao.id === item.estacaoId);
      if (match) {
        setEstacaoIdSelecionada(match.estacao.id);
        setLinhaIdSelecionada(match.linha.id);
        setFocoInicialAplicado(true);
        setCentroFoco([Number(match.estacao.latitude), Number(match.estacao.longitude)]);
      }
      if (item.reportePrincipal.trem_id) {
        setTremIdSelecionado(item.reportePrincipal.trem_id);
      }
      return;
    }

    if (item.linhaId != null) {
      setLinhaFiltroId(item.linhaId);
      setLinhaIdSelecionada(item.linhaId);
    }
  }

  return (
    <Box sx={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
      <SinaleiroAppBar
        user={user}
        perfil={perfil}
        sseConectado={sseConectado}
        isMobile={isMobile}
        feedAberto={feed.aberto}
        escopoFeed={feed.escopo}
        itensFeed={feed.itensFiltrados}
        totalProximos={feed.totalProximos}
        totalReportesAtivos={feed.totalAtivos}
        reporteRecemCriadoId={feed.reporteRecemCriadoId}
        exibindoDicaOnboarding={feed.exibindoDicaOnboarding}
        loadingReportesProximos={loadingReportesGlobais}
        erroReportesProximos={erroReportesGlobais}
        votandoIds={votandoIds}
        agoraMs={agoraMs}
        votosUsuario={votosUsuario}
        onChangeEscopoFeed={feed.setEscopo}
        onAbrirReportesProximos={() => {
          setAgoraMs(Date.now());
          feed.abrirFeed();
          void carregarReportesGlobais();
        }}
        onFecharReportesProximos={feed.fecharFeed}
        onConfirmarGrupo={(ids, tipo) => void handleConfirmacaoGrupo(ids, tipo)}
        onSelecionarAlvoFeed={handleSelecionarAlvoFeed}
        onRefresh={() => {
          void recarregarMapa();
          setRefreshTick((t) => t + 1);
        }}
        onSignOut={signOutUser}
      />

      <BannerStatusPwa
        online={pwaStatus.online}
        usandoCacheOffline={usandoCacheOffline}
        ultimaSincronizacaoEm={ultimaSincronizacaoEm}
        atualizacaoDisponivel={pwaStatus.atualizacaoDisponivel}
        onAtualizar={() => void pwaStatus.aplicarAtualizacao()}
      />

      {(pullToRefresh.distanciaPuxada > 8 || pullToRefresh.recarregando) && (
        <Paper
          elevation={4}
          sx={{
            position: 'fixed',
            top: { xs: 64, sm: 72 },
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1200,
            px: 2,
            py: 0.75,
            borderRadius: 99,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <CircularProgress size={16} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {pullToRefresh.recarregando
              ? 'Atualizando mapa...'
              : pullToRefresh.prontoParaSoltar
                ? 'Solte para atualizar'
                : 'Puxe para atualizar'}
          </Typography>
        </Paper>
      )}

      {syncError && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" onClick={() => void refreshPerfil()}>
              Tentar novamente
            </Button>
          }
          sx={{
            position: 'fixed',
            top: { xs: 112, sm: 124 },
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1100,
            width: 'calc(100vw - 24px)',
            maxWidth: 560,
            boxShadow: 4,
          }}
        >
          {syncError}
        </Alert>
      )}

      <FiltroLinhasBar
        linhas={mapa?.linhas ?? []}
        linhaFiltroId={linhaFiltroId}
        isMobile={isMobile}
        onSelectLinha={(id) => {
          setLinhaFiltroId(id);
          if (id !== null) setLinhaIdSelecionada(id);
          const linhaObj = (mapa?.linhas ?? []).find((l) => l.id === id);
          registrarEvento({
            categoria: 'uso',
            nome: 'line_filtered',
            propriedades: {
              linha_id: id,
              linha_nome: linhaObj ? formatarNomeLinhaCurto(linhaObj.nome) : 'Todas',
            },
          });
        }}
      />

      {/* Área Principal do Mapa */}
      <Box
        sx={{
          position: 'fixed',
          top: { xs: 56, sm: 64 },
          left: 0,
          right: 0,
          bottom: { xs: 64, md: 0 },
          zIndex: 1,
        }}
      >
        {loadingMapa && !mapa ? (
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <CircularProgress />
            <Typography variant="body2" color="text.secondary">
              Carregando mapa colaborativo do Metrorec...
            </Typography>
          </Box>
        ) : (
          <MapaMetrorec
            linhas={mapa?.linhas ?? []}
            linhaFiltroId={linhaFiltroId}
            estacaoSelecionadaId={estacaoIdEfetiva}
            tremSelecionadoId={tremAlvoEfetivo?.id ?? null}
            userCoords={geo.coords}
            centroFoco={centroFocoEfetivo}
            onSelectEstacao={handleSelectEstacao}
            onSelectTrem={handleSelectTrem}
            focoTrigger={focoTrigger}
          />
        )}
      </Box>

      {/* Card discreto de NPS */}
      {mostrarNps && !drawerAberto && !snackbar && (
        <Paper
          elevation={4}
          sx={{
            position: 'fixed',
            bottom: { xs: 84, sm: 20 },
            left: 16,
            zIndex: 990,
            p: 1.5,
            maxWidth: 340,
            borderRadius: 3,
            bgcolor: 'rgba(255, 255, 255, 0.97)',
          }}
        >
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
              De 0 a 10, quanto o Sinaleiro ajudou na sua decisão de trajeto?
            </Typography>
            <IconButton
              size="small"
              aria-label="Fechar avaliação"
              onClick={() => setMostrarNps(false)}
            >
              <Close fontSize="small" />
            </IconButton>
          </Stack>

          <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {Array.from({ length: 11 }, (_, nota) => (
              <Button
                key={nota}
                size="small"
                variant={notaNps === nota ? 'contained' : 'outlined'}
                onClick={() => setNotaNps(nota)}
                sx={{ minWidth: 26, px: 0, py: 0.25, fontSize: 11, fontWeight: 700 }}
              >
                {nota}
              </Button>
            ))}
          </Stack>

          {notaNps !== null && (
            <Button
              size="small"
              variant="contained"
              color="success"
              fullWidth
              disabled={enviandoNps}
              onClick={() => void handleEnviarNps()}
              sx={{ mt: 1, fontWeight: 700 }}
            >
              {enviandoNps ? 'Enviando...' : `Enviar nota ${notaNps}`}
            </Button>
          )}
        </Paper>
      )}

      <NavegacaoInferiorMapa
        isMobile={isMobile}
        drawerAberto={drawerAberto}
        feedAberto={feed.aberto}
        escopoFeed={feed.escopo}
        itensFeed={feed.itensFiltrados}
        totalProximos={feed.totalProximos}
        totalReportesAtivos={feed.totalAtivos}
        reporteRecemCriadoId={feed.reporteRecemCriadoId}
        exibindoDicaOnboarding={feed.exibindoDicaOnboarding}
        loadingReportes={loadingReportesGlobais}
        erroReportes={erroReportesGlobais}
        usuarioAtualId={perfil?.usuario.id}
        votandoIds={votandoIds}
        agoraMs={agoraMs}
        votosUsuario={votosUsuario}
        onChangeEscopoFeed={feed.setEscopo}
        onAbrirReportes={() => {
          setAgoraMs(Date.now());
          feed.abrirFeed();
          void carregarReportesGlobais();
        }}
        onFecharReportes={feed.fecharFeed}
        onConfirmarGrupo={(ids, tipo) => void handleConfirmacaoGrupo(ids, tipo)}
        onSelecionarAlvoFeed={handleSelecionarAlvoFeed}
        onAbrirReporte={() => {
          abrirDrawerComTransicao(abaAtiva);
          registrarEvento({
            categoria: 'uso',
            nome: 'report_drawer_opened',
            propriedades: {
              origem: 'fab',
              aba: abaAtiva,
              estacao_id: estacaoIdEfetiva,
            },
          });
        }}
        onCentralizarGPS={handleCentralizarGPS}
      />

      {drawerMontado && (
        <Suspense fallback={null}>
          <DrawerReporte
            open={drawerAberto}
            isMobile={isMobile}
            abaAtiva={abaAtiva}
            linhas={mapa?.linhas ?? []}
            todasEstacoes={todasEstacoes}
            estacaoAtual={contextoAtual.estacao}
            proximas={proximas}
            linhaAtual={contextoAtual.linha}
            tremAlvo={tremAlvoEfetivo}
            sentidosDisponiveis={sentidosDisponiveis}
            sentidoTremEfetivo={sentidoTremEfetivo}
            idVagao={idVagao}
            reputacaoAtual={perfil?.usuario.reputacao ?? 0}
            enviandoReporte={enviandoReporte}
            onClose={() => setDrawerAberto(false)}
            onChangeAba={setAbaAtiva}
            onSelectEstacaoContexto={(est, lin) => {
              setEstacaoIdSelecionada(est.id);
              setLinhaIdSelecionada(lin.id);
              setTremIdSelecionado(null);
              setSentidoTrem('');
              registrarEvento({
                categoria: 'uso',
                nome: 'station_selected',
                propriedades: {
                  estacao_id: est.id,
                  estacao_nome: est.nome,
                  linha_id: lin.id,
                  status_atual: est.status_efetivo,
                  origem: 'drawer',
                },
              });
            }}
            onChangeLinhaId={(id) => {
              setLinhaIdSelecionada(id);
              setTremIdSelecionado(null);
            }}
            onChangeSentidoTrem={(s) => {
              setSentidoTrem(s);
              setTremIdSelecionado(null);
            }}
            onChangeIdVagao={(v) => {
              setIdVagao(v);
              setTremIdSelecionado(null);
            }}
            onEnviarEstacao={(st) => void enviarReporteEstacao(st)}
            onEnviarTrem={(st) => void enviarReporteTrem(st)}
            onEnviarLinha={(st, trecho) => void enviarReporteLinha(st, trecho)}
            agoraMs={agoraMs}
          />
        </Suspense>
      )}

      {/* Feedbacks */}
      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={6000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar?.severidade ?? 'success'}
          variant="filled"
          onClose={() => setSnackbar(null)}
          sx={{ width: '100%', maxWidth: 520, fontWeight: 600, boxShadow: 4 }}
        >
          {snackbar?.mensagem}
        </Alert>
      </Snackbar>

      <Snackbar
        open={Boolean(erroMsg)}
        autoHideDuration={5500}
        onClose={() => setErroMsg(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="error"
          variant="filled"
          onClose={() => setErroMsg(null)}
          sx={{ width: '100%', maxWidth: 520, fontWeight: 600, boxShadow: 4 }}
        >
          {erroMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
