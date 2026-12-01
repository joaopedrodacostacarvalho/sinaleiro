import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';

export function AvisoTermosPrivacidade() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Box sx={{ mt: 2.5, textAlign: 'center' }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', lineHeight: 1.45 }}
        >
          Ao continuar, você concorda com os{' '}
          <Link
            component="button"
            type="button"
            variant="caption"
            underline="always"
            onClick={() => setAberto(true)}
            sx={{ fontWeight: 600, verticalAlign: 'baseline' }}
          >
            Termos de Uso e Política de Privacidade
          </Link>
          .
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', mt: 0.75, fontSize: '0.7rem', opacity: 0.85 }}
        >
          Plataforma colaborativa independente · Sem vínculo oficial com a CBTU / Metrô do Recife.
        </Typography>
      </Box>

      <Dialog
        open={aberto}
        onClose={() => setAberto(false)}
        maxWidth="xs"
        fullWidth
        scroll="paper"
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          Termos de Uso e Privacidade
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                1. Natureza Colaborativa
              </Typography>
              <Typography variant="body2" color="text.secondary">
                O Sinaleiro é uma ferramenta independente baseada em relatos de passageiros. As informações exibidas têm caráter informativo e não substituem os comunicados oficiais da CBTU / Metrô do Recife.
              </Typography>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                2. Dados Coletados (LGPD)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <strong>Conta Google:</strong> nome, e-mail e foto de perfil são usados exclusivamente para autenticação, prevenção contra spam e cálculo de reputação colaborativa.
                <br />• <strong>Localização (GPS):</strong> solicitada mediante sua permissão apenas para estimar a proximidade com a estação reportada e ponderar a confiança do alerta.
                <br />• <strong>Telemetria técnica:</strong> métricas anônimas de desempenho e navegação são registradas para melhoria de estabilidade da plataforma.
              </Typography>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                3. Compartilhamento e Exclusão
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Seus dados pessoais não são vendidos nem compartilhados com terceiros para fins publicitários. Caso deseje a exclusão da sua conta e dos registros associados, entre em contato pelo e-mail: <strong>jpsimplyunlucky@gmail.com</strong>.
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAberto(false)} variant="contained" size="small">
            Entendi
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
