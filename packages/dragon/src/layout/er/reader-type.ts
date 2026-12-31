/** 手書き風の表の字。行の字を、箱の説明の字より大きくする */
import { readerUnit } from "../../blocks/box/reader";
import { ER_TYPE } from "../../look/er";
import { READER_LOOK } from "../../look/typography";
import type { TextStyle } from "../../look/values";

const SIZE = READER_LOOK.tables.type;

export const tableType = (): Record<keyof typeof SIZE, TextStyle> => {
  const sized = ({ family, weight }: TextStyle, size: number): TextStyle => ({
    family,
    weight,
    size: readerUnit(size),
  });
  return {
    title: sized(ER_TYPE.title, SIZE.title),
    field: sized(ER_TYPE.field, SIZE.field),
    value: sized(ER_TYPE.valueJa, SIZE.value),
  };
};
