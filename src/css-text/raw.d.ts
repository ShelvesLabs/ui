// `sh-css:<name>` imports return the text of css/<name>.css (a plugin in tsdown and in vitest).
declare module "sh-css:*" {
  const text: string;
  export default text;
}
