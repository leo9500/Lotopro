// LotoPro — Textos da interface em linguagem simples.
// REGRA CENTRAL: nenhuma string aqui pode conter símbolo de matemática
// (+, ×, /, =, →, fórmulas). A lista é varrida pelo teste
// src/lib/__tests__/ui-copy.test.ts com assertNoMathSymbols.
// Exceção: o nome oficial da loteria "+Milionária" carrega o "+" da marca;
// o teste exclui essa ocorrência exata antes de varrer.
export const LOTTERIES_SEO_LIST =
  "Lotofácil, Mega-Sena, +Milionária, Quina, Lotomania, Dupla Sena, Dia de Sorte e Timemania";

export const SEO_DESCRIPTION = `LotoPro: análise estatística e geração de jogos de ${LOTTERIES_SEO_LIST}, com base nos sorteios reais da Caixa e explicada em linguagem simples, sem matemática complicada.`;

export const COPY = {
  appTagline:
    "Análise estatística das loterias brasileiras em linguagem simples, com base nos sorteios reais da Caixa.",
  noDataTitle: "Sem dados disponíveis",
  noDataText:
    "Ainda não há resultados para esta loteria. Os sorteios aparecem aqui assim que forem carregados da Caixa. Nenhum número é inventado.",
  noConnectionText:
    "Sem conexão com o banco de dados. Confira a configuração e tente de novo.",
  staleDataTitle: "Dados desatualizados",
  staleDataText:
    "O último sorteio registrado faz tempo. As estatísticas abaixo usam só os sorteios que já estão no banco.",
  dashboardStatsTitle: "O que os sorteios mostram",
  dashboardStatsText:
    "Um resumo curto do histórico desta loteria. Use para entender o que tem acontecido, não para adivinhar o próximo sorteio.",
  latestDrawTitle: "Último resultado",
  latestDrawText:
    "Estas foram as dezenas do concurso mais recente registrado. Confira seu bilhete com calma.",
  statsIntro:
    "Cada dezena tem uma nota que resume o histórico dela. Nota alta quer dizer que a dezena tem aparecido bastante e há pouco tempo. Nota baixa quer dizer o contrário. A nota ajuda a escolher, mas não garante acerto.",
  scoreExplainerTitle: "Como funciona a nota",
  scoreExplainerText:
    "A nota olha três coisas: quantas vezes a dezena já saiu, há quanto tempo ela não sai e como ela tem se comportado nos sorteios recentes. Quem aparece mais e há menos tempo fica com nota maior. Nenhum número é sorteado por causa da nota: o sorteio é aleatório e a nota só organiza o histórico.",
  pairsTitle: "Duplas que mais saem juntas",
  pairsText:
    "Algumas dezenas costumam aparecer no mesmo sorteio. Veja as duplas que mais se repetiram no histórico.",
  rangesTitle: "Dezenas por faixa",
  rangesText:
    "Os sorteios costumam espalhar as dezenas pelas faixas do volante. Veja quantas dezenas cada faixa costuma trazer por sorteio.",
  frequencyChartTitle: "Frequência e atraso",
  frequencyChartText:
    "O gráfico mostra quantas vezes cada dezena saiu e há quanto tempo ela não aparece. Dezenas que não saem há muitos sorteios chamam atenção, mas podem continuar sem sair.",
  calibrationLinkText:
    "A calibragem da nota pode ser ajustada na área de administração.",
  generatorIntro:
    "Monte jogos com base no histórico, em três passos. O gerador sugere dezenas, mas não promete acerto: todo sorteio é aleatório.",
  profileBalancedTitle: "Equilibrado",
  profileBalancedText:
    "Mistura as dezenas com nota alta com outras do resto do volante, espalhando pares e ímpares e as faixas. É o jeito mais variado de montar o jogo.",
  profileConservativeTitle: "Conservador",
  profileConservativeText:
    "Usa só dezenas que têm aparecido com regularidade e evita as que estão há muito tempo sem sair. É o jeito mais calmo de montar o jogo.",
  profileAggressiveTitle: "Agressivo",
  profileAggressiveText:
    "Aposta nas dezenas com nota alta e nas que estão atrasadas, esperando que elas apareçam. É o jeito mais arriscado de montar o jogo.",
  freeLimitText:
    "O plano Grátis permite gerar 3 jogos por dia. O Pro não tem limite de jogos por dia.",
  paywallTitle: "Você chegou ao limite de hoje",
  paywallText:
    "O plano Grátis permite 3 jogos por dia e você já usou os 3. Volte amanhã ou assine o Pro para gerar sem limite.",
  savedGamesTitle: "Meus jogos",
  savedGamesText:
    "Seus jogos salvos. Abaixo de cada jogo aparece o melhor resultado dele contra os sorteios já registrados.",
  checkTicketIntro:
    "Digite as dezenas do seu bilhete e veja quantos números você acertou em um concurso.",
  methodologyIntro:
    "O LotoPro lê os sorteios reais da Caixa e organiza o histórico em linguagem simples. Ele não prevê o futuro e não promete acerto.",
  methodologyNoPromiseTitle: "O que o app não faz",
  methodologyNoPromiseText:
    "Nenhuma estatística aumenta a chance de ganhar. Cada sorteio é independente: o que saiu antes não muda o que vai sair. Use o app para entender o histórico e montar jogos com mais informação, nunca como garantia.",
  methodologyScoreTitle: "De onde vem a nota",
  methodologyScoreText:
    "A nota de cada dezena resume o histórico dela: quantas vezes saiu, há quanto tempo não sai e como se comportou nos sorteios recentes. A nota é só uma forma de organizar o passado.",
  plansIntro:
    "Escolha o plano que combina com você. O Grátis já permite gerar jogos todos os dias. O Pro tira o limite e libera tudo.",
  adminIntro:
    "Ajuste o peso de cada parte da nota. Os pesos sempre somam um total fixo ao salvar: se um peso sobe, os outros se ajustam juntos.",
  adminRestrictedTitle: "Área restrita",
  adminRestrictedText:
    "Só quem administra o LotoPro pode mexer na calibragem. Entre com uma conta de administrador para continuar.",
  loginIntro:
    "Entre para salvar jogos, acompanhar seu plano e gerar jogos com seu limite diário.",
  specialDrawsTitle: "Sorteios especiais do ano",
  specialDrawsText:
    "Uma vez por ano, algumas loterias fazem um sorteio especial com prêmio maior. O prêmio não acumula: se ninguém acertar tudo, ele vai para a faixa seguinte.",
  specialDrawConfirmNote:
    "A data da Lotofácil da Independência é a do feriado; a Caixa confirma o dia exato a cada ano no anúncio oficial.",
} as const;

/** Todas as frases de COPY em uma lista, para a trava de linguagem simples. */
export function allCopyStrings(): string[] {
  return Object.values(COPY);
}
