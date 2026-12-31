/** CSS animation delays encode the selected time. Reset elapsed time when seeking. */
export function rewindAnimations(figure: Element): void {
  if (typeof figure.getAnimations !== "function") return;
  for (const animation of figure.getAnimations({ subtree: true })) animation.currentTime = 0;
}
