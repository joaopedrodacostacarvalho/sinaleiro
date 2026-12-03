import type { SxProps, Theme } from '@mui/material';
import type { StatusVisualConfig } from '../../constants/statusVisual';

export function getStatusCardSx(borderColor: string): SxProps<Theme> {
  return {
    px: 1.5,
    py: 1.25,
    borderRadius: 2,
    bgcolor: 'grey.100',
    borderLeft: '4px solid',
    borderColor,
  };
}

export const statusCardOverlineSx: SxProps<Theme> = {
  display: 'block',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: 0.4,
  fontSize: 10.5,
};

export function getCondicaoButtonSx(
  cfg: StatusVisualConfig,
  selecionado = false,
): SxProps<Theme> {
  return {
    justifyContent: 'flex-start',
    py: 1.15,
    borderColor: cfg.borderColor,
    bgcolor: selecionado ? cfg.color : undefined,
    color: selecionado ? 'common.white' : 'text.primary',
    fontWeight: 600,
    '&:hover': {
      bgcolor: selecionado ? cfg.color : cfg.bgColor,
      borderColor: cfg.color,
    },
  };
}
