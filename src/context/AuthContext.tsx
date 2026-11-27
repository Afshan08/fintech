import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "@/lib/api";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: "customer" | "analyst" | "admin";
  status: "active" | "suspended";
}

export interface Wallet {
  _id: string;
  accountNumber: string;
  balance: number;
  currency: string;
  isFrozen: boolean;
  cardLast4?: string;
  cardFrozen?: boolean;
  dailyLimit?: number;
}

interface AuthContextType {
  user: User | null;
  wallet: Wallet | null;
  token: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string, role?: string) => Promise<User>;
  logout: () => void;
  refreshUserData: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("fraudshield_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("fraudshield_token"));
  const [isLoading, setIsLoading] = useState(true);

  const refreshUserData = async () => {
    try {
      if (!token) {
        setIsLoading(false);
        return;
      }
      const res = await api.get("/auth/me");
      setUser(res.data.user);
      setWallet(res.data.wallet);
      localStorage.setItem("fraudshield_user", JSON.stringify(res.data.user));
    } catch {
      // If server is not responding or network error, do not get stuck
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUserData();
  }, [token]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post("/auth/login", { email, password });
    const { token: receivedToken, user: receivedUser, wallet: receivedWallet } = res.data;

    localStorage.setItem("fraudshield_token", receivedToken);
    localStorage.setItem("fraudshield_user", JSON.stringify(receivedUser));

    setToken(receivedToken);
    setUser(receivedUser);
    setWallet(receivedWallet);
    return receivedUser;
  };

  const register = async (fullName: string, email: string, password: string, role = "customer"): Promise<User> => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await api.post("/auth/register", { fullName, email, password, role, timezone });
    const { token: receivedToken, user: receivedUser, wallet: receivedWallet } = res.data;

    localStorage.setItem("fraudshield_token", receivedToken);
    localStorage.setItem("fraudshield_user", JSON.stringify(receivedUser));

    setToken(receivedToken);
    setUser(receivedUser);
    setWallet(receivedWallet);
    return receivedUser;
  };

  const logout = () => {
    localStorage.removeItem("fraudshield_token");
    localStorage.removeItem("fraudshield_user");
    setToken(null);
    setUser(null);
    setWallet(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, wallet, token, login, register, logout, refreshUserData, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
