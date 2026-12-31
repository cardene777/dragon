import "./notation-json-read";
import { readDiagram } from "./diagram-read";
import { notationJsonOutput } from "./notation-json";
import { writeForm } from "./notation-json-form";
import type { CheckOptions } from "./schema";

export { FORMAT_VERSION, readDiagram, type Read } from "./diagram-read";

export function printJson(
  input: unknown,
  options: CheckOptions & { formatVersion?: 2 } = {},
): string {
  const read = readDiagram(input, options);
  if (!read.ok)
    throw new Error(read.errors.map((error) => `${error.pointer} ${error.message}`).join("\n"));
  return JSON.stringify(
    options.formatVersion === 2 ? read.diagram : writeForm(notationJsonOutput(read.diagram)),
    null,
    2,
  );
}
