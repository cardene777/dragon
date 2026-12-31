import { tileLayout } from "../../blocks/numeric-tile/layout";
import type { DiagramModel } from "../../schema";
export const layout=(diagram:DiagramModel)=>tileLayout(diagram,"dashboard");
