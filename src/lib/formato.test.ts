import { describe, expect, it } from "vitest";
import { formatarData, formatarMoeda } from "./formato";

const normalizar = (s: string) => s.replace(/\u00a0/g, " ");

describe("formatarMoeda", () => {
  it("formata em reais no padrão brasileiro", () => {
    expect(normalizar(formatarMoeda(15500))).toBe("R$ 15.500,00");
    expect(normalizar(formatarMoeda(0))).toBe("R$ 0,00");
  });
});

describe("formatarData", () => {
  it("usa o fuso de São Paulo para data e hora", () => {
    expect(formatarData("2026-12-01T02:30:00Z")).toBe("30/11/2026");
  });

  it("não volta um dia em datas sem hora", () => {
    expect(formatarData("2026-03-05")).toBe("05/03/2026");
  });
});
