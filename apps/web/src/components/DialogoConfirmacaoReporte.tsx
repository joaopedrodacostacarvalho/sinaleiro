import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

export interface ConfirmacaoReportePendente {
  tituloAlvo: string;
  rotuloStatus: string;
  onConfirmar: () => void;
}

interface DialogoConfirmacaoReporteProps {
  pendente: ConfirmacaoReportePendente | null;
  enviando: boolean;
  onCancelar: () => void;
}

export function DialogoConfirmacaoReporte({
  pendente,
  enviando,
  onCancelar,
}: DialogoConfirmacaoReporteProps) {
  return (
    <Dialog
      open={Boolean(pendente)}
      onClose={enviando ? undefined : onCancelar}
      maxWidth="xs"
      fullWidth
      aria-labelledby="titulo-confirmar-reporte"
    >
      <DialogTitle id="titulo-confirmar-reporte" sx={{ fontWeight: 700 }}>
        Confirmar reporte
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          Enviar <strong>{pendente?.rotuloStatus}</strong> para{' '}
          <strong>{pendente?.tituloAlvo}</strong>?
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancelar} disabled={enviando} color="inherit">
          Cancelar
        </Button>
        <Button
          onClick={() => pendente?.onConfirmar()}
          disabled={enviando}
          variant="contained"
          autoFocus
        >
          {enviando ? 'Enviando...' : 'Confirmar envio'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
