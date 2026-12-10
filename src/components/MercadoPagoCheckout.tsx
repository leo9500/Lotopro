// LotoPro — Botões de assinatura Pro via Mercado Pago.
// Abre o checkout do plano escolhido em uma nova aba. O pagamento é feito
// no Mercado Pago e o Pro é liberado sozinho após a confirmação.
// Textos seguem plain-language.ts: sem símbolos de matemática.
import { MERCADOPAGO_PLANS, startCheckout, type CheckoutPlan } from "../lib/subscription";

const BUTTONS: { plan: CheckoutPlan; label: string }[] = [
  {
    plan: "monthly",
    label: `Assinar por ${MERCADOPAGO_PLANS.monthly.priceLabel}`,
  },
  {
    plan: "yearly",
    label: `Assinar por ${MERCADOPAGO_PLANS.yearly.priceLabel}`,
  },
];

export default function MercadoPagoCheckout() {
  return (
    <section aria-label="Assinatura Pro" className="rounded border px-4 py-5">
      <h2 className="text-xl font-bold">LotoPro Pro</h2>
      <p className="mt-2 text-neutral-600">
        Com o Pro você gera jogos sem o limite diário do plano grátis.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        {BUTTONS.map(({ plan, label }) => (
          <button
            key={plan}
            type="button"
            onClick={() => startCheckout(plan)}
            className="rounded bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-neutral-600">
        O pagamento é feito no Mercado Pago, com Pix ou cartão. Depois que
        o pagamento for confirmado, o Pro é liberado sozinho — pode levar
        alguns minutos. Você pode cancelar quando quiser no Mercado Pago.
      </p>
    </section>
  );
}
