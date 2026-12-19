const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dataSP = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const SO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatarMoeda(valor: number): string {
  return moeda.format(valor);
}

/** dd/mm/aaaa. Datas com hora são lidas no fuso de São Paulo; datas puras (YYYY-MM-DD) não mudam de dia. */
export function formatarData(data: string | Date): string {
  if (typeof data === "string") {
    const m = SO_DATA.exec(data);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  }
  return dataSP.format(typeof data === "string" ? new Date(data) : data);
}
