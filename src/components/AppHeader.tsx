// LotoPro — Cabeçalho: nome, seletor das 8 loterias, navegação,
// troca de tema claro/escuro e entrar/sair.
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LOTTERY_LIST, type LotteryType } from "../lib/lotteries";
import { COPY } from "../lib/copy";
import { useLottery } from "../context/LotteryContext";
import { isAdminUser, useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { to: "/", label: "Início" },
  { to: "/resultados", label: "Resultados" },
  { to: "/estatisticas", label: "Estatísticas" },
  { to: "/gerador", label: "Gerador" },
  { to: "/meus-jogos", label: "Meus jogos" },
  { to: "/conferir", label: "Conferir" },
  { to: "/metodologia", label: "Metodologia" },
  { to: "/planos", label: "Planos" },
];

export function AppHeader() {
  const { lottery, setLottery, theme, toggleTheme } = useLottery();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = isAdminUser(user);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <header className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          LotoPro
        </Link>
        <label className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-200">
          Loteria
          <select
            value={lottery.type}
            onChange={(e) => setLottery(e.target.value as LotteryType)}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
            aria-label="Escolher loteria"
          >
            {LOTTERY_LIST.map((item) => (
              <option key={item.type} value={item.type}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
            aria-label={theme === "dark" ? "Usar modo claro" : "Usar modo escuro"}
          >
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </button>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg bg-neutral-800 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-900 dark:bg-neutral-100 dark:text-neutral-900"
            >
              Sair
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Entrar
            </Link>
          )}
        </div>
      </div>
      <nav
        className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 pb-3"
        aria-label="Navegação principal"
      >
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-base font-medium ${
                isActive
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100"
                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-base font-medium ${
                isActive
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100"
                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
              }`
            }
          >
            Admin
          </NavLink>
        )}
      </nav>
      <p className="sr-only">{COPY.appTagline}</p>
    </header>
  );
}
