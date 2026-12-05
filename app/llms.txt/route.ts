import { getInstallCommand, getPackageName, getPlatforms, SITE_URL } from '~/lib/agents';
import { type EnrichedEntry } from '~/lib/types';
import data from '~/public/data.json';

export const dynamic = 'force-static';

const libraries = (data as EnrichedEntry[]).filter(library => !library.archived);

function formatLibrary(library: EnrichedEntry) {
  const platforms = getPlatforms(library)
    .map(platform => (platform === 'ios' ? 'iOS' : 'Android'))
    .join(', ');
  const install = getInstallCommand(library);
  const details = [
    platforms && `platforms: ${platforms}`,
    library.dev && 'developer tool',
    library.version && `version: ${library.version}`,
    install && `install: \`${install}\``,
  ].filter(Boolean);

  return `- [${getPackageName(library)}](${library.githubUrl}): ${library.description ?? 'No description.'} (${details.join('; ')})`;
}

export function GET() {
  const body = `# NitroUI Directory

> A registry of open-source packages for NitroUI, for building native iOS and Android apps with React and TypeScript.

## How to use this directory

- Full catalog as JSON: ${SITE_URL}/api/data
- Filtered search: ${SITE_URL}/api/data?q=<keywords>&platform=<ios|android>
  - \`q\` matches the package name, description and GitHub URL. Every word must match.
  - \`platform\` limits results to packages that support that platform.
  - Each result includes \`npmPkg\`, \`githubUrl\`, \`description\`, \`ios\`, \`android\`, \`install\`, npm downloads and GitHub stars.
- To install a package, use the project's existing package manager (check the lockfile). The \`install\` commands below use npm. Read the package's README on GitHub for any native setup steps.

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
