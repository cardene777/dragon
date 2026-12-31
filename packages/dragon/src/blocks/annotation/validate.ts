import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";

export function validateAnnotation(d:Diagram,lang:NotationLang):FieldError[] {
  const length=Array.from(d.blocks.annotation ?? "").length, errors:FieldError[]=[];
  const steps=(items:Diagram["steps"],prefix:string)=>items.forEach((step,i)=>step.events.forEach((e,j)=>{
    if(e.type==="annotation"&&(e.to<e.from||e.to>length))errors.push({
      pointer:`${prefix}/${i}/events/${j}`,message:lang==="ja"?"文字列にある位置を1から数える":"Use a one-based range within the reference text."});
  }));
  steps(d.steps,"/steps");
  d.scenes?.list.forEach((scene,i)=>steps(scene.steps,`/scenes/list/${i}/steps`));
  return errors;
}
