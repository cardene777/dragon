import type { ReactElement } from "react";

import { type Lang, TEXT } from "../text";

export function FigureWaiting({ lang }: { lang: Lang }): ReactElement {
  return (
    <p className="figure-waiting" data-figure="waiting" role="status">
      {TEXT[lang].site.catalog.loading}
    </p>
  );
}
