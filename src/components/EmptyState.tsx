// LotoPro — Estado honesto quando não há dados.
import { COPY } from "../lib/copy";

export function EmptyState({ text = COPY.noDataText }: { text?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
      <p className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">
        {COPY.noDataTitle}
      </p>
      <p className="mt-2 text-neutral-600 dark:text-neutral-300">{text}</p>
    </div>
  );
}

export function LoadingState() {
  return (
    <p className="py-8 text-center text-neutral-500 dark:text-neutral-400">
      Carregando os sorteios...
    </p>
  );
}
