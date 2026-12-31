import { attrs, quote } from "../../print-kit";
import { fail, readAttrs, readName } from "../../read-kit";
import type { BlockReading } from "../block";
import { readLook } from "../color/read";
export const reading:BlockReading<{annotationCode:string;annotationSpan:string}>={
  read:{
    code(source,state){
      state.beforeSteps(source);
      const code=readName(source,4,state.m);
      if(!code.value||code.rest<source.text.length||state.figure.annotation)throw fail(source,0,state.m.annotationCode);
      state.figure.annotation=code.value;
    },
    part(source,state){
      const m=/^part\s+(\d+)-(\d+)\s+as\s+(.+?):\s*/u.exec(source.text);
      const from=Number(m?.[1]),to=Number(m?.[2]);
      if(!m||from<1||to<from||to>Array.from(state.figure.annotation ?? "").length)throw fail(source,0,state.m.annotationSpan);
      const name=readName({...source,text:m[3]!.trim()},0,state.m).value;
      const detail=readName(source,m[0].length,state.m);
      if(!name||!detail.value)throw fail(source,0,state.m.annotationSpan);
      const given=detail.rest<source.text.length?readAttrs(source,detail.rest,state.attrs.part ?? [],state.m,["main"]):new Map();
      const look=readLook(source,given,state.m);
      state.inStep(source).events.push({type:"annotation",from,to,name,sub:detail.value,...look,...(given.has("main")?{main:true}:{})});
    },
  },
  settle(state,head){if(!state.figure.annotation)throw fail(head,0,state.m.annotationCode);},
  print:{
    lead:d=>d.annotation?[`code ${quote(d.annotation)}`]:[],
    events:{annotation:e=>`part ${e.from}-${e.to} as ${quote(e.name)}: ${quote(e.sub)}${attrs([["color",e.color],["icon",e.icon]],e.main?["main"]:[])}`},
  },
  messages:{ja:{annotationCode:"code に分ける番号か言葉を書く",annotationSpan:"1から数えた範囲と名前と説明を書く"},
    en:{annotationCode:"Write the reference text after code.",annotationSpan:"Write a one-based range, name, and description."}},
};
