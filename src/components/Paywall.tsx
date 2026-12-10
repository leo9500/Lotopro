// LotoPro — Paywall: só um aviso visual com link para os planos.
// O checkout fica em outro lugar; este componente nunca cobra nada.
import { Link } from "react-router-dom";
import { COPY } from "../lib/copy";

export function Paywall() {
  return (
    <div
      className="rounded-xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-700 dark:bg-amber-950"
      role="alert"
    >
      <p className="text-lg font-semibold text-amber-900 dark:text-amber-100">
        {COPY.paywallTitle}
      </p>
      <p className="mt-2 text-amber-800 dark:text-amber-200">{COPY.paywallText}</p>
      <Link
        to="/planos"
        className="mt-4 inline-block rounded-lg bg-amber-600 px-5 py-3 text-base font-semibold text-white hover:bg-amber-700"
      >
        Ver os planos
      </Link>
    </div>
  );
}
