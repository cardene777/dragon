export function isNotationJson(v: unknown): v is Record<string, unknown> {
  return (
    v !== null && typeof v === "object" && !Array.isArray(v) &&
    !Object.hasOwn(v, "version") &&
    (Object.hasOwn(v, "kind") || Object.hasOwn(v, "title"))
  );
}
