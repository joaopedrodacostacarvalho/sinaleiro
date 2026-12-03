import {
  Alert,
  Box,
  Popover,
  type PopoverOrigin,
  Stack,
  Typography,
} from '@mui/material';

interface HorariosMetrorecPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  anchorOrigin?: PopoverOrigin;
  transformOrigin?: PopoverOrigin;
}

export function HorariosMetrorecPopover({
  open,
  anchorEl,
  onClose,
  anchorOrigin = { vertical: 'bottom', horizontal: 'right' },
  transformOrigin = { vertical: 'top', horizontal: 'right' },
}: HorariosMetrorecPopoverProps) {
  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={anchorOrigin}
      transformOrigin={transformOrigin}
      slotProps={{
        paper: {
          sx: { p: 2, maxWidth: 340, borderRadius: 2.5, my: 1 },
        },
      }}
    >
      <Stack spacing={1.25}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
          Grade Horária · Dezembro de 2026
        </Typography>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
            🔴🟠 Linha Centro (Camaragibe e Jaboatão)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            5h às 22h (segunda a sábado; e domingos 6, 13, 20 e 27 de dezembro).
          </Typography>
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
            🔵 Linha Sul
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            5h às 22h (segunda a sábado; e domingos 6, 13, 20 e 27 de dezembro).
          </Typography>
        </Box>

        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
            🟢 Linha Diesel / VLT
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Segunda a sexta das 5h às 20h · Sábados das 5h às 15h.
          </Typography>
        </Box>

        <Alert severity="info" sx={{ py: 0.25, px: 1 }}>
          <Typography variant="caption" component="div" sx={{ lineHeight: 1.35 }}>
            O fechamento às 22h nas linhas Centro e Sul ocorre devido às obras de substituição de telhados (como em Afogados e Joana Bezerra). Consulte os canais oficiais da CBTU/Metrô Recife para eventuais atualizações.
          </Typography>
        </Alert>
      </Stack>
    </Popover>
  );
}
