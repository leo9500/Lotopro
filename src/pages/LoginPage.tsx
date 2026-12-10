// LotoPro — Login e cadastro com e-mail e senha (Supabase Auth).
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { COPY } from "../lib/copy";
import { supabase } from "../lib/supabase";
import { Seo } from "../components/Seo";

type Mode = "login" | "signup";

function friendlyError(message: string): string {
  if (message.includes("Invalid login credentials")) {
    return "E-mail ou senha incorretos. Confira e tente de novo.";
  }
  if (message.includes("User already registered")) {
    return "Este e-mail já tem uma conta. Entre com a senha.";
  }
  if (message.includes("Password should be at least")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  return "Não foi possível continuar. Confira os dados e tente de novo.";
}

export function LoginPage() {
  const { user, configured } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!supabase) {
      setError("O login não está configurado. Confira a configuração do banco.");
      return;
    }
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) setError(friendlyError(signInError.message));
      else navigate("/");
    } else {
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) setError(friendlyError(signUpError.message));
      else {
        setNotice(
          "Conta criada. Se pedir confirmação por e-mail, confirme antes de entrar.",
        );
        navigate("/");
      }
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <Seo title="Entrar" />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Entrar</h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.loginIntro}
        </p>
      </div>

      {user ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-neutral-700 dark:text-neutral-200">
            Você já está logado como {user.email}.
          </p>
        </div>
      ) : !configured ? (
        <p className="text-amber-800 dark:text-amber-200">{COPY.noConnectionText}</p>
      ) : (
        <>
          <div className="flex gap-2" role="tablist" aria-label="Entrar ou criar conta">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => setMode("login")}
              className={`rounded-lg px-4 py-2 font-semibold ${
                mode === "login"
                  ? "bg-emerald-700 text-white"
                  : "border border-neutral-300 text-neutral-700 dark:border-neutral-600 dark:text-neutral-200"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => setMode("signup")}
              className={`rounded-lg px-4 py-2 font-semibold ${
                mode === "signup"
                  ? "bg-emerald-700 text-white"
                  : "border border-neutral-300 text-neutral-700 dark:border-neutral-600 dark:text-neutral-200"
              }`}
            >
              Criar conta
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <label className="block font-medium text-neutral-700 dark:text-neutral-200">
              E-mail
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
              />
            </label>
            <label className="block font-medium text-neutral-700 dark:text-neutral-200">
              Senha
              <input
                type="password"
                required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
              />
            </label>
            {error && (
              <p className="text-red-800 dark:text-red-200" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="text-emerald-800 dark:text-emerald-200" role="status">
                {notice}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-emerald-700 px-5 py-3 text-lg font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
            >
              {busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
