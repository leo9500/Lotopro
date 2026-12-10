// LotoPro — Metodologia: explicação transparente do que o app faz e não
// faz, sem prometer acerto. Inclui o cartão dos sorteios especiais.
import { COPY } from "../lib/copy";
import { Seo } from "../components/Seo";
import { SpecialDrawsSection } from "../components/SpecialDrawsSection";

export function MethodologyPage() {
  return (
    <div className="space-y-6">
      <Seo title="Metodologia" />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Metodologia
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.methodologyIntro}
        </p>
      </div>

      <section
        aria-labelledby="o-que-o-app-faz"
        className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
      >
        <h2
          id="o-que-o-app-faz"
          className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
        >
          O que o app faz
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-neutral-700 dark:text-neutral-200">
          <li>
            Lê os sorteios oficiais da Caixa e guarda o histórico no banco de
            dados.
          </li>
          <li>
            Mostra, em linguagem simples, quantas vezes cada dezena saiu e há
            quanto tempo ela não aparece.
          </li>
          <li>
            Dá uma nota para cada dezena, resumindo o histórico dela, para
            ajudar a escolher os números do jogo.
          </li>
          <li>
            Gera jogos com base nesse histórico, em três jeitos diferentes:
            equilibrado, conservador e agressivo.
          </li>
          <li>
            Confere bilhetes e jogos salvos contra os sorteios já registrados.
          </li>
        </ul>
      </section>

      <section
        aria-labelledby="o-que-o-app-nao-faz"
        className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
      >
        <h2
          id="o-que-o-app-nao-faz"
          className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
        >
          {COPY.methodologyNoPromiseTitle}
        </h2>
        <p className="mt-2 text-neutral-600 dark:text-neutral-300">
          {COPY.methodologyNoPromiseText}
        </p>
      </section>

      <section
        aria-labelledby="de-onde-vem-a-nota"
        className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
      >
        <h2
          id="de-onde-vem-a-nota"
          className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
        >
          {COPY.methodologyScoreTitle}
        </h2>
        <p className="mt-2 text-neutral-600 dark:text-neutral-300">
          {COPY.methodologyScoreText}
        </p>
        <p className="mt-2 text-neutral-600 dark:text-neutral-300">
          {COPY.scoreExplainerText}
        </p>
      </section>

      <SpecialDrawsSection />
    </div>
  );
}
