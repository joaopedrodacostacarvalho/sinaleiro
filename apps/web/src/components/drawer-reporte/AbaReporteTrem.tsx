import { memo, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Check } from '@mui/icons-material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../../api/mapa';
import { StatusTrem } from '../../api/types';
import {
  getVisualTrem,
  VISUAL_STATUS_TREM,
} from '../../constants/statusVisual';
import {
  formatarLabelSentido,
  formatarNomeLinhaCurto,
  resolverLinhaIdParaSentido,
} from '../../utils/metrorecFormatters';
import { StatusIcon } from '../StatusIcon';
import {
  getCondicaoButtonSx,
  getStatusCardSx,
  statusCardOverlineSx,
} from './drawerReporte.styles';

const STATUS_OPERACIONAIS_TREM: StatusTrem[] = [
  StatusTrem.NORMAL,
  StatusTrem.SAIU_ESTACAO,
  StatusTrem.PARADO,
  StatusTrem.ATRASO,
  StatusTrem.NO_RECUO,
  StatusTrem.AVARIADO,
];

const CONDICOES_BORDO_TREM: StatusTrem[] = [
  StatusTrem.LOTADO,
  StatusTrem.AR_CONDICIONADO_QUEBRADO,
];

interface AbaReporteTremProps {
  linhas: LinhaMapa[];
  todasEstacoes: Array<{ estacao: EstacaoMapa; linha: LinhaMapa }>;
  estacaoAtual: EstacaoMapa | null;
  linhaAtual: LinhaMapa | null;
  tremAlvo: TremMapa | null;
  sentidosDisponiveis: string[];
  sentidoTremEfetivo: string;
  idVagao: string;
  reputacaoAtual: number;
  enviandoReporte: boolean;
  onSelectEstacaoContexto: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onChangeLinhaId: (linhaId: number) => void;
  onChangeSentidoTrem: (sentido: string) => void;
  onChangeIdVagao: (vagao: string) => void;
  onSolicitarConfirmacao: (
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) => void;
  onEnviarTrem: (statuses: StatusTrem[]) => void;
}

export const AbaReporteTrem = memo(function AbaReporteTrem({
  linhas,
  todasEstacoes,
  estacaoAtual,
  linhaAtual,
  tremAlvo,
  sentidosDisponiveis,
  sentidoTremEfetivo,
  idVagao,
  reputacaoAtual,
  enviandoReporte,
  onSelectEstacaoContexto,
  onChangeLinhaId,
  onChangeSentidoTrem,
  onChangeIdVagao,
  onSolicitarConfirmacao,
  onEnviarTrem,
}: AbaReporteTremProps) {
  const [editandoTrajeto, setEditandoTrajeto] = useState(false);
  const [operacional, setOperacional] = useState<StatusTrem | null>(null);
  const [condicoesBordo, setCondicoesBordo] = useState<StatusTrem[]>([]);

  const todasEstacoesUnicas = useMemo(() => {
    const porId = new Map<number, { estacao: EstacaoMapa; linha: LinhaMapa }>();
    for (const item of todasEstacoes) {
      if (!porId.has(item.estacao.id)) {
        porId.set(item.estacao.id, item);
      }
    }
    return Array.from(porId.values());
  }, [todasEstacoes]);

  const visualTremAtual = tremAlvo
    ? getVisualTrem(tremAlvo.status_efetivo)
    : null;

  const exibeCamposTrajeto =
    editandoTrajeto || !estacaoAtual || !linhaAtual || !sentidoTremEfetivo;

  const bloqueiaCondicoesBordo =
    operacional === StatusTrem.NORMAL || operacional === StatusTrem.AVARIADO;

  const statusesSelecionados: StatusTrem[] = [
    ...(operacional ? [operacional] : []),
    ...condicoesBordo,
  ];

  function toggleOperacional(status: StatusTrem) {
    const proximo = operacional === status ? null : status;
    setOperacional(proximo);
    if (proximo === StatusTrem.NORMAL || proximo === StatusTrem.AVARIADO) {
      setCondicoesBordo([]);
    }
  }

  function toggleCondicaoBordo(status: StatusTrem) {
    if (bloqueiaCondicoesBordo) return;
    setCondicoesBordo((atuais) =>
      atuais.includes(status)
        ? atuais.filter((s) => s !== status)
        : [...atuais, status],
    );
  }

  function handleConfirmarEnvio() {
    if (statusesSelecionados.length === 0) return;

    const prefixoTrem = idVagao.trim() || tremAlvo?.id_vagao || '';
    const alvoLabel = [
      prefixoTrem ? `Trem ${prefixoTrem}` : 'Trem',
      sentidoTremEfetivo
        ? `sentido ${formatarLabelSentido(sentidoTremEfetivo)}`
        : '',
      estacaoAtual ? `em ${estacaoAtual.nome}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const resumoCondicoes = statusesSelecionados
      .map((st) => VISUAL_STATUS_TREM[st].label)
      .join(' + ');

    const listaParaEnviar = [...statusesSelecionados];
    onSolicitarConfirmacao(alvoLabel, resumoCondicoes, () => {
      setOperacional(null);
      setCondicoesBordo([]);
      onEnviarTrem(listaParaEnviar);
    });
  }

  return (
    <Stack spacing={1.5}>
      {!exibeCamposTrajeto ? (
        <Paper
          variant="outlined"
          sx={{
            px: 1.5,
            py: 1,
            borderRadius: 2,
            bgcolor: 'action.hover',
          }}
        >
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
                {estacaoAtual.nome} · {formatarNomeLinhaCurto(linhaAtual.nome)}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                Sentido {formatarLabelSentido(sentidoTremEfetivo)}
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={() => setEditandoTrajeto(true)}
              sx={{ textTransform: 'none', fontWeight: 700, flexShrink: 0 }}
            >
              Alterar
            </Button>
          </Stack>
        </Paper>
      ) : (
        <Stack spacing={1.25}>
          {todasEstacoesUnicas.length > 0 && (
            <FormControl fullWidth size="small">
              <InputLabel>Estação do avistamento</InputLabel>
              <Select
                label="Estação do avistamento"
                value={estacaoAtual?.id ?? ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const encontrada = todasEstacoesUnicas.find(
                    (item) => item.estacao.id === id,
                  );
                  if (encontrada) {
                    onSelectEstacaoContexto(encontrada.estacao, encontrada.linha);
                  }
                }}
              >
                {todasEstacoesUnicas.map(({ estacao, linha }) => (
                  <MenuItem key={estacao.id} value={estacao.id}>
                    {estacao.nome} ({formatarNomeLinhaCurto(linha.nome)})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl fullWidth size="small">
            <InputLabel>Linha</InputLabel>
            <Select
              label="Linha"
              value={linhaAtual?.id ?? ''}
              onChange={(e) => onChangeLinhaId(Number(e.target.value))}
            >
              {linhas.map((l) => (
                <MenuItem key={l.id} value={l.id}>
                  {formatarNomeLinhaCurto(l.nome)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Sentido / Destino</InputLabel>
            <Select
              label="Sentido / Destino"
              value={sentidoTremEfetivo}
              onChange={(e) => {
                const novoSentido = e.target.value;
                onChangeSentidoTrem(novoSentido);
                const novaLinhaId = resolverLinhaIdParaSentido(
                  novoSentido,
                  linhas,
                  linhaAtual?.id ?? null,
                );
                if (novaLinhaId != null) {
                  onChangeLinhaId(novaLinhaId);
                }
              }}
            >
              {sentidosDisponiveis.map((sentido) => (
                <MenuItem key={sentido} value={sentido}>
                  Sentido {formatarLabelSentido(sentido)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {estacaoAtual && linhaAtual && sentidoTremEfetivo && (
            <Button
              size="small"
              onClick={() => setEditandoTrajeto(false)}
              sx={{ alignSelf: 'flex-end', textTransform: 'none', fontWeight: 700 }}
            >
              Concluir trajeto
            </Button>
          )}
        </Stack>
      )}

      <TextField
        size="small"
        label="Prefixo / Vagão (opcional)"
        placeholder="Ex.: TUE-04"
        value={idVagao}
        onChange={(e) => onChangeIdVagao(e.target.value)}
        helperText={
          reputacaoAtual < 10
            ? 'Reputação < 10: associa a um trem já ativo na linha/sentido.'
            : 'Reputação ≥ 10: registra trem inédito ou atualiza existente.'
        }
      />

      {tremAlvo && visualTremAtual && (
        <Box sx={getStatusCardSx(visualTremAtual.color)}>
          <Typography variant="caption" color="text.secondary" sx={statusCardOverlineSx}>
            Situação atual do trem
          </Typography>
          <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
            <StatusIcon
              iconKey={visualTremAtual.iconKey}
              color={visualTremAtual.color}
            />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Trem {tremAlvo.id_vagao ? `(${tremAlvo.id_vagao})` : ''}:{' '}
              {visualTremAtual.label}
            </Typography>
          </Stack>
        </Box>
      )}

      <Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
          Circulação (escolha até 1)
        </Typography>
        <Stack spacing={0.75}>
          {STATUS_OPERACIONAIS_TREM.map((status) => {
            const cfg = VISUAL_STATUS_TREM[status];
            const selecionado = operacional === status;
            return (
              <Button
                key={status}
                variant={selecionado ? 'contained' : 'outlined'}
                fullWidth
                aria-pressed={selecionado}
                disabled={enviandoReporte}
                startIcon={
                  <StatusIcon
                    iconKey={cfg.iconKey}
                    color={selecionado ? '#ffffff' : cfg.color}
                  />
                }
                endIcon={selecionado ? <Check fontSize="small" /> : undefined}
                onClick={() => toggleOperacional(status)}
                sx={
                  selecionado
                    ? {
                      justifyContent: 'flex-start',
                      py: 1,
                      px: 1.5,
                      borderRadius: 2.5,
                      fontWeight: 700,
                      bgcolor: cfg.color,
                      color: '#ffffff',
                      '&:hover': { bgcolor: cfg.color },
                    }
                    : { ...getCondicaoButtonSx(cfg), py: 1 }
                }
              >
                <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
                  {cfg.label}
                </Box>
              </Button>
            );
          })}
        </Stack>
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
          Condições a bordo (combináveis)
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {CONDICOES_BORDO_TREM.map((status) => {
            const cfg = VISUAL_STATUS_TREM[status];
            const selecionado = condicoesBordo.includes(status);
            return (
              <Chip
                key={status}
                clickable
                disabled={bloqueiaCondicoesBordo || enviandoReporte}
                aria-pressed={selecionado}
                icon={
                  <StatusIcon
                    iconKey={cfg.iconKey}
                    color={selecionado ? '#ffffff' : cfg.color}
                    fontSize="small"
                  />
                }
                label={cfg.label}
                onClick={() => toggleCondicaoBordo(status)}
                variant={selecionado ? 'filled' : 'outlined'}
                sx={{
                  fontWeight: 700,
                  borderRadius: 2,
                  py: 2,
                  px: 0.5,
                  borderColor: cfg.borderColor,
                  bgcolor: selecionado ? cfg.color : cfg.bgColor,
                  color: selecionado ? '#ffffff' : 'text.primary',
                  '&:hover': {
                    bgcolor: selecionado ? cfg.color : cfg.bgColor,
                  },
                }}
              />
            );
          })}
        </Stack>
      </Box>

      <Button
        variant="contained"
        color="primary"
        fullWidth
        size="large"
        disabled={
          enviandoReporte ||
          !sentidoTremEfetivo ||
          !estacaoAtual ||
          statusesSelecionados.length === 0
        }
        onClick={handleConfirmarEnvio}
        sx={{ fontWeight: 800, borderRadius: 2.5, py: 1.15 }}
      >
        {statusesSelecionados.length > 1
          ? `Reportar (${statusesSelecionados.length} condições)`
          : 'Reportar condição do trem'}
      </Button>
    </Stack>
  );
});
