/**
 * Characters that must never reach a label the interface renders as one line.
 *
 * C0/C1 controls can add line breaks or terminal effects, and the bidi
 * controls (LRM/RLM and the embeddings/overrides/isolates) let a name reorder
 * the text around it, so "Ada" can render as "adA" or hide a suffix. The soft
 * hyphen, zero-width space, word joiner and byte-order mark are invisible for
 * the same reason, and the line/paragraph separators split a one-line label.
 * Ordinary scripts and emoji joiners (U+200C/U+200D) are left alone.
 */
const UNSAFE_TEXT =
  /[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g

/** Strips the invisible/control characters from a user-typed label. */
export const cleanText = (value: string): string => value.replace(UNSAFE_TEXT, '')
