import type { BlockShape } from "../block";
const number={type:"number"},text={$ref:"#/definitions/text"};
export const shape:BlockShape={
  field:{type:"object",additionalProperties:false,required:["min","max","bands"],properties:{min:number,max:number,unit:text,
    bands:{type:"array",minItems:1,items:{type:"object",additionalProperties:false,required:["name","from","to"],
      properties:{name:text,from:number,to:number,color:{$ref:"#/definitions/color"}}}}}},
  events:{"scale-reading":{type:"object",additionalProperties:false,required:["type","value"],properties:{type:{const:"scale-reading"},value:number}}},
};
