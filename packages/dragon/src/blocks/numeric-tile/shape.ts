import type {BlockShape} from "../block";
const text={$ref:"#/definitions/text"};
export const shape:BlockShape={events:{"numeric-tile":{
  type:"object",required:["type","id","name","value"],additionalProperties:false,
  properties:{type:{const:"numeric-tile"},id:{$ref:"#/definitions/id"},name:text,value:{type:"string",pattern:"^[+−-]?[$€£¥₩₿]?[0-9]"},sub:text,past:{type:"array",minItems:2,maxItems:24,items:{type:"number",minimum:0}},
    op:{enum:["+","-","−","=","×","÷"]},color:{$ref:"#/definitions/color"},icon:{$ref:"#/definitions/iconField"},main:{const:true}},
}}};
