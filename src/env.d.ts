/// <reference types="astro/client" />
declare module '*.frag?raw' { const src: string; export default src; }
declare module '*.glsl?raw' { const src: string; export default src; }
/** Build time only: Netlify's build variables (BaseLayout reads CONTEXT). */
declare const process: { env: Record<string, string | undefined> };
