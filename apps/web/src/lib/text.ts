export const slug = (text: string) =>
  text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-|-$/gu, '')

/** Digits that belong to a name, such as the one in Me4U, stay with it. */
const NUMBER = /(?<![\p{L}\d.,])(\d[\d,]*\d(?:\.\d+)?|\d(?:\.\d+)?)/u

/** Splits text so that every other part is a number. */
export const splitNumbers = (text: string) => text.split(NUMBER)
