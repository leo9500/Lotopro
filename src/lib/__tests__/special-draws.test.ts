import { describe, expect, it } from "vitest";
import {
  daysLeftText,
  easterSunday,
  nextSpecialDraw,
  nextSpecialDrawText,
  NON_ACCUMULATING_NOTE,
} from "../special-draws";

describe("Páscoa (computus gregoriano)", () => {
  it.each([
    [2025, 3, 20], // 20 de abril de 2025
    [2026, 3, 5], // 5 de abril de 2026
    [2027, 2, 28], // 28 de março de 2027
    [2028, 3, 16], // 16 de abril de 2028
  ])("Páscoa de %i cai em %i/%i", (year, monthIndex, day) => {
    const easter = easterSunday(year);
    expect(easter.getFullYear()).toBe(year);
    expect(easter.getMonth()).toBe(monthIndex);
    expect(easter.getDate()).toBe(day);
  });
});

describe("próximo sorteio especial", () => {
  it("em 10 de dezembro de 2026 o próximo é a Mega da Virada, faltam 21 dias", () => {
    const next = nextSpecialDraw(new Date(2026, 11, 10));
    expect(next.name).toBe("Mega da Virada");
    expect(next.date.getFullYear()).toBe(2026);
    expect(next.date.getMonth()).toBe(11);
    expect(next.date.getDate()).toBe(31);
    expect(next.daysLeft).toBe(21);
    expect(next.daysLeftText).toBe("faltam 21 dias");
  });

  it("no dia do sorteio o texto é 'é hoje'", () => {
    const next = nextSpecialDraw(new Date(2026, 11, 31));
    expect(next.name).toBe("Mega da Virada");
    expect(next.daysLeft).toBe(0);
    expect(next.daysLeftText).toBe("é hoje");
  });

  it("em 1 de janeiro o próximo é a Dupla Sena de Páscoa", () => {
    const next = nextSpecialDraw(new Date(2027, 0, 1));
    expect(next.name).toBe("Dupla Sena de Páscoa");
    expect(next.date.getFullYear()).toBe(2027);
    expect(next.date.getMonth()).toBe(2);
    expect(next.date.getDate()).toBe(28);
  });

  it("inclui o aviso de que o prêmio não acumula", () => {
    const next = nextSpecialDraw(new Date(2026, 11, 10));
    expect(next.nonAccumulatingNote).toBe(NON_ACCUMULATING_NOTE);
    expect(next.nonAccumulatingNote).toContain("não acumula");
    expect(nextSpecialDrawText(new Date(2026, 11, 10))).toContain("faltam 21 dias");
    expect(nextSpecialDrawText(new Date(2026, 11, 10))).toContain("não acumula");
  });

  it("texto de dias: 1 dia no singular", () => {
    expect(daysLeftText(new Date(2026, 11, 31), new Date(2026, 11, 30))).toBe("falta 1 dia");
    expect(daysLeftText(new Date(2026, 11, 31), new Date(2026, 11, 29))).toBe("faltam 2 dias");
  });
});
