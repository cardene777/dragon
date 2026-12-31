import type { Box, Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";

export function invalidParent(start:string, boxes:ReadonlyMap<string,Box>): {loop:boolean;id:string}|undefined {
  const visited = new Set([start]);
  for(let parent=boxes.get(start)?.parent;parent;parent=boxes.get(parent)?.parent){
    if(visited.has(parent))return {loop:true,id:parent};
    if(!boxes.has(parent))return {loop:false,id:parent};
    visited.add(parent);
  }
  return undefined;
}

export function nestingErrors(diagram:Diagram,lang:NotationLang):FieldError[] {
  const boxes=diagram.blocks.box ?? [];
  const byId=new Map(boxes.map(box=>[box.id,box]));
  return boxes.flatMap((box,i)=>{
    const defect=invalidParent(box.id,byId);
    if(!defect)return [];
    return [{pointer:`/blocks/box/${i}/parent`,message:lang==="en"
      ? defect.loop?"A scope cannot contain itself":`Unknown parent ${defect.id}`
      : defect.loop?"範囲を自分の内側に置けない":`親の範囲 ${defect.id} を宣言していない`}];
  });
}
