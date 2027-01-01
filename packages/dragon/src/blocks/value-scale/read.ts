import { attrs, quote } from "../../print-kit";
import { fail, isOneOf, readAttrs, readName, skipSpaces } from "../../read-kit";
import type { BlockReading } from "../block";
import { COLORS } from "../definition-values";
import type { ValueBand } from "./block";
const decimal="([+−-]?[0-9]+(?:\\.[0-9]+)?)";
const pair=new RegExp("^"+decimal+"\\s+"+decimal+"(?=\\s|$)","u");
const num=(v:string)=>Number(v.replace("−","-"));
export const reading:BlockReading<{scaleRange:string;scaleValue:string}>={
  read:{
    range(source,state){
      state.beforeSteps(source);
      const text=source.text.slice(6).trim(), found=pair.exec(text);
      if(!found||found[0]!==text||state.figure.valueScale)throw fail(source,0,state.m.scaleRange);
      const min=num(found[1]!),max=num(found[2]!);
      if(!Number.isFinite(min)||!Number.isFinite(max)||max<=min)throw fail(source,0,state.m.scaleRange);
      state.figure.valueScale={min,max,...(state.head.has("unit")?{unit:state.head.get("unit")!.value}:{}),bands:[]};
    },
    band(source,state){
      state.beforeSteps(source);
      const scale=state.figure.valueScale;
      const colon=source.text.indexOf(":");
      if(!scale||colon<5)throw fail(source,0,state.m.scaleRange);
      const label=readName({...source,text:source.text.slice(0,colon).trimEnd()},5,state.m).value;
      const at=skipSpaces(source.text,colon+1);
      const found=pair.exec(source.text.slice(at));
      if(!found||!label)throw fail(source,at,state.m.scaleRange);
      const from=num(found[1]!),to=num(found[2]!);
      if(from<scale.min||to>scale.max||to<=from||scale.bands.some(b=>from<b.to&&to>b.from))throw fail(source,at,state.m.scaleRange);
      const rest=skipSpaces(source.text,at+found[0].length);
      const color=rest<source.text.length?readAttrs(source,rest,state.attrs.band ?? [],state.m).get("color"):undefined;
      if(color&&!isOneOf(COLORS,color.value))throw fail(source,color.at,state.m.badColor);
      scale.bands.push({name:label,from,to,...(color?{color:color.value as ValueBand["color"]}:{})});
    },
    set(source,state){
      const match=new RegExp("^set\\s+now\\s*:\\s*"+decimal+"$","u").exec(source.text);
      const value=match?num(match[1]!):NaN;
      const scale=state.figure.valueScale;
      if(!scale||!Number.isFinite(value)||value<scale.min||value>scale.max)throw fail(source,0,state.m.scaleValue);
      state.inStep(source).events.push({type:"scale-reading",value});
    },
  },
  settle(state,head){if(!state.figure.valueScale?.bands.length)throw fail(head,0,state.m.scaleRange);},
  print:{
    lead:(d)=>d.valueScale?[`range ${d.valueScale.min} ${d.valueScale.max}`,...d.valueScale.bands.map(b=>`band ${quote(b.name)}: ${b.from} ${b.to}${attrs([["color",b.color]])}`)]:[],
    events:{"scale-reading":e=>`set now: ${e.value}`},
  },
  messages:{ja:{scaleRange:"range の範囲内に重ならない band を書く",scaleValue:"range の範囲内の今の値を書く"},
    en:{scaleRange:"Write a range and non-overlapping bands within it.",scaleValue:"Write a current value inside the range."}},
};
