/** Remap surface paint compiled for the original palette without changing its line colors. */
const SURFACE_MIX = /(^|[;{])(\s*(?:fill|background(?:-color)?)\s*:\s*)color-mix\(in srgb,\s*var\(--(c(?:-[a-z]+)?|coin|pp-t|surf|ink|mute)\)[^;{}]*?\)(?=\s*(?:;|\}|!important|$))/gu;

export function roleFace(color: string): string {
  if (color === "c") return "var(--face,var(--sunk))";
  if (color === "pp-t" || color === "coin") return "var(--face-amber,var(--sunk))";
  if (color === "surf") return "var(--surf)";
  if (color === "ink" || color === "mute") return "var(--sunk)";
  return `var(--face-${color.replace(/^c-/u, "")},var(--sunk))`;
}

export function faceDeclarations(css: string): string {
  return css.replace(SURFACE_MIX, (_m, before, property, color) => before + property + roleFace(color));
}
