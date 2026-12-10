// LotoPro — App: roteamento e layout.
// HashRouter: o app é servido como site estático, sem regra de fallback no
// servidor; com o roteador de hash, recarregar qualquer página funciona.
import { HashRouter, Route, Routes } from "react-router-dom";
import { LotteryProvider } from "./context/LotteryContext";
import { AuthProvider } from "./context/AuthContext";
import { AppHeader } from "./components/AppHeader";
import { DashboardPage } from "./pages/DashboardPage";
import { ResultsPage } from "./pages/ResultsPage";
import { StatisticsPage } from "./pages/StatisticsPage";
import { GeneratorPage } from "./pages/GeneratorPage";
import { MyGamesPage } from "./pages/MyGamesPage";
import { CheckTicketPage } from "./pages/CheckTicketPage";
import { MethodologyPage } from "./pages/MethodologyPage";
import { PlansPage } from "./pages/PlansPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginPage } from "./pages/LoginPage";

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <LotteryProvider>
          <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
            <AppHeader />
            <main className="mx-auto max-w-5xl px-4 py-8">
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/resultados" element={<ResultsPage />} />
                <Route path="/estatisticas" element={<StatisticsPage />} />
                <Route path="/gerador" element={<GeneratorPage />} />
                <Route path="/meus-jogos" element={<MyGamesPage />} />
                <Route path="/conferir" element={<CheckTicketPage />} />
                <Route path="/metodologia" element={<MethodologyPage />} />
                <Route path="/planos" element={<PlansPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="*"
                  element={
                    <div className="py-10 text-center">
                      <h1 className="text-2xl font-bold">Página não encontrada</h1>
                      <p className="mt-2 text-neutral-600 dark:text-neutral-300">
                        O endereço digitado não existe. Volte para o início.
                      </p>
                    </div>
                  }
                />
              </Routes>
            </main>
            <footer className="mx-auto max-w-5xl px-4 pb-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
              LotoPro — análise estatística em linguagem simples. Os sorteios
              são aleatórios: nenhuma estatística garante acerto.
            </footer>
          </div>
        </LotteryProvider>
      </AuthProvider>
    </HashRouter>
  );
}
