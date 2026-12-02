import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Fab,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Close, DirectionsSubway, MyLocation } from '@mui/icons-material';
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
import { DrawerReporte, type AbaReporte } from '../components/DrawerReporte';
import { FiltroLinhasBar } from '../components/FiltroLinhasBar';
import { MapaMetrorec } from '../components/MapaMetrorec';
import { SinaleiroAppBar } from '../components/SinaleiroAppBar';
import {
  getVisualEstacao,
  getVisualTrem,
} from '../constants/statusVisual';
import { useEstacoesProximas } from '../hooks/estacoesProximas';
import { useGeolocation } from '../hooks/useGeolocation';
import { useMapaRealtime } from '../hooks/useMapaRealtime';
import { useAuth } from '../auth/useAuth';
import { ApiError } from '../api/client';
import {
  formatarNomeLinhaCurto,
  resolverLinhaIdParaSentido,
} from '../utils/metrorecFormatters';
import { registrarEvento, registrarNps } from '../lib/telemetry';

const NPS_RESPONDIDO_KEY = 'sinaleiro_nps_enviado';

export function Home() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, perfil, syncError, refreshPerfil, signOutUser } = useAuth();
  const geo = useGeolocation();
  const { proximas } = useEstacoesProximas(geo.coords);

  const [erroMsg, setErroMsg] = useState<string | null>(null);
  const handleErroMapa = useCallback((msg: string) => setErroMsg(msg), []);
  const { mapa, loadingMapa, sseConectado, recarregarMapa } = useMapaRealtime(handleErroMapa);

  const [linhaFiltroId, setLinhaFiltroId] = useState<number | null>(null);
  const [centroFoco, setCentroFoco] = useState<[number, number] | null>(null);
  const [focoInicialAplicado, setFocoInicialAplicado] = useState(false);

  // Seleção contextual no Drawer
  const [drawerAberto, setDrawerAberto] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<AbaReporte>('ESTACAO');
  const [estacaoIdSelecionada, setEstacaoIdSelecionada] = useState<number | null>(null);
  const [linhaIdSelecionada, setLinhaIdSelecionada] = useState<number | null>(null);
  const [tremIdSelecionado, setTremIdSelecionado] = useState<string | null>(null);

  // Campos de reporte de Trem
  const [sentidoTrem, setSentidoTrem] = useState<string>('');
  const [idVagao, setIdVagao] = useState<string>('');

  // Reportes ativos (do alvo no Drawer) e reportes das estações próximas
  const [reportesState, setReportesState] = useState<{
    chave: string;
    lista: Reporte[];
  }>({ chave: '', lista: [] });
  const [chaveCarregando, setChaveCarregando] = useState<string | null>(null);
  const [reportesProximos, setReportesProximos] = useState<Reporte[]>([]);
  const [loadingReportesProximos, setLoadingReportesProximos] = useState(false);
  const [erroReportesProximos, setErroReportesProximos] = useState<string | null>(null);

  const [enviandoReporte, setEnviandoReporte] = useState(false);
  const [votandoId, setVotandoId] = useState<string | null>(null);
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

  const registradoRef = useRef(false);

  useEffect(() => {
    if (registradoRef.current) return;
    registradoRef.current = true;
    registrarEvento(
      { categoria: 'uso', nome: 'map_viewed' },
      { unicoNaSessao: true },
    );
  }, []);

  useEffect(() => {
    if (!drawerAberto) return;
    const timer = window.setInterval(() => setAgoraMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [drawerAberto]);

  const buscarReportesProximos = useCallback(async () => {
    if (proximas.length === 0) {
      setReportesProximos([]);
      setErroReportesProximos(null);
      return;
    }

    setLoadingReportesProximos(true);
    setErroReportesProximos(null);
    try {
      const resultados = await Promise.allSettled(
        proximas.map((p) => fetchReportesAtivos('estacao', p.estacao.id)),
      );
      const consolidados: Reporte[] = [];
      let todasFalharam = true;

      for (const res of resultados) {
        if (res.status === 'fulfilled') {
          todasFalharam = false;
          consolidados.push(...res.value);
        }
      }

      if (todasFalharam) {
        setErroReportesProximos('Não foi possível carregar os reportes das estações próximas.');
      }
      setReportesProximos(consolidados);
    } catch {
      setErroReportesProximos('Não foi possível carregar os reportes das estações próximas.');
    } finally {
      setLoadingReportesProximos(false);
    }
  }, [proximas]);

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

  const centroFocoEfetivo: [number, number] | null =
    centroFoco ??
    (!focoInicialAplicado && proximas.length > 0
      ? [Number(proximas[0].estacao.latitude), Number(proximas[0].estacao.longitude)]
      : null);

  const estacaoAlvoId = abaAtiva === 'ESTACAO' ? (contextoAtual.estacao?.id ?? null) : null;
  const linhaAlvoId = abaAtiva === 'LINHA' ? (contextoAtual.linha?.id ?? null) : null;
  const tremAlvoId = abaAtiva === 'TREM' ? (tremAlvoEfetivo?.id ?? null) : null;

  const alvoReporte =
    abaAtiva === 'ESTACAO' ? 'estacao' : abaAtiva === 'LINHA' ? 'linha' : 'trem';
  const alvoIdReporte =
    abaAtiva === 'ESTACAO'
      ? estacaoAlvoId
      : abaAtiva === 'LINHA'
        ? linhaAlvoId
        : tremAlvoId;
  const chaveReporteAtual =
    drawerAberto && alvoIdReporte != null ? `${alvoReporte}:${alvoIdReporte}` : '';

  useEffect(() => {
    if (!chaveReporteAtual || alvoIdReporte == null) return;

    let ativo = true;
    const buscarReportes = async () => {
      setChaveCarregando(chaveReporteAtual);
      try {
        const lista = await fetchReportesAtivos(alvoReporte, alvoIdReporte);
        if (ativo) setReportesState({ chave: chaveReporteAtual, lista });
      } catch {
        if (ativo) setReportesState({ chave: chaveReporteAtual, lista: [] });
      } finally {
        if (ativo) {
          setChaveCarregando((atual) => (atual === chaveReporteAtual ? null : atual));
        }
      }
    };

    void buscarReportes();
    return () => {
      ativo = false;
    };
  }, [chaveReporteAtual, alvoReporte, alvoIdReporte, refreshTick]);

  const reportesAtivos =
    reportesState.chave === chaveReporteAtual ? reportesState.lista : [];
  const loadingReportes =
    Boolean(chaveReporteAtual) && chaveCarregando === chaveReporteAtual;

  const todasEstacoes = (mapa?.linhas ?? []).flatMap((linha) =>
    (linha.estacoes ?? []).map((est) => ({ estacao: est, linha })),
  );

  function handleSelectEstacao(estacao: EstacaoMapa, linha: LinhaMapa) {
    setEstacaoIdSelecionada(estacao.id);
    setLinhaIdSelecionada(linha.id);
    setTremIdSelecionado(null);
    setSentidoTrem('');
    setAbaAtiva('ESTACAO');
    setFocoInicialAplicado(true);
    setCentroFoco([Number(estacao.latitude), Number(estacao.longitude)]);
    setDrawerAberto(true);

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
  }

  function handleSelectTrem(trem: TremMapa, linha: LinhaMapa) {
    setLinhaIdSelecionada(linha.id);
    setTremIdSelecionado(trem.id);
    setSentidoTrem(trem.sentido);
    setIdVagao(trem.id_vagao ?? '');
    if (trem.estacao_atual_id != null) {
      setEstacaoIdSelecionada(trem.estacao_atual_id);
    }
    setAbaAtiva('TREM');
    setDrawerAberto(true);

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
  }

  function handleCentralizarGPS() {
    if (geo.coords) {
      setFocoInicialAplicado(true);
      setCentroFoco([geo.coords.lat, geo.coords.lng]);
      if (proximas.length > 0) {
        setEstacaoIdSelecionada(proximas[0].estacao.id);
        setLinhaIdSelecionada(proximas[0].estacao.linha_id);
        setTremIdSelecionado(null);
        setDrawerAberto(true);
      }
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

      setSnackbar(
        criado.confianca < 15
          ? {
            severidade: 'info',
            mensagem:
              criado.confianca === 0
                ? `Reporte enviado para ${estacaoAlvo.nome}! Como você está a mais de 2 km da estação, ele aguardará confirmação de passageiros no local.`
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
  }

  async function enviarReporteTrem(status: StatusTrem) {
    if (!sentidoTremEfetivo) return;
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
      const criado = await criarReporte({
        tipo: TipoReporte.TREM,
        linha_id: linhaDestinoId,
        estacao_id: estacaoAvistamento?.id,
        sentido: sentidoTremEfetivo,
        id_vagao: idVagao.trim() || undefined,
        status_trem: status,
        latitude: geo.coords?.lat,
        longitude: geo.coords?.lng,
      });

      registrarEvento({
        categoria: 'uso',
        nome: 'report_submitted',
        propriedades: {
          tipo: 'TREM',
          status,
          estacao_id: estacaoAvistamento?.id,
          linha_id: linhaDestinoId,
          confianca: criado.confianca,
        },
      });

      if (criado.trem_id) setTremIdSelecionado(criado.trem_id);
      setDrawerAberto(false);
      if (estacaoAvistamento) {
        setFocoInicialAplicado(true);
        setCentroFoco([
          Number(estacaoAvistamento.latitude),
          Number(estacaoAvistamento.longitude),
        ]);
      }

      setSnackbar(
        criado.confianca < 10
          ? {
            severidade: 'info',
            mensagem:
              criado.confianca === 0
                ? 'Reporte de trem enviado! Como sua localização está a mais de 2 km da estação, o trem aparecerá no mapa assim que outro passageiro confirmar.'
                : `Reporte de trem registrado (confiança ${criado.confianca}%). Aguardando confirmação para exibir no mapa.`,
          }
          : {
            severidade: 'success',
            mensagem: estacaoAvistamento
              ? `Trem (${getVisualTrem(status).label}) avistado em ${estacaoAvistamento.nome}!`
              : `Reporte de trem (${getVisualTrem(status).label}) registrado!`,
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

  async function handleConfirmacao(reporteId: string, tipo: TipoConfirmacao) {
    setVotandoId(reporteId);
    setErroMsg(null);
    try {
      await confirmarReporte(
        reporteId,
        tipo,
        geo.coords ? { latitude: geo.coords.lat, longitude: geo.coords.lng } : undefined,
      );

      registrarEvento({
        categoria: 'uso',
        nome: 'report_voted',
        propriedades: {
          reporte_id: reporteId,
          tipo_voto: tipo === TipoConfirmacao.CONFIRMAR ? 'CONFIRMAR' : 'DISCORDAR',
        },
      });

      setSnackbar({
        severidade: 'success',
        mensagem:
          tipo === TipoConfirmacao.CONFIRMAR
            ? 'Reporte confirmado!'
            : 'Discordância registrada.',
      });
      void recarregarMapa();
      setRefreshTick((t) => t + 1);
      await refreshPerfil();
    } catch (err) {
      setErroMsg(err instanceof ApiError ? err.message : 'Não foi possível registrar seu voto.');
    } finally {
      setVotandoId(null);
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

  function handleSelecionarEstacaoProxima(estacaoId: number, linhaId: number) {
    const match = todasEstacoes.find((x) => x.estacao.id === estacaoId);
    if (!match) return;
    handleSelectEstacao(match.estacao, match.linha ?? ({ id: linhaId } as LinhaMapa));
  }

  return (
    <Box sx={{ position: 'relative', width: '100vw', height: '100dvh', overflow: 'hidden' }}>
      <SinaleiroAppBar
        user={user}
        perfil={perfil}
        sseConectado={sseConectado}
        isMobile={isMobile}
        proximas={proximas}
        reportesProximos={reportesProximos}
        loadingReportesProximos={loadingReportesProximos}
        erroReportesProximos={erroReportesProximos}
        votandoId={votandoId}
        agoraMs={agoraMs}
        onAbrirReportesProximos={() => {
          setAgoraMs(Date.now());
          void buscarReportesProximos();
        }}
        onConfirmarReporte={(id, tipo) => void handleConfirmacao(id, tipo)}
        onSelecionarEstacaoProxima={handleSelecionarEstacaoProxima}
        onRefresh={() => {
          void recarregarMapa();
          setRefreshTick((t) => t + 1);
        }}
        onSignOut={signOutUser}
      />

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
          bottom: 0,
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

      {/* Botões Flutuantes Inferiores */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          position: 'fixed',
          bottom: 20,
          right: 16,
          zIndex: 1000,
        }}
      >
        <Fab
          variant="extended"
          color="primary"
          onClick={() => {
            setDrawerAberto(true);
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
        >
          <DirectionsSubway sx={{ mr: 1 }} />
          Reportar agora
        </Fab>

        <Fab color="default" aria-label="Minha localização" onClick={handleCentralizarGPS}>
          <MyLocation />
        </Fab>
      </Stack>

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
        usuarioAtualId={perfil?.usuario.id}
        reportesAtivos={reportesAtivos}
        loadingReportes={loadingReportes}
        enviandoReporte={enviandoReporte}
        votandoId={votandoId}
        agoraMs={agoraMs}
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
        onConfirmarReporte={(id, tipo) => void handleConfirmacao(id, tipo)}
      />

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
