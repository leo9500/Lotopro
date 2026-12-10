// LotoPro — Bolinha de dezena.
import { useLottery } from "../context/LotteryContext";

const ACCENT_CLASSES: Record<string, string> = {
  primary: "bg-emerald-600 text-white",
  success: "bg-teal-600 text-white",
  accent: "bg-indigo-600 text-white",
};

export function Ball({
  number,
  size = "md",
  highlight = false,
  dimmed = false,
}: {
  number: number;
  size?: "sm" | "md" | "lg";
  /** Dezena acertada (conferência de bilhete). */
  highlight?: boolean;
  /** Dezena sem destaque (não sorteada na conferência). */
  dimmed?: boolean;
}) {
  const { lottery } = useLottery();
  const sizeClass =
    size === "lg"
      ? "h-12 w-12 text-lg"
      : size === "sm"
        ? "h-8 w-8 text-sm"
        : "h-10 w-10 text-base";
  const colorClass = highlight
    ? "bg-emerald-600 text-white ring-2 ring-emerald-300"
    : dimmed
      ? "bg-neutral-200 text-neutral-500 dark:bg-neutral-700 dark:text-neutral-400"
      : (ACCENT_CLASSES[lottery.accent] ?? ACCENT_CLASSES.primary);
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-bold ${sizeClass} ${colorClass}`}
      aria-label={`Dezena ${number}`}
    >
      {number}
    </span>
  );
}

export function BallRow({
  numbers,
  size = "md",
  matched,
}: {
  numbers: number[];
  size?: "sm" | "md" | "lg";
  /** Dezenas a destacar como acerto (quando informado). */
  matched?: Set<number>;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="list" aria-label="Dezenas sorteadas">
      {numbers.map((n) => (
        <span key={n} role="listitem">
          <Ball
            number={n}
            size={size}
            highlight={matched?.has(n)}
            dimmed={matched !== undefined && !matched.has(n)}
          />
        </span>
      ))}
    </div>
  );
}
