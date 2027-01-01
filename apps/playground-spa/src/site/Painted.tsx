import { Fragment, type ReactElement } from "react";

import type { Span } from "../editor/highlight";

export function Painted({ lines }: { lines: readonly (readonly Span[])[] }): ReactElement {
  return (
    <>
      {lines.map((spans, i) => (
        <Fragment key={i}>
          {i > 0 && "\n"}
          {spans.map(({ text, role }, j) =>
            role ? (
              <span key={j} data-syn={role}>
                {text}
              </span>
            ) : (
              <Fragment key={j}>{text}</Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  );
}
