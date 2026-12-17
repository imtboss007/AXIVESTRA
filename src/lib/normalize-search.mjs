export function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesSearchText(value, query) {
  const needle = normalizeSearchText(query);
  return !needle || normalizeSearchText(value).includes(needle);
}
