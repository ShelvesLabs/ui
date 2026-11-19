// The license comment at the top of every built script; `/*!` keeps it through bundlers.
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const { name, version } = JSON.parse(read("package.json"));
const license = read("LICENSE");
const holder = /^Copyright \(c\) (\d{4}(?:\s*[-–]\s*\d{4})?) (.+)$/m.exec(license);
if (!holder) throw new Error("LICENSE has no 'Copyright (c) <year> <holder>' line");

export const BANNER = `/*! ${name} ${version} | ${license.trim().split("\n", 1)[0].trim()} | (c) ${holder[1]} ${holder[2].trim()}
 * Icon paths derived from Lucide (ISC, https://lucide.dev; portions from Feather, MIT) and Tabler Icons (MIT, https://tabler.io/icons). See THIRD_PARTY_NOTICES. */`;
