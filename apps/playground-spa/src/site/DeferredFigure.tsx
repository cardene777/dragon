import type { ComponentProps, ReactElement } from "react";
import { LaterFailed } from "../catalog/LaterFailed";
import { FigureWaiting } from "./FigureWaiting";
import { laterChunk, useLater } from "./later";

const FIGURE = laterChunk(() => import("./LiveFigure"));
type Props = ComponentProps<typeof import("./LiveFigure").LiveFigure>;

export function DeferredFigure(props: Props): ReactElement {
  const later = useLater(FIGURE);
  if (later.status === "ready") return <later.value.LiveFigure {...props} />;
  return (
    <div className={props.className} data-loading-figure="">
      {later.status === "failed" ? (
        <LaterFailed lang={props.lang} />
      ) : (
        <FigureWaiting lang={props.lang} />
      )}
    </div>
  );
}
