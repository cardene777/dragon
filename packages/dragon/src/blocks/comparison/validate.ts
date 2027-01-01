import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";

export const gridValidation =
  (paired: boolean) =>
  (diagram: Diagram, lang: NotationLang): FieldError[] => {
    const columns = diagram.blocks.comparison ?? [];
    const size = columns.length;
    const errors: FieldError[] = [];
    if (size < 2 || (paired && diagram.compare?.shape !== "side" && size !== 2))
      errors.push({
        pointer: "/blocks/comparison",
        message:
          lang === "en"
            ? "Declare at least two columns. Before and after takes exactly two."
            : "列を2つ以上書く。前と後の図は2つだけ書く",
      });
    const seen = new Set<string>();
    columns.forEach((col, i) => {
      if (seen.has(col.id))
        errors.push({
          pointer: `/blocks/comparison/${i}/id`,
          message: lang === "en" ? "Column IDs must be unique" : "同じ列のIDが2つある",
        });
      seen.add(col.id);
    });
    const check = (steps: Diagram["steps"], path: string) =>
      steps.forEach((step, i) =>
        step.events.forEach((event, j) => {
          if (event.type === "grid-row" && event.cells.length !== size)
            errors.push({
              pointer: `${path}/${i}/events/${j}/cells`,
              message:
                lang === "en" ? `Write ${size} values for this row` : `この行には値を${size}個書く`,
            });
        }),
      );
    check(diagram.steps, "/steps");
    diagram.scenes?.list.forEach((scene, i) => check(scene.steps, `/scenes/list/${i}/steps`));
    return errors;
  };
