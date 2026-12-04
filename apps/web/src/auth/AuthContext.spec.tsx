import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import type { PerfilPassageiro } from '../api/mapa';

const mocks = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  syncPerfilPassageiro: vi.fn(),
  authState: { currentUser: null as User | null },
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: mocks.onAuthStateChanged,
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
  signInWithCustomToken: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('./firebase', () => ({
  auth: mocks.authState,
  googleProvider: {},
}));

vi.mock('../api/mapa', () => ({
  syncPerfilPassageiro: mocks.syncPerfilPassageiro,
}));

import { AuthProvider } from './AuthContext';
import { useAuth } from './useAuth';

function ConsumidorTeste() {
  const { user, perfil, loading } = useAuth();
  if (loading) return <div>carregando-auth</div>;
  return (
    <div>
      <span>uid:{user?.uid ?? 'anonimo'}</span>
      <span>reputacao:{perfil?.usuario.reputacao ?? 'carregando-perfil'}</span>
    </div>
  );
}

describe('AuthProvider — boot não-bloqueante sem persistência local de PII', () => {
  beforeEach(() => {
    mocks.authState.currentUser = null;
    vi.clearAllMocks();
  });

  it('encerra loading imediatamente após onAuthStateChanged e sincroniza perfil em paralelo', async () => {
    const fakeUser = {
      uid: 'uid-123',
      email: 'passageiro@metrorec.pe.gov.br',
      displayName: 'Passageiro Teste',
    } as User;

    let resolverSync!: (valor: PerfilPassageiro) => void;
    mocks.syncPerfilPassageiro.mockImplementation(
      () =>
        new Promise<PerfilPassageiro>((resolve) => {
          resolverSync = resolve;
        }),
    );

    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      mocks.authState.currentUser = fakeUser;
      void callback(fakeUser);
      return () => undefined;
    });

    render(
      <AuthProvider>
        <ConsumidorTeste />
      </AuthProvider>,
    );

    expect(await screen.findByText('uid:uid-123')).toBeInTheDocument();
    expect(screen.getByText('reputacao:carregando-perfil')).toBeInTheDocument();

    resolverSync({
      usuario: {
        id: 'u-1',
        nome: 'Passageiro Teste',
        email: 'passageiro@metrorec.pe.gov.br',
        reputacao: 25,
      },
      peso: 1.5,
      pode_criar_trem_inedito: true,
    });

    await waitFor(() => {
      expect(screen.getByText('reputacao:25')).toBeInTheDocument();
    });
  });

  it('encerra loading em modo anônimo sem chamar syncPerfilPassageiro', async () => {
    mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
      mocks.authState.currentUser = null;
      void callback(null);
      return () => undefined;
    });

    render(
      <AuthProvider>
        <ConsumidorTeste />
      </AuthProvider>,
    );

    expect(await screen.findByText('uid:anonimo')).toBeInTheDocument();
    expect(mocks.syncPerfilPassageiro).not.toHaveBeenCalled();
  });
});
