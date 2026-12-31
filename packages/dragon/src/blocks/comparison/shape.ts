import type { BlockShape } from "../block";

const text = { $ref: "#/definitions/text" };
export const shape: BlockShape = {
  field: {type:"array", minItems:2, items:{$ref:"#/definitions/gridColumn"}},
  definitions: {
    gridColumn: {
      type:"object", additionalProperties:false, required:["id","name"],
      properties:{id:{$ref:"#/definitions/id"}, name:text, sub:text, main:{const:true},
        color:{$ref:"#/definitions/color"}, icon:{$ref:"#/definitions/iconField"}},
    },
  },
  events: {
    "grid-row": {
      type:"object", additionalProperties:false, required:["type","name","cells"],
      properties:{type:{const:"grid-row"},name:text,cells:{type:"array",minItems:2,items:text}},
    },
  },
};
