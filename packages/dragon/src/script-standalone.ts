export { mountDiagram } from "./script-offline";

const script = document.currentScript;
if (script instanceof HTMLScriptElement && script.src) {
  const href = new URL("./dragon.css", script.src).href;
  const ensureStyles = () => {
    const styles = document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]');
    if ([...styles].some((link) => link.href === href)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", ensureStyles, { once: true });
  else ensureStyles();
}
