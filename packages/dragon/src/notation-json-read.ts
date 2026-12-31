import { registerShortJson, type Read } from "./diagram-read";
import { notationJsonInput } from "./notation-json";
import { readForm, resolveFormPath } from "./notation-json-form";
import { validateDiagram, type CheckOptions, type Diagram, type FieldError } from "./schema";
import { DEFAULT_LANG } from "./words";

function readShortJson(input: Record<string, unknown>, options: CheckOptions): Read {
  const lang = options.lang ?? DEFAULT_LANG;
  const form = readForm(input, lang);
  if (form.issues.length) return { ok: false, errors: form.issues };
  const authored = notationJsonInput(form.data, lang);
  const located = (error: FieldError) => ({
    ...error,
    pointer: resolveFormPath(error.pointer, form.paths),
  });
  if (authored.blocked) return { ok: false, errors: authored.errors.map(located) };
  const checked = validateDiagram(authored.diagram, options);
  const errors = [
    ...authored.errors,
    ...(checked.ok
      ? []
      : checked.errors
          .map((error) => ({ ...error, pointer: authored.path(error.pointer) }))
          .filter(
            ({ pointer }) =>
              !authored.errors.some(
                (problem) =>
                  pointer === problem.pointer || pointer.startsWith(problem.pointer + "/"),
              ),
          )),
  ];
  if (errors.length) {
    const seen = new Set<string>();
    return {
      ok: false,
      errors: errors.map(located).filter(({ pointer }) => {
        if (seen.has(pointer)) return false;
        seen.add(pointer);
        return true;
      }),
    };
  }
  return { ok: true, diagram: authored.diagram as unknown as Diagram, warnings: [] };
}

registerShortJson(readShortJson);
