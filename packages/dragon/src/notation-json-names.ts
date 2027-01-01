/** Exceptions to the spelling of notation keywords and their English plurals. */
export const fieldNames: Readonly<Record<string, string>> = {
  sub: "note",
  label: "text",
  body: "say",
  region: "group",
  labelSide: "side",
};
export const eventNames: Readonly<Record<string, readonly [string, string?]>> = {
  action: ["act", "box"],
  strip: ["set", "field"],
  set: ["set", "item"],
  move: ["move", "box"],
  branch: ["branch", "branch"],
  gauge: ["gauge", "gauge"],
  commit: ["commit", "id"],
  swap: ["swap", "box"],
  delete: ["delete", "branch"],
  call: ["call"],
  return: ["return", "box"],
  write: ["write", "box"],
  check: ["check", "box"],
  emit: ["emit", "box"],
  calc: ["calc", "box"],
  revert: ["revert", "box"],
  lookup: ["lookup", "field"],
  cell: ["cell", "field"],
  formula: ["formula", "field"],
};
export const plural = (word: string) =>
  /[^aeiou]y$/u.test(word)
    ? word.slice(0, -1) + "ies"
    : /(?:s|x|ch|sh)$/u.test(word)
      ? word + "es"
      : word + "s";
