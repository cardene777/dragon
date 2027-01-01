/** 計算した量は桁を区切る。単位が混ざる時は数だけにする */
export function amountWriter(labels: readonly string[]): (value: number) => string {
  const leads = labels.map((label) => /^[\d,.]+/u.exec(label.trim())?.[0] ?? "");
  const units = new Set(labels.map((label, i) => label.trim().slice(leads[i]!.length)));
  const digits = Math.max(0, ...leads.map((lead) => lead.split(".")[1]?.length ?? 0));
  const unit = units.size === 1 ? [...units][0]! : "";
  return (value) =>
    value.toLocaleString("en-US", {
      maximumFractionDigits: digits,
    }) + unit;
}
