import {
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError } from '../api/client';
import { syncPerfilPassageiro, type PerfilPassageiro } from '../api/mapa';
import { auth, googleProvider } from './firebase';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<PerfilPassageiro | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshPerfil = useCallback(async () => {
    if (!auth.currentUser) {
      setPerfil(null);
      setSyncError(null);
      return;
    }
    try {
      const dados = await syncPerfilPassageiro();
      if (auth.currentUser) {
        setPerfil(dados);
        setSyncError(null);
      }
    } catch (err) {
      if (!auth.currentUser) return;
      const mensagem =
        err instanceof ApiError
          ? `Falha ao sincronizar perfil (${err.status}): ${err.message}`
          : 'Não foi possível conectar à API para sincronizar seu perfil.';
      setSyncError(mensagem);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (!ativo) return;
      setUser(u);
      if (u) {
        await refreshPerfil();
      } else {
        setPerfil(null);
        setSyncError(null);
      }
      if (ativo) {
        setLoading(false);
      }
    });

    return () => {
      ativo = false;
      unsubscribe();
    };
  }, [refreshPerfil]);

  const signIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signInWithToken = async (customToken: string) => {
    await signInWithCustomToken(auth, customToken.trim());
  };

  const signOutUser = async () => {
    await signOut(auth);
    setPerfil(null);
    setSyncError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        perfil,
        syncError,
        loading,
        signIn,
        signInWithToken,
        refreshPerfil,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
