import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("splitsnap-token");

    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => setUser(response.data.user))
      .catch(() => {
        sessionStorage.removeItem("splitsnap-token");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });

    sessionStorage.setItem("splitsnap-token", response.data.token);
    setUser(response.data.user);

    return response.data;
  };

  const signup = async (name, email, password) => {
    const response = await api.post("/api/auth/signup", {
      name,
      email,
      password,
    });

    sessionStorage.setItem("splitsnap-token", response.data.token);
    setUser(response.data.user);

    return response.data;
  };

  const logout = () => {
    sessionStorage.removeItem("splitsnap-token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);