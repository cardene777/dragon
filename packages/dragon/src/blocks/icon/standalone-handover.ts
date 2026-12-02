/** 別々の standalone の classic script が分け合う Tabler の絵柄表 */
const KEY = Symbol.for("@cardenelabs/dragon/tabler");
const globals = globalThis as { [key: symbol]: unknown };
type TablerTable = Readonly<Record<string, string>>;
type RegisterTabler = (table: TablerTable) => void;

/** 絵柄表を本体へ渡す。本体がまだ無ければ、後から受け取れるように置く */
export function offerTabler(table: TablerTable): void {
  const register = globals[KEY];
  if (typeof register === "function") (register as RegisterTabler)(table);
  else globals[KEY] = table;
}

/** 絵柄表を受け取る。絵柄の script が後から動く時は、登録する処理を受け渡す */
export function acceptTabler(register: RegisterTabler): void {
  const table = globals[KEY];
  if (table !== null && typeof table === "object") register(table as TablerTable);
  globals[KEY] = register;
}
