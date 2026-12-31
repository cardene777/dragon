/** 英字の単位は数と間を空ける。円や足などの単位は数に続ける。 */
export function chartUnit(unit: string): string {
  const label = unit.trim();
  return /^[A-Za-z]/u.test(label) ? " " + label : label;
}
