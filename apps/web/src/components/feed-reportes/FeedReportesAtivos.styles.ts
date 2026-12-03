import type { SxProps, Theme } from '@mui/material';

export const popoverPaperSx: SxProps<Theme> = {
  width: { xs: 'calc(100vw - 24px)', sm: 400 },
  maxHeight: '76dvh',
  p: 2,
  borderRadius: 3,
};

export const feedScrollListSx: SxProps<Theme> = {
  overflowY: 'auto',
  pr: 0.5,
};

export function getCardReporteSx(destaqueRecente: boolean): SxProps<Theme> {
  return {
    p: 1.5,
    borderRadius: 2,
    borderColor: destaqueRecente ? 'primary.main' : 'divider',
    borderWidth: destaqueRecente ? 2 : 1,
    bgcolor: destaqueRecente ? 'action.hover' : 'background.paper',
  };
}
