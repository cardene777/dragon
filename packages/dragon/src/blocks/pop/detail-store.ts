import type { mountDetail } from "./detail-menu";

let mount: typeof mountDetail | undefined;
let pending: Promise<typeof mountDetail> | undefined;

export function registerDetailMenu(value: typeof mountDetail): void {
  mount = value;
}

export const detailMenu = (): typeof mountDetail | undefined => mount;

export function loadDetailMenu(): Promise<typeof mountDetail> {
  if (mount) return Promise.resolve(mount);
  return (pending ??= import("./detail-menu").then(
    ({ mountDetail }) => (mount = mountDetail),
    (error: unknown) => {
      pending = undefined;
      throw error;
    },
  ));
}
