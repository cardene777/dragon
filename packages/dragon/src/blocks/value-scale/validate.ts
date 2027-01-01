import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";

export function validateScale(d:Diagram,lang:NotationLang):FieldError[] {
  const range=d.blocks["value-scale"];
  const errors:FieldError[]=[];
  if(!range || range.max<=range.min) {
    return [{pointer:"/blocks/value-scale",message:lang==="ja"?"上限を下限より大きくする":"Use an upper limit greater than the lower limit."}];
  }
  for(const [i,band] of range.bands.entries()) {
    if(band.from<range.min||band.to>range.max||band.to<=band.from||
      range.bands.slice(0,i).some(earlier=>earlier.from<band.to&&earlier.to>band.from))
      errors.push({pointer:`/blocks/value-scale/bands/${i}`,message:lang==="ja"?"範囲の中に、重ならない区間を書く":"Write a non-overlapping band within the range."});
  }
  const steps=(items:Diagram["steps"],prefix:string)=>items.forEach((step,i)=>step.events.forEach((e,j)=>{
    if(e.type==="scale-reading"&&(e.value<range.min||e.value>range.max))errors.push({
      pointer:`${prefix}/${i}/events/${j}/value`,message:lang==="ja"?"範囲内の現在値を書く":"Write the current value within the range."});
  }));
  steps(d.steps,"/steps");
  d.scenes?.list.forEach((scene,i)=>steps(scene.steps,`/scenes/list/${i}/steps`));
  return errors;
}
