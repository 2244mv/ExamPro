import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("exampro_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem("exampro_user");
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("exampro_token");

      if (!token) {
        setUser(null);
        localStorage.removeItem("exampro_user");
        setAuthReady(true);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");

        if (!data.success || !data.user) {
          throw new Error("Invalid session.");
        }

        setUser((previousUser) => {
          const verifiedUser = {
            ...previousUser,
            ...data.user,
          };

          localStorage.setItem("exampro_user", JSON.stringify(verifiedUser));

          return verifiedUser;
        });
      } catch {
        localStorage.removeItem("exampro_token");
        localStorage.removeItem("exampro_user");
        setUser(null);
      } finally {
        setAuthReady(true);
      }
    };

    verifySession();
  }, []);

  const login = async (credentials) => {
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", credentials);

      localStorage.setItem("exampro_token", data.token);
      localStorage.setItem("exampro_user", JSON.stringify(data.user));
      setUser(data.user);

      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);

    try {
      const { data } = await api.post("/auth/register", userData);

      localStorage.setItem("exampro_token", data.token);
      localStorage.setItem("exampro_user", JSON.stringify(data.user));
      setUser(data.user);

      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("exampro_token");
    localStorage.removeItem("exampro_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, authReady, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
