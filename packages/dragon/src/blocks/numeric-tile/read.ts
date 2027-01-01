import { attrs, quote, shown } from "../../print-kit";
import { fail, isOneOf, readAttrs, readDeclared, readName } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { BlockReading, ParseState } from "../block";
import { readLook } from "../color/read";
import { readAmount } from "./amount";
import type { NumericTile } from "./block";

const ops=["+","-","−","=","×","÷"] as const;

function tile(word: "term"|"metric",source:SourceLine,state:ParseState) {
  const cut=/^[^":]*(?:"(?:[^"\\]|\\.)*"[^":]*)*:/u.exec(source.text);
  if(!cut)throw fail(source,0,state.m.numericTile);
  const colon=cut[0].length-1;
  const declared=readDeclared({...source,text:source.text.slice(0,colon).trimEnd()},word,[],state.m);
  const value=readName(source,colon+1,state.m);
  if(!value.value || !readAmount(value.value))throw fail(source,colon,state.m.numericTile);
  const given=value.rest<source.text.length?readAttrs(source,value.rest,state.attrs[word] ?? [],state.m,["main"]):new Map();
  const {note,...look}=readLook(source,given,state.m);
  const op=given.get("op");
  if(op&&!isOneOf(ops,op.value))throw fail(source,op.at,state.m.numericTile);
  const past=given.get("past");
  const numbers=past?.value.trim().split(/\s+/u).map(Number);
  if(past&&(numbers!.length<2||numbers!.length>24||!numbers!.every((n:number)=>Number.isFinite(n)&&n>=0)))throw fail(source,past.at,state.m.pastNumbers);
  const event:NumericTile={type:"numeric-tile",id:declared.id,name:declared.name ?? declared.id,value:value.value,
    ...look,...(note?{sub:note}:{}),...(numbers?{past:numbers}:{}),...(op?{op:op.value as NumericTile["op"]}:{}),...(given.has("main")?{main:true}:{})};
  state.inStep(source).events.push(event);
}

export const reading:BlockReading<{numericTile:string;pastNumbers:string}>={
  read:{term:(s,p)=>tile("term",s,p),metric:(s,p)=>tile("metric",s,p)},
  print:{events:{"numeric-tile":(e,kind)=>`${kind==="sum"?"term":"metric"} ${e.id}${shown(e.id,e.name)}: ${quote(e.value)}${attrs([["op",e.op],["note",e.sub],["past",e.past?.join(" ")],["icon",e.icon],["color",e.color]],e.main?["main"]:[])}`}},
  messages:{ja:{numericTile:"名前の後にコロンと金額か件数を書く",pastNumbers:"past は0以上の数を空白で区切って2つから24つまで書く (例 past: 540 580 610 728)"},en:{numericTile:"Write a colon and numeric value after the name.",pastNumbers:"past takes 2 to 24 numbers of 0 or more, separated by spaces (e.g. past: 540 580 610 728)."}},
};
