// For the type check only: content.config.ts reads NODE_ENV while the site is being built.
declare const process: { env: Record<string, string | undefined> };
