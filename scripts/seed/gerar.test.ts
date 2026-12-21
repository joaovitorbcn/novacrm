import { describe, it, expect } from "vitest";
import { gerarDadosSeed, paraSQL } from "./gerar";

const d = gerarDadosSeed(42);

describe("gerarDadosSeed", () => {
  it("gera 100 clientes e 150 negócios, de forma determinística", () => {
    expect(d.clientes).toHaveLength(100);
    expect(d.negocios).toHaveLength(150);
    expect(gerarDadosSeed(42)).toEqual(d);
    expect(gerarDadosSeed(43)).not.toEqual(d);
  });

  it("tem maioria de clientes ativos e refs sequenciais", () => {
    expect(d.clientes.filter((c) => c.status === "ativo").length).toBeGreaterThanOrEqual(55);
    expect(d.clientes.map((c) => c.ref)).toEqual(Array.from({ length: 100 }, (_, i) => i));
    expect(d.clientes.every((c) => /^[A-Z]{2}$/.test(c.uf))).toBe(true);
    expect(d.clientes.every((c) => c.email.endsWith(".exemplo.com.br"))).toBe(true);
  });

  it("respeita limites de valor, datas e referências", () => {
    expect(d.negocios.every((n) => n.valor >= 2000 && n.valor <= 60000)).toBe(true);
    expect(d.negocios.every((n) => n.diasAtrasCriado <= 365)).toBe(true);
    expect(d.negocios.every((n) => n.clienteRef >= 0 && n.clienteRef < 100)).toBe(true);
    for (const n of d.negocios) {
      if (n.etapa === "ganho" || n.etapa === "perdido") {
        expect(n.diasAtrasFechado).not.toBeNull();
        expect(n.diasAtrasFechado!).toBeGreaterThanOrEqual(0);
        expect(n.diasAtrasFechado!).toBeLessThanOrEqual(n.diasAtrasCriado);
      } else {
        expect(n.diasAtrasFechado).toBeNull();
      }
    }
  });

  it("cobre os 12 meses com ganhos e tem tendência de crescimento", () => {
    const ganhos = d.negocios.filter((n) => n.etapa === "ganho");
    const receita = Array<number>(12).fill(0);
    const qtd = Array<number>(12).fill(0);
    for (const n of ganhos) {
      const bloco = Math.floor(n.diasAtrasFechado! / 30);
      receita[bloco] += n.valor;
      qtd[bloco] += 1;
    }
    expect(qtd.every((q) => q >= 1)).toBe(true);
    const soma = (a: number[]) => a.reduce((x, y) => x + y, 0);
    expect(soma(receita.slice(0, 3))).toBeGreaterThan(soma(receita.slice(9, 12)));
  });

  it("tem cada etapa e fechados recentes (até 90 dias)", () => {
    for (const etapa of ["lead", "contato", "proposta", "negociacao", "ganho", "perdido"] as const) {
      expect(d.negocios.some((n) => n.etapa === etapa)).toBe(true);
    }
    for (const etapa of ["ganho", "perdido"] as const) {
      expect(d.negocios.some((n) => n.etapa === etapa && n.diasAtrasFechado! <= 90)).toBe(true);
    }
  });
});

describe("paraSQL", () => {
  const sql = paraSQL(d, "o'neil@exemplo.com");

  it("escapa aspas e falha se o e-mail não existir", () => {
    expect(sql).toContain("'o''neil@exemplo.com'");
    expect(sql).toMatch(/raise exception/i);
  });

  it("é reexecutável e usa owner_id explícito", () => {
    expect(sql).toMatch(/delete from public\.clientes/i);
    expect(sql).toMatch(/insert into public\.clientes\s*\([^)]*owner_id/i);
    expect(sql).toMatch(/insert into public\.negocios\s*\([^)]*owner_id/i);
  });

  it("escapa aspas em nomes e rejeita e-mail com cifrão", () => {
    const dados = gerarDadosSeed(1);
    dados.clientes[0] = { ...dados.clientes[0], nome: "Ana D'Ávila" };
    expect(paraSQL(dados, "a@b.com")).toContain("'Ana D''Ávila'");
    expect(() => paraSQL(d, "x$$y@z.com")).toThrow();
  });
});
