import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { ThemeProvider } from '@mui/material/styles';
import { theme } from './theme.ts';
import { CssBaseline } from '@mui/material';
//import { AuthProvider } from './auth/AuthContext.tsx';
//import 'leaflet/dist/leaflet.css';
//import { iniciarTelemetria } from './lib/telemetry.ts';
import { registrarServiceWorkerPwa } from './pwa/registerPwa.ts';

//iniciarTelemetria();
registrarServiceWorkerPwa();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline>
        {/* <AuthProvider>*/}
        <App />
        {/* </AuthProvider > */}
      </CssBaseline>
    </ThemeProvider>
  </StrictMode>,
);
