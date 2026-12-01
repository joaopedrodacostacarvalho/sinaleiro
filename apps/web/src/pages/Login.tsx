import { useState, type SubmitEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  Google,
  Key,
  Login as LoginIcon,
  PersonAdd,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { FirebaseError } from 'firebase/app';
import { apiFetch, ApiError } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { registrarEvento } from '../lib/telemetry';
import { AvisoTermosPrivacidade } from './AvisoTermosPrivacidade';

type ModoLogin = 'CONTA' | 'TOKEN';
type AcaoEmail = 'ENTRAR' | 'CADASTRAR';

function traduzirErroFirebase(err: unknown): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/invalid-email':
        return 'O endereço de e-mail informado é inválido.';
      case 'auth/user-disabled':
        return 'Esta conta foi desativada.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'E-mail ou senha incorretos.';
      case 'auth/email-already-in-use':
        return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
      case 'auth/weak-password':
        return 'A senha deve ter pelo menos 6 caracteres.';
      case 'auth/too-many-requests':
        return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
      case 'auth/popup-closed-by-user':
        return 'O login com o Google foi cancelado.';
      case 'auth/operation-not-allowed':
        return 'Login com e-mail e senha não está habilitado no Firebase.';
      default:
        return `Erro de autenticação (${err.code}).`;
    }
  }
  return err instanceof Error ? err.message : 'Falha inesperada ao autenticar.';
}

export function Login() {
  const { signIn, signInWithEmail, signUpWithEmail, signInWithToken } = useAuth();
  const [modo, setModo] = useState<ModoLogin>('CONTA');
  const [acaoEmail, setAcaoEmail] = useState<AcaoEmail>('ENTRAR');

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [customToken, setCustomToken] = useState('');
  const [uidDev, setUidDev] = useState('passageiro-dev-01');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const isDev = import.meta.env.DEV;
  const modoEfetivo: ModoLogin = isDev ? modo : 'CONTA';
  const senhasDivergentes =
    acaoEmail === 'CADASTRAR' &&
    confirmarSenha.length > 0 &&
    senha !== confirmarSenha;

  function alternarAcaoEmail(novaAcao: AcaoEmail) {
    setAcaoEmail(novaAcao);
    setConfirmarSenha('');
    setErro(null);
  }

  async function handleGoogleLogin() {
    setCarregando(true);
    setErro(null);
    try {
      await signIn();
      registrarEvento({
        categoria: 'uso',
        nome: 'auth_completed',
        propriedades: { metodo: 'google' },
      });
    } catch (err) {
      setErro(traduzirErroFirebase(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleEmailSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || !senha) return;

    if (acaoEmail === 'CADASTRAR') {
      if (nome.trim().length < 2) {
        setErro('Informe seu nome (mínimo de 2 caracteres).');
        return;
      }
      if (senha.length < 6) {
        setErro('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (senha !== confirmarSenha) {
        setErro('As senhas não coincidem. Verifique e tente novamente.');
        return;
      }
    }

    setCarregando(true);
    setErro(null);
    try {
      if (acaoEmail === 'CADASTRAR') {
        await signUpWithEmail(nome, email, senha);
        registrarEvento({
          categoria: 'uso',
          nome: 'auth_completed',
          propriedades: { metodo: 'email_signup' },
        });
      } else {
        await signInWithEmail(email, senha);
        registrarEvento({
          categoria: 'uso',
          nome: 'auth_completed',
          propriedades: { metodo: 'email_login' },
        });
      }
    } catch (err) {
      setErro(traduzirErroFirebase(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleTokenSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!customToken.trim()) return;
    setCarregando(true);
    setErro(null);
    try {
      await signInWithToken(customToken);
      registrarEvento({
        categoria: 'uso',
        nome: 'auth_completed',
        propriedades: { metodo: 'custom_token' },
      });
    } catch (err) {
      setErro(traduzirErroFirebase(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleGerarTokenDev() {
    if (!uidDev.trim()) return;
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiFetch<{ custom_token: string }>('/auth/custom-token', {
        method: 'POST',
        body: JSON.stringify({ uid: uidDev.trim() }),
      });
      await signInWithToken(res.custom_token);
      registrarEvento({
        categoria: 'uso',
        nome: 'auth_completed',
        propriedades: { metodo: 'custom_token' },
      });
    } catch (err) {
      setErro(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível emitir custom token em desenvolvimento.',
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 3,
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #dc2626 100%)',
      }}
    >
      <Card sx={{ maxWidth: 440, width: '100%', borderRadius: 4, boxShadow: 12 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.25} sx={{ alignItems: 'center' }}>
            <Box
              component="img"
              src="/sinaleiro-logo.png"
              alt="Logo do Sinaleiro"
              sx={{
                width: 72,
                height: 72,
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 10px rgba(15, 23, 42, 0.25))',
              }}
            />

            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
                Sinaleiro
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Monitoramento colaborativo em tempo real das linhas, estações e trens do Metrô do Recife.
              </Typography>
            </Box>

            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: 'wrap', justifyContent: 'center' }}
            >
              <Chip size="small" label="🔴 Centro-1" variant="outlined" />
              <Chip size="small" label="🟠 Centro-2" variant="outlined" />
              <Chip size="small" label="🔵 Sul" variant="outlined" />
              <Chip size="small" label="🟢 VLT" variant="outlined" />
            </Stack>

            {isDev && (
              <Tabs
                value={modoEfetivo}
                onChange={(_, v: ModoLogin) => {
                  setModo(v);
                  setErro(null);
                }}
                variant="fullWidth"
                sx={{ width: '100%' }}
              >
                <Tab value="CONTA" label="Acesso Passageiro" />
                <Tab value="TOKEN" label="Custom Token" />
              </Tabs>
            )}

            {erro && (
              <Alert severity="error" sx={{ width: '100%' }}>
                {erro}
              </Alert>
            )}

            {modoEfetivo === 'CONTA' ? (
              <Stack spacing={2} sx={{ width: '100%' }}>
                <Stack
                  component="form"
                  onSubmit={(e) => void handleEmailSubmit(e)}
                  spacing={1.75}
                >
                  {acaoEmail === 'CADASTRAR' && (
                    <TextField
                      label="Nome ou apelido"
                      placeholder="Ex.: Maria Silva"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      size="small"
                      fullWidth
                      required
                      autoComplete="name"
                    />
                  )}

                  <TextField
                    type="email"
                    label="E-mail"
                    placeholder="voce@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    size="small"
                    fullWidth
                    required
                    autoComplete="email"
                  />

                  <TextField
                    type={mostrarSenha ? 'text' : 'password'}
                    label="Senha"
                    placeholder={
                      acaoEmail === 'CADASTRAR'
                        ? 'Mínimo de 6 caracteres'
                        : 'Sua senha'
                    }
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    size="small"
                    fullWidth
                    required
                    autoComplete={
                      acaoEmail === 'CADASTRAR' ? 'new-password' : 'current-password'
                    }
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              aria-label="Alternar visibilidade da senha"
                              onClick={() => setMostrarSenha((prev) => !prev)}
                              edge="end"
                              size="small"
                            >
                              {mostrarSenha ? (
                                <VisibilityOff fontSize="small" />
                              ) : (
                                <Visibility fontSize="small" />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />

                  {acaoEmail === 'CADASTRAR' && (
                    <TextField
                      type={mostrarSenha ? 'text' : 'password'}
                      label="Confirmar senha"
                      placeholder="Repita a senha informada acima"
                      value={confirmarSenha}
                      onChange={(e) => setConfirmarSenha(e.target.value)}
                      size="small"
                      fullWidth
                      required
                      error={senhasDivergentes}
                      helperText={
                        senhasDivergentes ? 'As senhas não coincidem' : undefined
                      }
                      autoComplete="new-password"
                    />
                  )}

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={carregando || senhasDivergentes}
                    startIcon={acaoEmail === 'CADASTRAR' ? <PersonAdd /> : <LoginIcon />}
                    sx={{ py: 1.2, fontWeight: 700 }}
                  >
                    {carregando
                      ? 'Aguarde...'
                      : acaoEmail === 'CADASTRAR'
                        ? 'Criar conta'
                        : 'Entrar com e-mail'}
                  </Button>
                </Stack>

                <Typography variant="body2" color="text.secondary" align="center">
                  {acaoEmail === 'ENTRAR' ? (
                    <>
                      Ainda não tem conta?{' '}
                      <Link
                        component="button"
                        type="button"
                        underline="hover"
                        sx={{ fontWeight: 700 }}
                        onClick={() => alternarAcaoEmail('CADASTRAR')}
                      >
                        Cadastre-se
                      </Link>
                    </>
                  ) : (
                    <>
                      Já possui cadastro?{' '}
                      <Link
                        component="button"
                        type="button"
                        underline="hover"
                        sx={{ fontWeight: 700 }}
                        onClick={() => alternarAcaoEmail('ENTRAR')}
                      >
                        Fazer login
                      </Link>
                    </>
                  )}
                </Typography>

                <Divider>ou</Divider>

                <Button
                  variant="outlined"
                  size="large"
                  fullWidth
                  disabled={carregando}
                  startIcon={<Google />}
                  onClick={() => void handleGoogleLogin()}
                  sx={{ py: 1.2, fontWeight: 700 }}
                >
                  Continuar com o Google
                </Button>
              </Stack>
            ) : (
              <Stack
                component="form"
                onSubmit={(e) => void handleTokenSubmit(e)}
                spacing={2}
                sx={{ width: '100%' }}
              >
                <TextField
                  label="Firebase Custom Token"
                  placeholder="Cole o JWT emitido pela API"
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                />

                <AvisoTermosPrivacidade />

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={carregando || !customToken.trim()}
                  startIcon={<Key />}
                  sx={{ py: 1.2, fontWeight: 700 }}
                >
                  Autenticar com Token
                </Button>

                <Divider>Ambiente Local (DEV)</Divider>
                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    label="UID de teste"
                    value={uidDev}
                    onChange={(e) => setUidDev(e.target.value)}
                    fullWidth
                  />
                  <Button
                    variant="outlined"
                    disabled={carregando || !uidDev.trim()}
                    onClick={() => void handleGerarTokenDev()}
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    Entrar rápido
                  </Button>
                </Stack>
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
