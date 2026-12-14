import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  apiFetch,
  getAccessToken,
  getRefreshToken,
  saveTokens,
  clearTokens,
} from "../api";

import {
  loginUser,
  logoutUser,
  registerUser,
} from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    const data = await apiFetch("/users/profile/");
    setUser(data);
    return data;
  };

  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null);
    };

    window.addEventListener("auth:expired", handleAuthExpired);

    const checkAuth = async () => {
      if (getAccessToken() || getRefreshToken()) {
        try {
          await fetchProfile();
        } catch {
          clearTokens();
          setUser(null);
        }
      }

      setLoading(false);
    };

    checkAuth();

    return () => {
      window.removeEventListener(
        "auth:expired",
        handleAuthExpired
      );
    };
  }, []);

  const login = async (credentials) => {
  const data = await loginUser(credentials);

  saveTokens(data.access, data.refresh);

  try {
    const profile = await fetchProfile();
    return profile;
  } catch (error) {
    clearTokens();
    setUser(null);
    throw error;
  }
};

  const register = async (userData) => {
  return await registerUser(userData);
};

  const logout = async () => {
    const refreshToken = getRefreshToken();

    try {
      if (refreshToken) {
        await logoutUser(refreshToken);
      }
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        fetchProfile,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);