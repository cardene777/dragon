import { comparisonLayout } from "../../blocks/comparison/layout";
import type { DiagramModel } from "../../schema";

export const layout = (diagram:DiagramModel) => comparisonLayout(diagram,"columns");
