/**
 * Characters that must never reach a label the interface renders as one line.
 *
 * C0/C1 controls can add line breaks or terminal effects, and the bidi
 * controls (LRM/RLM and the embeddings/overrides/isolates) let a name reorder
 * the text around it, so "Ada" can render as "adA" or hide a suffix. Ordinary
 * scripts and emoji joiners are left alone.
 */
const UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g

/** Strips the invisible/control characters from a user-typed label. */
export const cleanText = (value: string): string => value.replace(UNSAFE_TEXT, '')
