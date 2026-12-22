import source from '../../../CHANGELOG.md?raw';

export interface Version { version: string; date: string; items: string[] }
/** CHANGELOG.md is the only place where the news are written: the app, the repository and the releases read it. */
export const parseChangelog = (text: string): Version[] => text.split(/^## /m).slice(1).map((part) => {
  const [head, ...lines] = part.split('\n'), m = /^(\S+)\s*\((.+)\)/.exec(head);
  return { version: m?.[1] ?? head.trim(), date: m?.[2] ?? '', items: lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()) };
});
export const VERSIONS = parseChangelog(source);

const KEY = 'fucim:versao';
/** True once after an update, for who already uses the app. */
export function hasNews(uses: boolean): boolean {
  try { if (!uses) { localStorage.setItem(KEY, __APP_VERSION__); return false; } return localStorage.getItem(KEY) !== __APP_VERSION__; } catch { return false; }
}
export const newsSeen = () => { try { localStorage.setItem(KEY, __APP_VERSION__); } catch { /* the notice just shows again */ } };
