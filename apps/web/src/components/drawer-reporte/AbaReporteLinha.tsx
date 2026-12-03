import { useMemo } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { SwapHoriz } from '@mui/icons-material';
import type { EstacaoMapa, LinhaMapa } from '../../api/mapa';
import {
  StatusLinha,
  type TrechoViaSingela,
} from '../../api/types';
import {
  getVisualLinha,
  VISUAL_STATUS_LINHA,
} from '../../constants/statusVisual';
import { formatarNomeLinhaCurto } from '../../utils/metrorecFormatters';
import {
  ESTACOES_INTEGRACAO_SUL,
  ESTACOES_TRONCO_CENTRO,
  ordenarEstacoesTrilho,
} from '../mapa/metrorecMapaConfig';
import { StatusIcon } from '../StatusIcon';
import {
  getCondicaoButtonSx,
  getStatusCardSx,
  statusCardOverlineSx,
} from './drawerReporte.styles';

interface AbaReporteLinhaProps {
  linhas: LinhaMapa[];
  todasEstacoes: Array<{ estacao: EstacaoMapa; linha: LinhaMapa }>;
  linhaAtual: LinhaMapa | null;
  selecionandoViaSingela: boolean;
  estacaoDeId: number | '';
  estacaoParaId: number | '';
  enviandoReporte: boolean;
  onChangeLinhaId: (linhaId: number) => void;
  onToggleViaSingela: () => void;
  onLimparViaSingela: () => void;
  onChangeEstacaoDeId: (id: number | '') => void;
  onChangeEstacaoParaId: (id: number | '') => void;
  onSolicitarConfirmacao: (
    tituloAlvo: string,
    rotuloStatus: string,
    acaoConfirmada: () => void,
  ) => void;
  onEnviarLinha: (status: StatusLinha, trecho?: TrechoViaSingela) => void;
}

export function AbaReporteLinha({
  linhas,
  todasEstacoes,
  linhaAtual,
  selecionandoViaSingela,
  estacaoDeId,
  estacaoParaId,
  enviandoReporte,
  onChangeLinhaId,
  onToggleViaSingela,
  onLimparViaSingela,
  onChangeEstacaoDeId,
  onChangeEstacaoParaId,
  onSolicitarConfirmacao,
  onEnviarLinha,
}: AbaReporteLinhaProps) {
  const visualLinhaAtual = linhaAtual
    ? getVisualLinha(linhaAtual.status_efetivo)
    : null;

  const estacoesSelecaoLinha = useMemo(() => {
    if (!linhaAtual) return [];
    const mapaUnico = new Map<number, EstacaoMapa>();
    for (const est of linhaAtual.estacoes ?? []) {
      mapaUnico.set(est.id, est);
    }

    const lower = linhaAtual.nome.toLowerCase();
    if (lower.includes('jaboatão') || lower.includes('jaboatao')) {
      for (const item of todasEstacoes) {
        if (ESTACOES_TRONCO_CENTRO.has(item.estacao.nome)) {
          mapaUnico.set(item.estacao.id, item.estacao);
        }
      }
    } else if (lower.includes('sul')) {
      for (const item of todasEstacoes) {
        if (ESTACOES_INTEGRACAO_SUL.has(item.estacao.nome)) {
          mapaUnico.set(item.estacao.id, item.estacao);
        }
      }
    }

    return ordenarEstacoesTrilho(Array.from(mapaUnico.values()), linhaAtual.nome);
  }, [linhaAtual, todasEstacoes]);

  const trechoValido =
    typeof estacaoDeId === 'number' &&
    typeof estacaoParaId === 'number' &&
    estacaoDeId !== estacaoParaId;

  const statusLinhaAtual = linhaAtual?.status_efetivo ?? null;

  return (
    <Stack spacing={2}>
      <FormControl fullWidth size="small">
        <InputLabel id="label-select-linha">Linha</InputLabel>
        <Select
          labelId="label-select-linha"
          label="Linha"
          value={linhaAtual?.id ?? ''}
          onChange={(e) => {
            onLimparViaSingela();
            onChangeLinhaId(Number(e.target.value));
          }}
        >
          {linhas.map((l) => (
            <MenuItem key={l.id} value={l.id}>
              {formatarNomeLinhaCurto(l.nome)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {linhaAtual && visualLinhaAtual && (
        <Box sx={getStatusCardSx(visualLinhaAtual.color)}>
          <Typography variant="caption" color="text.secondary" sx={statusCardOverlineSx}>
            Situação atual da linha
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.25 }}>
            {statusLinhaAtual === StatusLinha.VIA_SINGELA ? (
              <SwapHoriz sx={{ color: visualLinhaAtual.color, fontSize: 20 }} />
            ) : (
              <StatusIcon
                iconKey={visualLinhaAtual.iconKey}
                color={visualLinhaAtual.color}
              />
            )}
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {visualLinhaAtual.label}
            </Typography>
          </Stack>
        </Box>
      )}

      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Atualizar situação da linha
      </Typography>

      <Stack spacing={1}>
        {(Object.keys(VISUAL_STATUS_LINHA) as StatusLinha[]).map((status) => {
          const cfg = VISUAL_STATUS_LINHA[status];
          const nomeLinha = linhaAtual
            ? formatarNomeLinhaCurto(linhaAtual.nome)
            : 'Linha';
          const isBotaoViaSingela = status === StatusLinha.VIA_SINGELA;
          const ativo = isBotaoViaSingela && selecionandoViaSingela;

          return (
            <Box key={status}>
              <Button
                variant={ativo ? 'contained' : 'outlined'}
                fullWidth
                disabled={enviandoReporte || !linhaAtual}
                startIcon={
                  isBotaoViaSingela ? (
                    <SwapHoriz sx={{ color: ativo ? 'common.white' : cfg.color, fontSize: 20 }} />
                  ) : (
                    <StatusIcon iconKey={cfg.iconKey} color={cfg.color} />
                  )
                }
                onClick={() => {
                  if (isBotaoViaSingela) {
                    onToggleViaSingela();
                    return;
                  }
                  onLimparViaSingela();
                  onSolicitarConfirmacao(nomeLinha, cfg.label, () =>
                    onEnviarLinha(status),
                  );
                }}
                sx={getCondicaoButtonSx(cfg, ativo)}
              >
                {cfg.label}
              </Button>

              {ativo && (
                <Paper
                  variant="outlined"
                  sx={{
                    mt: 1,
                    p: 1.5,
                    bgcolor: cfg.bgColor,
                    borderColor: cfg.borderColor,
                  }}
                >
                  <Stack spacing={1.5}>
                    <Typography
                      variant="caption"
                      sx={{ fontWeight: 700, color: 'warning.dark' }}
                    >
                      Selecione o trecho operando em via singela:
                    </Typography>

                    <FormControl fullWidth size="small">
                      <InputLabel id="label-via-singela-de">
                        De (estação inicial)
                      </InputLabel>
                      <Select
                        labelId="label-via-singela-de"
                        label="De (estação inicial)"
                        value={estacaoDeId}
                        onChange={(e) => {
                          const valor = Number(e.target.value);
                          onChangeEstacaoDeId(valor);
                          if (valor === estacaoParaId) {
                            onChangeEstacaoParaId('');
                          }
                        }}
                      >
                        {estacoesSelecaoLinha.map((est) => (
                          <MenuItem key={est.id} value={est.id}>
                            {est.nome}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth size="small">
                      <InputLabel id="label-via-singela-para">
                        Para (estação final)
                      </InputLabel>
                      <Select
                        labelId="label-via-singela-para"
                        label="Para (estação final)"
                        value={estacaoParaId}
                        onChange={(e) =>
                          onChangeEstacaoParaId(Number(e.target.value))
                        }
                      >
                        {estacoesSelecaoLinha.map((est) => (
                          <MenuItem
                            key={est.id}
                            value={est.id}
                            disabled={est.id === estacaoDeId}
                          >
                            {est.nome}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="outlined"
                        fullWidth
                        onClick={onLimparViaSingela}
                      >
                        Cancelar
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        fullWidth
                        disabled={!trechoValido || enviandoReporte}
                        onClick={() => {
                          if (
                            typeof estacaoDeId !== 'number' ||
                            typeof estacaoParaId !== 'number'
                          ) {
                            return;
                          }
                          const nomeDe =
                            estacoesSelecaoLinha.find(
                              (e) => e.id === estacaoDeId,
                            )?.nome ?? '';
                          const nomePara =
                            estacoesSelecaoLinha.find(
                              (e) => e.id === estacaoParaId,
                            )?.nome ?? '';
                          const trecho: TrechoViaSingela = {
                            estacao_de_id: estacaoDeId,
                            estacao_para_id: estacaoParaId,
                          };
                          onSolicitarConfirmacao(
                            nomeLinha,
                            `Via singela · De ${nomeDe} para ${nomePara}`,
                            () => {
                              onLimparViaSingela();
                              onEnviarLinha(StatusLinha.VIA_SINGELA, trecho);
                            },
                          );
                        }}
                      >
                        Continuar com via singela
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              )}
            </Box>
          );
        })}
      </Stack>
    </Stack>
  );
}
