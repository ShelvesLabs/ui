// The data bit stream of one byte-mode segment, built as a string of "0" and "1".

const BYTE_MODE = 0b0100;
const TERMINATOR = 4;
// The two pad codewords, alternated from the first until the data capacity is full.
const PAD = [0b11101100, 0b00010001] as const;

const countBits = (version: number) => (version < 10 ? 8 : 16);

export const binary = (value: number, width: number) => value.toString(2).padStart(width, "0");

/** Whether `length` bytes fit in `capacity` data codewords at this version. */
export const fits = (length: number, version: number, capacity: number) =>
  4 + countBits(version) + 8 * length <= 8 * capacity;

/** The data codewords: mode, count, the bytes, the terminator, zeros to a whole byte, then pad. */
export function dataCodewords(bytes: Uint8Array, version: number, capacity: number): number[] {
  let bits = binary(BYTE_MODE, 4) + binary(bytes.length, countBits(version));
  for (const byte of bytes) bits += binary(byte, 8);
  bits += "0".repeat(Math.min(TERMINATOR, 8 * capacity - bits.length));
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0");
  const words: number[] = [];
  for (let at = 0; at < bits.length; at += 8)
    words.push(Number.parseInt(bits.slice(at, at + 8), 2));
  for (let i = 0; words.length < capacity; i++) words.push(PAD[i % 2]);
  return words;
}
