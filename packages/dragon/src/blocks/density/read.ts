import { shown } from "../../print-kit";
import { fail, readDeclared } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { BlockReading, ParseState } from "../block";
import type { DensityAxis } from "./block";
function axis(side:DensityAxis["side"],s:SourceLine,p:ParseState) {
  p.beforeSteps(s);
  const a=readDeclared(s,side,[],p.m);
  const axes=p.figure.density ??= [];
  if(axes.some(x=>x.side===side&&x.id===a.id))throw fail(s,a.idAt,p.m.duplicate(a.id));
  axes.push({side,id:a.id,name:a.name ?? a.id});
}
export const reading:BlockReading<{densityAxes:string;densityCell:string}>={
  read:{
    column:(s,p)=>axis("column",s,p),
    row:(s,p)=>axis("row",s,p),
    set(source,state){
      const match=/^set\s+([^.:\s]+)\.([^:\s]+)\s*:\s*(\d+(?:\.\d+)?)$/u.exec(source.text);
      const axes=state.figure.density ?? [];
      const value=Number(match?.[3]);
      if(!match||!Number.isFinite(value)||!axes.some(a=>a.side==="row"&&a.id===match[1])||
        !axes.some(a=>a.side==="column"&&a.id===match[2]))throw fail(source,0,state.m.densityCell);
      state.inStep(source).events.push({type:"density-value",row:match[1]!,column:match[2]!,value});
    },
  },
  settle(state,head){
    const axes=state.figure.density ?? [];
    if(!axes.some(a=>a.side==="row")||!axes.some(a=>a.side==="column"))throw fail(head,0,state.m.densityAxes);
  },
  print:{
    lead:d=>(d.density ?? []).map(a=>`${a.side} ${a.id}${shown(a.id,a.name)}`),
    events:{"density-value":e=>`set ${e.row}.${e.column}: ${e.value}`},
  },
  messages:{ja:{densityAxes:"column と row を1つ以上ずつ書く",densityCell:"宣言した行.列と0以上の数を書く"},
    en:{densityAxes:"Declare at least one row and one column.",densityCell:"Write a declared row.column and a nonnegative number."}},
};
