// LotoPro — Planos: Grátis (R$ 0, 3 jogos por dia) e Pro (R$ 9,90 por
// mês ou R$ 97 por ano, sem limite). O checkout é o componente
// src/components/MercadoPagoCheckout.tsx, do agente de pagamentos.
import { useSubscription } from "../hooks/use-subscription";
import { COPY } from "../lib/copy";
import { Seo } from "../components/Seo";
import MercadoPagoCheckout from "../components/MercadoPagoCheckout";

export function PlansPage() {
  const { plan, planName, loading } = useSubscription();

  return (
    <div className="space-y-6">
      <Seo title="Planos" />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Planos</h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.plansIntro}
        </p>
        {!loading && (
          <p className="mt-2 text-neutral-700 dark:text-neutral-200">
            Seu plano atual é o {planName}.
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section
          aria-labelledby="plano-gratis"
          className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h2
            id="plano-gratis"
            className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
          >
            Grátis
          </h2>
          <p className="mt-2 text-3xl font-bold text-neutral-900 dark:text-neutral-50">
            R$ 0
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-neutral-700 dark:text-neutral-200">
            <li>3 jogos por dia no gerador</li>
            <li>Resultados e estatísticas de todas as loterias</li>
            <li>Conferir bilhetes</li>
          </ul>
          {plan === "gratis" && (
            <p className="mt-4 font-semibold text-emerald-700 dark:text-emerald-400">
              Este é o seu plano atual.
            </p>
          )}
        </section>

        <section
          aria-labelledby="plano-pro-mensal"
          className="rounded-xl border-2 border-emerald-600 bg-white p-6 shadow-sm dark:bg-neutral-900"
        >
          <h2
            id="plano-pro-mensal"
            className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
          >
            Pro mensal
          </h2>
          <p className="mt-2 text-3xl font-bold text-neutral-900 dark:text-neutral-50">
            R$ 9,90 por mês
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-neutral-700 dark:text-neutral-200">
            <li>Jogos sem limite por dia</li>
            <li>Salvar jogos sem limite</li>
            <li>Resultados e estatísticas de todas as loterias</li>
            <li>Conferir bilhetes</li>
          </ul>
          <p className="mt-4 font-semibold text-emerald-700 dark:text-emerald-400">
            Assinatura Pro pelo Mercado Pago, logo abaixo.
          </p>
        </section>

        <section
          aria-labelledby="plano-pro-anual"
          className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h2
            id="plano-pro-anual"
            className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
          >
            Pro anual
          </h2>
          <p className="mt-2 text-3xl font-bold text-neutral-900 dark:text-neutral-50">
            R$ 97 por ano
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-neutral-700 dark:text-neutral-200">
            <li>Tudo do Pro mensal</li>
            <li>Um ano inteiro com um só pagamento</li>
          </ul>
          <p className="mt-4 font-semibold text-emerald-700 dark:text-emerald-400">
            Assinatura Pro pelo Mercado Pago, logo abaixo.
          </p>
        </section>
      </div>

      <MercadoPagoCheckout />

      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        O pagamento é feito no Mercado Pago. Depois da confirmação, o Pro é
        liberado sozinho na sua conta.
      </p>
    </div>
  );
}
