import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from "react";

import {
  api,
  getToken,
  setToken
} from "./api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);


  // VÉRIFICATION DE LA SESSION

  const refresh = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setUser(null);
      setLoading(false);

      return null;
    }

    try {
      const { user: current } = await api("/auth/me");

      if (getToken() !== token) {
        return null;
      }

      if (
        current.role !== "admin" &&
        current.status !== "approved"
      ) {
        setToken(null);
        setUser(null);

        return null;
      }

      setUser(current);

      return current;

    } catch {
      if (getToken() === token) {
        setToken(null);
        setUser(null);
      }

      return null;

    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    refresh();
  }, [refresh]);


  // CONNEXION

  const login = async (identifier, password) => {
    const data = await api("/auth/login", {
      method: "POST",
      body: {
        identifier,
        password
      }
    });

    if (
      data.user.role !== "admin" &&
      data.user.status !== "approved"
    ) {
      throw new Error(
        "Votre compte n'est pas encore validé."
      );
    }

    setToken(data.token);
    setUser(data.user);

    return data.user;
  };


  // INSCRIPTION

  const register = async (form) => {
    const data = await api("/auth/register", {
      method: "POST",
      body: form
    });

    // Une demande d'inscription ne crée plus de session.
    setToken(null);
    setUser(null);

    return data;
  };


  // DÉCONNEXION

  const logout = () => {
    setToken(null);
    setUser(null);
  };


  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refresh
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}