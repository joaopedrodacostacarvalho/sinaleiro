import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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
    const usuarioAtual = auth.currentUser;
    if (!usuarioAtual) {
      setPerfil(null);
      setSyncError(null);
      return;
    }
    try {
      const dados = await syncPerfilPassageiro();
      if (auth.currentUser?.uid === usuarioAtual.uid) {
        setPerfil(dados);
        setSyncError(null);
      }
    } catch (err) {
      if (auth.currentUser?.uid !== usuarioAtual.uid) return;
      const mensagem =
        err instanceof ApiError
          ? `Falha ao sincronizar perfil (${err.status}): ${err.message}`
          : 'Não foi possível conectar à API para sincronizar seu perfil.';
      setSyncError(mensagem);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (!ativo) return;
      setUser(u);

      if (u) {
        setLoading(false);
        void refreshPerfil();
      } else {
        setPerfil(null);
        setSyncError(null);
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

  const signInWithEmail = async (email: string, senha: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), senha);
  };

  const signUpWithEmail = async (nome: string, email: string, senha: string) => {
    const credencial = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      senha,
    );
    const nomeLimpo = nome.trim();
    if (nomeLimpo) {
      await updateProfile(credencial.user, { displayName: nomeLimpo });
      await credencial.user.reload();
      await credencial.user.getIdToken(true);
      await refreshPerfil();
    }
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
        signInWithEmail,
        signUpWithEmail,
        signInWithToken,
        refreshPerfil,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
