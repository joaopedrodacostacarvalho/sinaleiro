import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
const LINHAS_VAZIAS: LinhaMapa[] = [];

const carregarDrawerReporte = () =>
  import('../components/DrawerReporte').then((mod) => ({
    default: mod.DrawerReporte,
  }));

const DrawerReporte = lazy(carregarDrawerReporte);

export function Home() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  const { user, perfil, syncError, refreshPerfil, signOutUser } = useAuth();
  const geo = useGeolocation();
  const { proximas } = useEstacoesProximas(geo.coords);

  const [erroMsg, setErroMsg] = useState<string | null>(null);
  const handleErroMapa = useCallback((msg: string) => setErroMsg(msg), []);
  const pwaStatus = usePwaStatus();
  const {
    mapa,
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

  const linhas = mapa?.linhas ?? LINHAS_VAZIAS;

  const feed = useFeedReportesAtivos({
    reportes: reportesGlobais,
    proximas,
    linhas,
  });

  const registradoRef = useRef(false);
  const drawerAbertoRef = useRef(drawerAberto);
  const geoCoordsRef = useRef(geo.coords);

  useEffect(() => {
    drawerAbertoRef.current = drawerAberto;
  }, [drawerAberto]);

  useEffect(() => {
    geoCoordsRef.current = geo.coords;
  }, [geo.coords]);

  const ultimoEventoUsoRef = useRef<{ chave: string; ts: number }>({
    chave: '',
    ts: 0,
  });

  const registrarEventoUsoDeduplicado = useCallback(
    (chave: string, payload: Parameters<typeof registrarEvento>[0]) => {
      const agora = Date.now();
      if (
        ultimoEventoUsoRef.current.chave === chave &&
        agora - ultimoEventoUsoRef.current.ts < 400
      ) {
        return;
      }
      ultimoEventoUsoRef.current = { chave, ts: agora };
      registrarEvento(payload);
    },
    [],
  );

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

  // Pré-carrega o chunk do DrawerReporte em tempo ocioso para evitar latência no primeiro toque
  useEffect(() => {
    if (drawerMontado) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(
        () => {
          void carregarDrawerReporte();
        },
        { timeout: 2500 },
      );
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timerId = window.setTimeout(() => {
      void carregarDrawerReporte();
    }, 1500);
    return () => window.clearTimeout(timerId);
  }, [drawerMontado]);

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

  const contextoAtual = useMemo(() => {
    if (linhas.length === 0) return { estacao: null, linha: null, trem: null };

    let estacaoEncontrada: EstacaoMapa | null = null;
    let linhaDaEstacao: LinhaMapa | null = null;

    if (estacaoIdEfetiva != null) {
      for (const linha of linhas) {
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
        ? (linhas.find((l) => l.id === linhaIdSelecionada) ?? null)
        : null;

    const linhaResolvida =
      linhaExplicitamenteEscolhida ??
      linhaDaEstacao ??
      linhas.find((l) => l.id === linhaIdEfetiva) ??
      linhas[0] ??
      null;

    let tremEncontrado: TremMapa | null = null;
    if (tremIdSelecionado) {
      for (const linha of linhas) {
        const t = (linha.trens ?? []).find((item) => item.id === tremIdSelecionado);
        if (t) {
          tremEncontrado = t;
          break;
        }
      }
    }

    return { estacao: estacaoEncontrada, linha: linhaResolvida, trem: tremEncontrado };
  }, [linhas, estacaoIdEfetiva, linhaIdSelecionada, linhaIdEfetiva, tremIdSelecionado]);

  const sentidosDisponiveis = useMemo(() => {
    const sentidosEstacao = contextoAtual.estacao?.sentidos_disponiveis ?? [];
    if (sentidosEstacao.length > 0) return sentidosEstacao;
    return contextoAtual.linha?.sentidos ?? [];
  }, [contextoAtual.estacao, contextoAtual.linha]);

  const sentidoTremEfetivo = sentidosDisponiveis.includes(sentidoTrem)
    ? sentidoTrem
    : (sentidosDisponiveis[0] ?? '');

  const tremAlvoEfetivo: TremMapa | null = useMemo(() => {
    if (contextoAtual.trem) return contextoAtual.trem;
    const linhaDestinoId = resolverLinhaIdParaSentido(
      sentidoTremEfetivo,
      linhas,
      contextoAtual.linha?.id ?? null,
    );
    const linhaAlvo = linhas.find((l) => l.id === linhaDestinoId);
    if (!linhaAlvo) return null;
    const vagaoTrim = idVagao.trim().toLowerCase();
    return (
      (linhaAlvo.trens ?? []).find(
        (t) =>
          t.sentido?.toUpperCase() === sentidoTremEfetivo &&
          (!vagaoTrim || (t.id_vagao ?? '').toLowerCase() === vagaoTrim),
      ) ?? null
    );
  }, [contextoAtual.trem, contextoAtual.linha, sentidoTremEfetivo, linhas, idVagao]);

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
      linhas.flatMap((linha) =>
        (linha.estacoes ?? []).map((est) => ({ estacao: est, linha })),
      ),
    [linhas],
  );

  const handleSelectEstacao = useCallback(
    (estacao: EstacaoMapa, linha: LinhaMapa) => {
      const estavaFechado = !drawerAbertoRef.current;

      setEstacaoIdSelecionada(estacao.id);
      setLinhaIdSelecionada(linha.id);
      setTremIdSelecionado(null);
      setSentidoTrem('');
      setFocoInicialAplicado(true);
      setCentroFoco([Number(estacao.latitude), Number(estacao.longitude)]);
      setFocoTrigger((n) => n + 1);
      abrirDrawerComTransicao('ESTACAO');

      registrarEventoUsoDeduplicado(`station_selected:${estacao.id}:mapa`, {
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

      if (estavaFechado) {
        registrarEventoUsoDeduplicado(`report_drawer_opened:estacao:${estacao.id}`, {
          categoria: 'uso',
          nome: 'report_drawer_opened',
          propriedades: {
            origem: 'estacao',
            aba: 'ESTACAO',
            estacao_id: estacao.id,
          },
        });
      }
    },
    [abrirDrawerComTransicao, registrarEventoUsoDeduplicado],
  );

  const handleSelectTrem = useCallback(
    (trem: TremMapa, linha: LinhaMapa) => {
      const estavaFechado = !drawerAbertoRef.current;

      setLinhaIdSelecionada(linha.id);
      setTremIdSelecionado(trem.id);
      setSentidoTrem(trem.sentido);
      setIdVagao(trem.id_vagao ?? '');
      if (trem.estacao_atual_id != null) {
        setEstacaoIdSelecionada(trem.estacao_atual_id);
      }
      abrirDrawerComTransicao('TREM');

      registrarEventoUsoDeduplicado(`train_selected:${trem.id}`, {
        categoria: 'uso',
        nome: 'train_selected',
        propriedades: {
          trem_id: trem.id,
          linha_id: linha.id,
          sentido: trem.sentido,
          status_atual: trem.status_efetivo,
        },
      });

      if (estavaFechado) {
        registrarEventoUsoDeduplicado(`report_drawer_opened:trem:${trem.id}`, {
          categoria: 'uso',
          nome: 'report_drawer_opened',
          propriedades: {
            origem: 'trem',
            aba: 'TREM',
            estacao_id: trem.estacao_atual_id ?? null,
          },
        });
      }
    },
    [abrirDrawerComTransicao, registrarEventoUsoDeduplicado],
  );

  const handleCentralizarGPS = useCallback(() => {
    const coords = geoCoordsRef.current;
    if (coords) {
      setFocoInicialAplicado(true);
      setCentroFoco([coords.lat, coords.lng]);
      setFocoTrigger((n) => n + 1);
      geo.refresh();
      return;
    }

    if (geo.error) {
      setErroMsg(geo.error);
    }
    geo.refresh();
  }, [geo]);

  const enviarReporteEstacao = useCallback(
    async (status: StatusEstacao) => {
      if (!contextoAtual.estacao) return;
      const estacaoAlvo = contextoAtual.estacao;
      const coords = geoCoordsRef.current;

      setEnviandoReporte(true);
      setErroMsg(null);
      try {
        const criado = await criarReporte({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoAlvo.id,
          status_estacao: status,
          latitude: coords?.lat,
          longitude: coords?.lng,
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
                  : `Reporte registrado em ${estacaoAlvo.nome} (confiança ${criado.confianca}%). Aguardando confirmação.`,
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
    },
    [contextoAtual.estacao, feed, recarregarMapa, refreshPerfil],
  );

  const enviarReporteTrem = useCallback(
    async (statuses: StatusTrem[]) => {
      if (!sentidoTremEfetivo || statuses.length === 0) return;
      const linhaDestinoId = resolverLinhaIdParaSentido(
        sentidoTremEfetivo,
        linhas,
        contextoAtual.linha?.id ?? null,
      );
      if (!linhaDestinoId) return;

      const estacaoAvistamento = contextoAtual.estacao;
      const coords = geoCoordsRef.current;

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
          latitude: coords?.lat,
          longitude: coords?.lng,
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
    },
    [
      sentidoTremEfetivo,
      linhas,
      contextoAtual.linha,
      contextoAtual.estacao,
      idVagao,
      feed,
      recarregarMapa,
      refreshPerfil,
    ],
  );

  const enviarReporteLinha = useCallback(
    async (status: StatusLinha, trecho?: TrechoViaSingela) => {
      if (!contextoAtual.linha) return;
      const linhaAlvo = contextoAtual.linha;
      const coords = geoCoordsRef.current;

      setEnviandoReporte(true);
      setErroMsg(null);
      try {
        const criado = await criarReporte({
          tipo: TipoReporte.LINHA,
          linha_id: linhaAlvo.id,
          status_linha: status,
          ...(trecho ?? {}),
          latitude: coords?.lat,
          longitude: coords?.lng,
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
    },
    [contextoAtual.linha, todasEstacoes, feed, recarregarMapa, refreshPerfil],
  );

  const handleConfirmacaoGrupo = useCallback(
    async (reporteIds: string[], tipo: TipoConfirmacao) => {
      if (reporteIds.length === 0) return;

      setVotandoIds((prev) => {
        const proximo = new Set(prev);
        for (const id of reporteIds) proximo.add(id);
        return proximo;
      });
      setErroMsg(null);

      try {
        const coords = geoCoordsRef.current;
        const coordsPayload = coords
          ? { latitude: coords.lat, longitude: coords.lng }
          : undefined;

        const resultados = await Promise.allSettled(
          reporteIds.map((id) => confirmarReporte(id, tipo, coordsPayload)),
        );

        const algumSucesso = resultados.some((r) => r.status === 'fulfilled');
        if (!algumSucesso) {
          const primeiraFalha = resultados.find((r) => r.status === 'rejected');
          const motivo = primeiraFalha?.reason;
          throw motivo instanceof Error
            ? motivo
            : new Error('Não foi possível registrar seu voto.');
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

        registrarEventoUsoDeduplicado(`report_voted:${reporteIds[0]}:${tipo}`, {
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
        setErroMsg(
          err instanceof ApiError ? err.message : 'Não foi possível registrar seu voto.',
        );
      } finally {
        setVotandoIds((prev) => {
          const proximo = new Set(prev);
          for (const id of reporteIds) proximo.delete(id);
          return proximo;
        });
      }
    },
    [recarregarMapa, refreshPerfil, registrarEventoUsoDeduplicado],
  );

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

  const handleSelecionarAlvoFeed = useCallback(
    (item: ItemFeedReporte) => {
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
    },
    [todasEstacoes],
  );

  const handleSelectLinhaFiltro = useCallback(
    (id: number | null) => {
      setLinhaFiltroId(id);
      if (id !== null) setLinhaIdSelecionada(id);
      const linhaObj = linhas.find((l) => l.id === id);
      registrarEventoUsoDeduplicado(`line_filtered:${id ?? 'all'}`, {
        categoria: 'uso',
        nome: 'line_filtered',
        propriedades: {
          linha_id: id,
          linha_nome: linhaObj ? formatarNomeLinhaCurto(linhaObj.nome) : 'Todas',
        },
      });
    },
    [linhas, registrarEventoUsoDeduplicado],
  );

  const handleAbrirReportesFeed = useCallback(() => {
    setAgoraMs(Date.now());
    feed.abrirFeed();
    void carregarReportesGlobais();
  }, [feed, carregarReportesGlobais]);

  const handleConfirmarGrupoVoid = useCallback(
    (ids: string[], tipo: TipoConfirmacao) => {
      void handleConfirmacaoGrupo(ids, tipo);
    },
    [handleConfirmacaoGrupo],
  );

  const handleRefreshGeral = useCallback(() => {
    void recarregarMapa();
    setRefreshTick((t) => t + 1);
  }, [recarregarMapa]);

  const handleAbrirReporteFab = useCallback(() => {
    const estavaFechado = !drawerAbertoRef.current;
    abrirDrawerComTransicao(abaAtiva);
    if (estavaFechado) {
      registrarEventoUsoDeduplicado(
        `report_drawer_opened:fab:${abaAtiva}:${estacaoIdEfetiva ?? 'none'}`,
        {
          categoria: 'uso',
          nome: 'report_drawer_opened',
          propriedades: {
            origem: 'fab',
            aba: abaAtiva,
            estacao_id: estacaoIdEfetiva,
          },
        },
      );
    }
  }, [abaAtiva, abrirDrawerComTransicao, estacaoIdEfetiva, registrarEventoUsoDeduplicado]);

  const handleFecharDrawer = useCallback(() => {
    setDrawerAberto(false);
  }, []);

  const handleSelectEstacaoContextoDrawer = useCallback(
    (est: EstacaoMapa, lin: LinhaMapa) => {
      setEstacaoIdSelecionada(est.id);
      setLinhaIdSelecionada(lin.id);
      setTremIdSelecionado(null);
      setSentidoTrem('');
      registrarEventoUsoDeduplicado(`station_selected:${est.id}:drawer`, {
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
    },
    [registrarEventoUsoDeduplicado],
  );

  const handleChangeLinhaIdDrawer = useCallback((id: number) => {
    setLinhaIdSelecionada(id);
    setTremIdSelecionado(null);
  }, []);

  const handleChangeSentidoTremDrawer = useCallback((s: string) => {
    setSentidoTrem(s);
    setTremIdSelecionado(null);
  }, []);

  const handleChangeIdVagaoDrawer = useCallback((v: string) => {
    setIdVagao(v);
    setTremIdSelecionado(null);
  }, []);

  const handleEnviarEstacaoDrawer = useCallback(
    (st: StatusEstacao) => {
      void enviarReporteEstacao(st);
    },
    [enviarReporteEstacao],
  );

  const handleEnviarTremDrawer = useCallback(
    (st: StatusTrem[]) => {
      void enviarReporteTrem(st);
    },
    [enviarReporteTrem],
  );

  const handleEnviarLinhaDrawer = useCallback(
    (st: StatusLinha, trecho?: TrechoViaSingela) => {
      void enviarReporteLinha(st, trecho);
    },
    [enviarReporteLinha],
  );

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
        onAbrirReportesProximos={handleAbrirReportesFeed}
        onFecharReportesProximos={feed.fecharFeed}
        onConfirmarGrupo={handleConfirmarGrupoVoid}
        onSelecionarAlvoFeed={handleSelecionarAlvoFeed}
        onRefresh={handleRefreshGeral}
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
        linhas={linhas}
        linhaFiltroId={linhaFiltroId}
        isMobile={isMobile}
        onSelectLinha={handleSelectLinhaFiltro}
      />

      {/* Área Principal do Mapa — monta imediatamente para paralelizar tiles e API */}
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
        <MapaMetrorec
          linhas={linhas}
          linhaFiltroId={linhaFiltroId}
          estacaoSelecionadaId={estacaoIdEfetiva}
          tremSelecionadoId={tremAlvoEfetivo?.id ?? null}
          userCoords={geo.coords}
          centroFoco={centroFocoEfetivo}
          onSelectEstacao={handleSelectEstacao}
          onSelectTrem={handleSelectTrem}
          focoTrigger={focoTrigger}
        />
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
          <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}
          >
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
        onAbrirReportes={handleAbrirReportesFeed}
        onFecharReportes={feed.fecharFeed}
        onConfirmarGrupo={handleConfirmarGrupoVoid}
        onSelecionarAlvoFeed={handleSelecionarAlvoFeed}
        onAbrirReporte={handleAbrirReporteFab}
        onCentralizarGPS={handleCentralizarGPS}
      />

      {drawerMontado && (
        <Suspense fallback={null}>
          <DrawerReporte
            open={drawerAberto}
            isMobile={isMobile}
            abaAtiva={abaAtiva}
            linhas={linhas}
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
            onClose={handleFecharDrawer}
            onChangeAba={setAbaAtiva}
            onSelectEstacaoContexto={handleSelectEstacaoContextoDrawer}
            onChangeLinhaId={handleChangeLinhaIdDrawer}
            onChangeSentidoTrem={handleChangeSentidoTremDrawer}
            onChangeIdVagao={handleChangeIdVagaoDrawer}
            onEnviarEstacao={handleEnviarEstacaoDrawer}
            onEnviarTrem={handleEnviarTremDrawer}
            onEnviarLinha={handleEnviarLinhaDrawer}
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
