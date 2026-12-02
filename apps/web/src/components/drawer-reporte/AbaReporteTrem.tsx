import {
  Box,
  Button,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { EstacaoMapa, LinhaMapa, TremMapa } from '../../api/mapa';
import {
  StatusTrem,
  TipoConfirmacao,
  type Reporte,
} from '../../api/types';
import {
  getVisualTrem,
  VISUAL_STATUS_TREM,
} from '../../constants/statusVisual';
import {
  formatarLabelSentido,
  formatarNomeLinhaCurto,
  resolverLinhaIdParaSentido,
} from '../../utils/metrorecFormatters';
import { ListaReportesAtivos } from '../ListaReportesAtivos';
import { StatusIcon } from '../StatusIcon';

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
  reportesAtivos: Reporte[];
  loadingReportes: boolean;
  enviandoReporte: boolean;
  usuarioAtualId?: string;
  votandoId: string | null;
  agoraMs: number;
  onSelectEstacaoContexto: (estacao: EstacaoMapa, linha: LinhaMapa) => void;
  onChangeLinhaId: (linhaId: number) => void;
  onChangeSentidoTrem: (sentido: string) => void;
  onChangeIdVagao: (vagao: string) => void;
  onSolicitarConfirmacao: (
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) => void;
  onEnviarTrem: (status: StatusTrem) => void;
  onConfirmarReporte: (reporteId: string, tipo: TipoConfirmacao) => void;
}

export function AbaReporteTrem({
  linhas,
  todasEstacoes,
  estacaoAtual,
  linhaAtual,
  tremAlvo,
  sentidosDisponiveis,
  sentidoTremEfetivo,
  idVagao,
  reputacaoAtual,
  reportesAtivos,
  loadingReportes,
  enviandoReporte,
  usuarioAtualId,
  votandoId,
  agoraMs,
  onSelectEstacaoContexto,
  onChangeLinhaId,
  onChangeSentidoTrem,
  onChangeIdVagao,
  onSolicitarConfirmacao,
  onEnviarTrem,
  onConfirmarReporte,
}: AbaReporteTremProps) {
  const visualTremAtual = tremAlvo
    ? getVisualTrem(tremAlvo.status_efetivo)
    : null;

  return (
    <Stack spacing={2}>
      {todasEstacoes.length > 0 && (
        <FormControl fullWidth size="small">
          <InputLabel>Estação do avistamento</InputLabel>
          <Select
            label="Estação do avistamento"
            value={estacaoAtual?.id ?? ''}
            onChange={(e) => {
              const id = Number(e.target.value);
              const encontrada = todasEstacoes.find(
                (item) => item.estacao.id === id,
              );
              if (encontrada) {
                onSelectEstacaoContexto(encontrada.estacao, encontrada.linha);
              }
            }}
          >
            {todasEstacoes.map(({ estacao, linha }) => (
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

      <TextField
        size="small"
        label="Prefixo / Vagão (opcional)"
        placeholder="Ex.: TUE-04"
        value={idVagao}
        onChange={(e) => onChangeIdVagao(e.target.value)}
        helperText={
          reputacaoAtual < 10
            ? 'Reputação < 10: seu reporte será associado a um trem já ativo nesta linha/sentido.'
            : 'Reputação ≥ 10: você pode registrar um trem inédito ou atualizar um existente.'
        }
      />

      {tremAlvo && visualTremAtual && (
        <Box
          sx={{
            px: 1.5,
            py: 1.25,
            borderRadius: 2,
            bgcolor: 'grey.100',
            borderLeft: '4px solid',
            borderColor: visualTremAtual.color,
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: 'block',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.4,
              fontSize: 10.5,
            }}
          >
            Situação atual do trem
          </Typography>
          <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
            <StatusIcon
              iconKey={visualTremAtual.iconKey}
              color={visualTremAtual.color}
            />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Trem ativo {tremAlvo.id_vagao ? `(${tremAlvo.id_vagao})` : ''}:{' '}
              {visualTremAtual.label}
            </Typography>
          </Stack>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mt: 0.5 }}
          >
            Sentido {formatarLabelSentido(tremAlvo.sentido)}
          </Typography>
        </Box>
      )}

      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Condição do trem
      </Typography>

      <Stack spacing={1}>
        {(Object.keys(VISUAL_STATUS_TREM) as StatusTrem[]).map((status) => {
          const cfg = VISUAL_STATUS_TREM[status];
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

          return (
            <Button
              key={status}
              variant="outlined"
              fullWidth
              disabled={enviandoReporte || !sentidoTremEfetivo || !estacaoAtual}
              startIcon={<StatusIcon iconKey={cfg.iconKey} color={cfg.color} />}
              onClick={() =>
                onSolicitarConfirmacao(alvoLabel, cfg.label, () =>
                  onEnviarTrem(status),
                )
              }
              sx={{
                justifyContent: 'flex-start',
                py: 1.1,
                borderColor: cfg.borderColor,
                color: '#111827',
                fontWeight: 600,
                '&:hover': { bgcolor: cfg.bgColor, borderColor: cfg.color },
              }}
            >
              {cfg.label}
            </Button>
          );
        })}
      </Stack>

      <Divider />

      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Reportes ativos deste trem (valide com seu voto)
      </Typography>

      <ListaReportesAtivos
        tipo="TREM"
        reportes={reportesAtivos}
        loading={loadingReportes}
        usuarioAtualId={usuarioAtualId}
        votandoId={votandoId}
        agoraMs={agoraMs}
        mensagemVazio="Nenhum reporte ativo para este trem no momento."
        onConfirmar={onConfirmarReporte}
      />
    </Stack>
  );
}
