const date = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function communicationDate(value: string) {
  return date.format(new Date(value));
}

export function pageNumber(value: string | null) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= 1_000_000
    ? number
    : 1;
}
