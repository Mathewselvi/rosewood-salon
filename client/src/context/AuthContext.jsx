import { createContext, useContext, useState } from "react";

// Context API: share logged-in user without props drilling
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // read saved user from localStorage on first load
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("rw_user")) || null);

  const login = (userData) => {
    // never keep the password in the browser
    const { password, ...safeUser } = userData;
    setUser(safeUser);
    localStorage.setItem("rw_user", JSON.stringify(safeUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("rw_user");
  };

  const isAdmin = user?.role === "admin";

  return <AuthContext.Provider value={{ user, login, logout, isAdmin }}>{children}</AuthContext.Provider>;
};

// small helper hook so pages can write useAuth()
export const useAuth = () => useContext(AuthContext);
