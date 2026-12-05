import { type EnrichedEntry } from '~/lib/types';

export const SITE_URL = 'https://nitro.directory';

export type AgentPlatform = 'ios' | 'android';

export function getPackageName(library: EnrichedEntry) {
  return library.npmPkg ?? library.githubUrl.split('/').filter(Boolean).at(-1) ?? library.githubUrl;
}

export function getInstallCommand(library: EnrichedEntry) {
  return library.npmPkg ? `npm install ${library.dev ? '--save-dev ' : ''}${library.npmPkg}` : null;
}

export function getPlatforms(library: EnrichedEntry): AgentPlatform[] {
  return [library.ios && 'ios', library.android && 'android'].filter(Boolean) as AgentPlatform[];
}

export function filterLibraries(
  libraries: EnrichedEntry[],
  { query, platform }: { query?: string | null; platform?: string | null }
) {
  const terms = query?.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];

  return libraries.filter(library => {
    if (platform === 'ios' && !library.ios) {
      return false;
    }
    if (platform === 'android' && !library.android) {
      return false;
    }

    const haystack = [library.npmPkg, library.description, library.githubUrl].filter(Boolean).join(' ').toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}

export const AGENT_PROMPT = `I want to use packages from the NitroUI Directory (${SITE_URL}), a registry of open-source NitroUI packages.

1. Read ${SITE_URL}/llms.txt for the package list and how to search it. For filtered JSON, fetch ${SITE_URL}/api/data?q=<keywords>&platform=<ios|android>.
2. Based on what I'm building, recommend the best package(s), and briefly explain why.
3. Once I confirm, install it with the package manager this project already uses (check the lockfile), and follow the package's README on GitHub for any extra native setup steps.`;
