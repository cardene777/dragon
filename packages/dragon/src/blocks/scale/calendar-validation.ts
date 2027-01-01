import type { Diagram, FieldError } from "../../schema";
import type { NotationLang } from "../../words";
import { days } from "./calendar";

export function validateCalendar(d:Diagram,lang:NotationLang):FieldError[] {
  const scale=d.blocks.scale;
  if(scale?.calendar && Number.isFinite(days(scale.calendar)) && scale.length==="1d" && scale.count>1) return [];
  return [{pointer:"/blocks/scale",message:lang==="ja"?"実在する日付から2日以上の期間を指定する":"Declare a valid start date and at least two days."}];
}
