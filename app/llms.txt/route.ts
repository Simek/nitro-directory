import { SITE_URL } from '~/lib/agents';
import { type EnrichedEntry, type LibraryPlatform } from '~/lib/types';
import { compareLibraries } from '~/lib/utils';
import data from '~/public/data.json';

export const dynamic = 'force-static';

const PLATFORM_LABELS = {
  android: 'Android',
  ios: 'iOS',
  macos: 'macOS',
  windows: 'Windows',
} satisfies Record<LibraryPlatform, string>;

const libraries = (data as EnrichedEntry[])
  .filter(library => !library.archived)
  .sort((a, b) => compareLibraries(a, b, 'downloads'));

function formatLibrary(library: EnrichedEntry) {
  const platforms = (Object.keys(PLATFORM_LABELS) as LibraryPlatform[])
    .filter(platform => library[platform])
    .map(platform => PLATFORM_LABELS[platform])
    .join(', ');
  const details = [
    platforms && `platforms: ${platforms}`,
    library.dev && 'developer tool',
    library.version && `version: ${library.version}`,
  ].filter(Boolean);

  return `- [${library.npmPkg}](${library.githubUrl}): ${library.description ?? 'No description.'} (${details.join('; ')})`;
}

export function GET() {
  const body = `# NitroUI Directory

> A registry of open-source packages for NitroUI, for building native apps with React and TypeScript.

## How to use this directory

- Search as JSON: ${SITE_URL}/api/data
  - \`q\`: matches the package name, description or GitHub URL.
  - \`platform\`: \`android\`, \`ios\`, \`macos\` and/or \`windows\`, comma-separated or repeated. Matches packages supporting any of them.
  - \`sort\`: \`updated\` (default), \`added\`, \`downloads\`, \`stars\` or \`size\`. \`direction\`: \`desc\` (default) or \`asc\`.
  - \`page\`: results come 20 per page. The response is \`{ data, pagination: { currentPage, pageSize, totalItems, totalPages } }\`.
  - Each entry includes \`npmPkg\`, \`githubUrl\`, \`description\`, supported platforms, npm downloads and GitHub stars.
- \`npmPkg\` is the name to install. Use the package manager the project already uses, and read the package's README on GitHub for peer dependencies and native setup steps.

## Packages

${libraries.map(formatLibrary).join('\n')}
`;

  return new Response(body, {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
