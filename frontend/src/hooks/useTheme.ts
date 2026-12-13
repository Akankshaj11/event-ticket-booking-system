import { useContext } from "react";

import { ThemeContext, type ThemeContextType } from "../context/ThemeContext";

const fallbackThemeContext: ThemeContextType = {
  theme: "light",
  isDark: false,
  toggleTheme: () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("evently_theme", isDark ? "dark" : "light");
  },
  setTheme: (mode) => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    localStorage.setItem("evently_theme", mode);
  },
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  return context ?? fallbackThemeContext;
};
