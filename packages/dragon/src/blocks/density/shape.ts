import type { BlockShape } from "../block";
const id={$ref:"#/definitions/id"};
export const shape:BlockShape={
  field:{type:"array",minItems:2,items:{type:"object",additionalProperties:false,required:["side","id","name"],
    properties:{side:{enum:["row","column"]},id,name:{$ref:"#/definitions/text"}}}},
  events:{"density-value":{type:"object",additionalProperties:false,required:["type","row","column","value"],
    properties:{type:{const:"density-value"},row:id,column:id,value:{type:"number",minimum:0}}}},
};
