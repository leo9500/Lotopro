// LotoPro — Loteria selecionada e tema claro/escuro.
// A loteria escolhida fica guardada no navegador e vale para todas as
// páginas. O tema também fica guardado.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LOTTERY_LIST,
  getLotteryConfig,
  type LotteryConfig,
  type LotteryType,
} from "../lib/lotteries";

const LOTTERY_STORAGE_KEY = "lotopro:lottery";
const THEME_STORAGE_KEY = "lotopro:theme";

export type Theme = "light" | "dark";

interface LotteryContextValue {
  lottery: LotteryConfig;
  setLottery: (type: LotteryType) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const LotteryContext = createContext<LotteryContextValue | null>(null);

function storedLottery(): LotteryConfig {
  try {
    const raw = localStorage.getItem(LOTTERY_STORAGE_KEY);
    if (raw) return getLotteryConfig(raw);
  } catch {
    // Sem acesso ao armazenamento: usa o padrão.
  }
  return LOTTERY_LIST[0];
}

function storedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function LotteryProvider({ children }: { children: ReactNode }) {
  const [lottery, setLotteryState] = useState<LotteryConfig>(storedLottery);
  const [theme, setTheme] = useState<Theme>(storedTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Sem acesso ao armazenamento: o tema vale só nesta visita.
    }
  }, [theme]);

  const setLottery = useCallback((type: LotteryType) => {
    const config = getLotteryConfig(type);
    setLotteryState(config);
    try {
      localStorage.setItem(LOTTERY_STORAGE_KEY, config.type);
    } catch {
      // Sem acesso ao armazenamento: a escolha vale só nesta visita.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo(
    () => ({ lottery, setLottery, theme, toggleTheme }),
    [lottery, setLottery, theme, toggleTheme],
  );
  return <LotteryContext.Provider value={value}>{children}</LotteryContext.Provider>;
}

export function useLottery(): LotteryContextValue {
  const ctx = useContext(LotteryContext);
  if (!ctx) throw new Error("useLottery deve ser usado dentro de LotteryProvider");
  return ctx;
}
