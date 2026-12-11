/// <reference lib="webworker" />

declare module '*.woff2?url' {
  const src: string;
  export default src;
}

declare module '*.glsl?raw' {
  const src: string;
  export default src;
}
