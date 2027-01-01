import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";

export function validateDensity(d:Diagram,lang:NotationLang):FieldError[] {
  const rows=new Set<string>(), columns=new Set<string>(), errors:FieldError[]=[];
  for(const [i,axis] of (d.blocks.density ?? []).entries()) {
    const own=axis.side==="row"?rows:columns;
    if(own.has(axis.id)) errors.push({pointer:`/blocks/density/${i}/id`,message:lang==="ja"?"同じIDは一度だけ使う":"Use each axis identifier once."});
    own.add(axis.id);
  }
  if(!rows.size||!columns.size) errors.push({pointer:"/blocks/density",message:lang==="ja"?"列と行を1つ以上ずつ書く":"Declare at least one column and one row."});
  const steps=(items:Diagram["steps"],prefix:string)=>items.forEach((step,i)=>step.events.forEach((e,j)=>{
    if(e.type==="density-value"&&(!rows.has(e.row)||!columns.has(e.column)))errors.push({
      pointer:`${prefix}/${i}/events/${j}`,message:lang==="ja"?"宣言した行と列のIDを書く":"Use the identifier of a declared row and column."});
  }));
  steps(d.steps,"/steps");
  d.scenes?.list.forEach((scene,i)=>steps(scene.steps,`/scenes/list/${i}/steps`));
  return errors;
}
