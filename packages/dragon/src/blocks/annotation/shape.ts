import type { BlockShape } from "../block";
const text={$ref:"#/definitions/text"},position={type:"integer",minimum:1};
export const shape:BlockShape={field:text,events:{annotation:{type:"object",additionalProperties:false,
  required:["type","from","to","name","sub"],properties:{type:{const:"annotation"},from:position,to:position,name:text,sub:text,
    color:{$ref:"#/definitions/color"},icon:{$ref:"#/definitions/iconField"},main:{const:true}}}}};
