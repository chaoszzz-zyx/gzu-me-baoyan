export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Prefix raw navigation and public assets. Next.js Link handles its own prefix. */
export function withBasePath(path: string) {
  return path.startsWith('/') && !path.startsWith('//') ? basePath + path : path;
}
