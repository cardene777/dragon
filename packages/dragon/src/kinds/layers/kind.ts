import type { Kind } from "../kind";
import {
  infoTechnologyNames,
  isTechnologyInfo,
  technologyLogoNames,
} from "../../blocks/pop/info-logos";

export const kind: Kind = {
  detail: { headings: "layers", targets: ["box"] },
  name: "layers",
  readerOnRender: ({ info }) => info?.some(isTechnologyInfo) ?? false,
  artworkLogoNames: (info) =>
    isTechnologyInfo(info) ? infoTechnologyNames(info.text).filter(technologyLogoNames) : [],
  accepts: ["place", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  later: true,
};
