import { describe, expect, it } from "vitest";
import { addMonthsIso, formatDate, formatDecimal, formatDocument, formatFxRate, formatMoney, formatRate, parseMoneyInput } from "./format";

describe("formatação sem ponto flutuante", () => {
  it("formata os golden cases exatamente como o backend calculou", () => {
    expect(formatMoney("92859.94")).toBe("R$ 92.859,94");
    expect(formatMoney("23337.77")).toBe("R$ 23.337,77");
    expect(formatMoney("17094.67", "USD")).toBe("US$ 17.094,67");
  });

  it("não perde precisão em valores que quebram float", () => {
    expect(formatDecimal("999999999999999.99")).toBe("999.999.999.999.999,99");
    expect(formatDecimal("0.10")).toBe("0,10");
    expect(formatDecimal("-1234.5")).toBe("-1.234,50");
  });

  it("converte taxa em fração para percentual deslocando a vírgula na string", () => {
    expect(formatRate("0.025000")).toBe("2,50%");
    expect(formatRate("0.010000")).toBe("1,00%");
    expect(formatRate("0.012345")).toBe("1,2345%");
    expect(formatRate("1.5")).toBe("150,00%");
  });

  it("formata cotação removendo zeros à direita", () => {
    expect(formatFxRate("5.43210000")).toBe("5,4321");
    expect(formatFxRate("5.60000000")).toBe("5,6000");
  });
});

describe("parseMoneyInput", () => {
  it.each([
    ["1.234,56", "1234.56"],
    ["1234,5", "1234.50"],
    ["1234.56", "1234.56"],
    ["100000", "100000.00"],
    ["R$ 25.000,00", "25000.00"],
  ])("%s -> %s", (input, expected) => {
    expect(parseMoneyInput(input)).toBe(expected);
  });

  it.each(["", "abc", "10,001", "1.2.3", "-5"])("rejeita %s", (input) => {
    expect(parseMoneyInput(input)).toBeNull();
  });
});

describe("datas e documentos", () => {
  it("formata data ISO sem passar por Date (sem deslocamento de fuso)", () => {
    expect(formatDate("2027-03-02")).toBe("02/03/2027");
  });

  it("soma meses respeitando o último dia do mês", () => {
    expect(addMonthsIso("2026-12-02", 3)).toBe("2027-03-02");
    expect(addMonthsIso("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("mascara CPF e CNPJ", () => {
    expect(formatDocument("12345678000190")).toBe("12.345.678/0001-90");
    expect(formatDocument("12345678901")).toBe("123.456.789-01");
  });
});
