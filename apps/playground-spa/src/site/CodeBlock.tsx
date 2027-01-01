import {
  type CSSProperties,
  Fragment,
  type HTMLAttributes,
  type ReactElement,
  useState,
} from "react";

import type { Span } from "../editor/highlight";
import type { Lang } from "../text";
import { Painted } from "./Painted";

export type CodeLanguage = "notation" | "json" | "html" | "javascript" | "terminal";

const LABELS = {
  notation: { ja: "dragon記法", en: "dragon notation" },
  json: { ja: "JSON", en: "JSON" },
  html: { ja: "HTML", en: "HTML" },
  javascript: { ja: "JavaScript", en: "JavaScript" },
  terminal: { ja: "ターミナル", en: "Terminal" },
};
const COPY = {
  ja: { idle: "コピー", done: "コピーしました", failed: "コピーできませんでした" },
  en: { idle: "Copy", done: "Copied", failed: "Could not copy" },
};

type DataAttributes = { [key: `data-${string}`]: string };

interface Props {
  lang: Lang;
  language: CodeLanguage;
  lines: readonly (readonly Span[])[];
  text: string;
  className?: string;
  pre?: HTMLAttributes<HTMLPreElement> & DataAttributes;
  copyAttributes?: DataAttributes;
  link?: ReactElement;
}

export function CodeBlock({
  lang,
  language,
  lines,
  text,
  className,
  pre,
  copyAttributes,
  link,
}: Props): ReactElement {
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("done");
    } catch {
      setCopyState("failed");
    }
  };
  const numbered = lines.length > 1;
  return (
    <div className={className ? `site-code-block ${className}` : "site-code-block"}>
      <div className="site-code-bar">
        <span>{LABELS[language][lang]}</span>
        <button
          {...copyAttributes}
          type="button"
          className="site-code-action"
          aria-live="polite"
          onClick={() => void copy()}
        >
          {COPY[lang][copyState]}
        </button>
        {link}
      </div>
      <pre {...pre}>
        <code
          className="site-code-lines"
          data-numbered={numbered}
          style={{ "--code-digits": String(lines.length).length } as CSSProperties}
        >
          {lines.map((spans, i) => (
            <Fragment key={i}>
              {i > 0 && "\n"}
              <span className="site-code-line">
                {numbered && (
                  <span className="site-code-number" aria-hidden="true" data-number={i + 1} />
                )}
                <Painted lines={[spans]} />
              </span>
            </Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
