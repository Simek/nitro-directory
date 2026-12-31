import {
  type DirectoryEntry,
  type EnrichedEntry,
  type GitHubContent,
  type GitHubRepository,
  type GitHubTree,
  type PackageMetadata,
} from '~/lib/types';
import { getChangelogPathPriorities, normalizeLicense } from '~/lib/utils';

const inputPath = `${import.meta.dir}/../nitroui-libraries.json5`;
const outputPath = `${import.meta.dir}/../public/data.json`;
const EXCLUDED_KEYWORDS = new Set(['nitro-ui', 'nitroui', 'nitro', 'nitro-modules', 'ios', 'android']);
const NPM_BATCH = 128;
const ATTEMPTS_LIMIT = 3;
const GH_CONCURRENCY = 20;
const repositoryCache = new Map<string, Promise<GitHubRepository>>();
const treeCache = new Map<string, Promise<GitHubTree>>();

type DownloadPeriod = 'last-week' | 'last-month';
type NpmPackageDownload = { downloads?: number; error?: string } | null;
type NpmDownloadsResponse = NpmPackageDownload | Record<string, NpmPackageDownload>;
type NpmRegistryLatest = {
  version?: string;
  dist?: {
    unpackedSize?: number;
    attestations?: { provenance?: { predicateType?: string } };
  };
} | null;
type NpmRegistryPackage = {
  'dist-tags'?: { latest?: string };
  versions?: Record<string, NpmRegistryLatest>;
  time?: Record<string, string>;
} | null;

class HttpRequestError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'HttpRequestError';
  }
}

let githubRateLimitError: HttpRequestError | undefined;

async function readEntries(): Promise<DirectoryEntry[]> {
  const parsed: unknown = Bun.JSON5.parse(await Bun.file(inputPath).text());

  if (!Array.isArray(parsed)) {
    throw new Error(`${inputPath} must contain an array`);
  }

  return parsed.map((entry, index) => {
    if (typeof entry !== 'object' || entry === null || !('githubUrl' in entry) || typeof entry.githubUrl !== 'string') {
      throw new Error(`Entry ${index + 1} must have a string githubUrl`);
    }

    return { ...entry, githubUrl: entry.githubUrl };
  });
}

async function readChangedEntries(entries: DirectoryEntry[]): Promise<DirectoryEntry[]> {
  const baseSha = process.env.GITHUB_BASE_SHA;

  if (!baseSha) {
    throw new Error('GITHUB_BASE_SHA is required when checking changed package entries');
  }

  if (/^0+$/.test(baseSha)) {
    return entries;
  }

  const repository = process.env.GITHUB_REPOSITORY;
  const [owner, repo] = repository?.split('/') ?? [];
  if (!owner || !repo) {
    throw new Error('GITHUB_REPOSITORY is required when checking changed package entries');
  }

  const url = new URL(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/nitroui-libraries.json5`
  );
  url.searchParams.set('ref', baseSha);

  const response = await fetch(url, { headers: getGitHubHeaders() });
  if (response.status === 404) {
    return entries;
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed (${response.status} ${response.statusText}) for ${url}: ${body}`);
  }

  const content: GitHubContent = await response.json();
  if (content.encoding !== 'base64' || typeof content.content !== 'string') {
    throw new Error(`GitHub did not return nitroui-libraries.json5 content at ${baseSha}`);
  }

  const previousCatalog: unknown = Bun.JSON5.parse(Buffer.from(content.content, 'base64').toString('utf8'));
  if (!Array.isArray(previousCatalog)) {
    throw new Error(`${baseSha}:nitroui-libraries.json5 must contain an array`);
  }

  const previousByUrl = new Map<string, string>();
  for (const [index, entry] of previousCatalog.entries()) {
    if (typeof entry !== 'object' || entry === null || !('githubUrl' in entry) || typeof entry.githubUrl !== 'string') {
      throw new Error(`Entry ${index + 1} in ${baseSha}:nitroui-libraries.json5 must have a string githubUrl`);
    }

    previousByUrl.set(entry.githubUrl, JSON.stringify(entry));
  }

  return entries.filter(entry => previousByUrl.get(entry.githubUrl) !== JSON.stringify(entry));
}

function getRepositoryCoordinates(githubUrl: string) {
  const url = new URL(githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl}`);
  const segments = url.pathname.split('/').filter(Boolean);
  const [owner, rawRepo] = segments;

  if (!['github.com', 'www.github.com'].includes(url.hostname) || !owner || !rawRepo) {
    throw new Error(`Invalid GitHub repository URL: ${githubUrl}`);
  }

  const treeIndex = segments.indexOf('tree');
  const ref = treeIndex >= 0 ? decodeURIComponent(segments[treeIndex + 1] ?? '') : '';

  return {
    owner,
    repo: rawRepo.replace(/\.git$/, ''),
    ref,
    packagePath: treeIndex >= 0 ? segments.slice(treeIndex + 2).join('/') : '',
  };
}

function getGitHubHeaders(): Headers {
  const headers = new Headers({
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nitro-directory-data-updater',
  });
  const token = process.env.GITHUB_TOKEN;

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return headers;
}

async function fetchJson<T>(url: string, headers?: HeadersInit): Promise<T> {
  for (let attempt = 0; attempt < ATTEMPTS_LIMIT; attempt++) {
    if (githubRateLimitError) {
      throw githubRateLimitError;
    }

    let response: Response;

    try {
      response = await fetch(url, { headers });
    } catch (error) {
      if (githubRateLimitError) {
        throw githubRateLimitError;
      }

      if (attempt === ATTEMPTS_LIMIT - 1) {
        throw new Error(`GitHub request failed for ${url}`, { cause: error });
      }

      await Bun.sleep(500 * 2 ** attempt + Math.random() * 250);
      continue;
    }

    if (response.ok) {
      return (await response.json()) as T;
    }

    const body = await response.text();
    const rateLimited =
      response.status === 429 ||
      (response.status === 403 &&
        (response.headers.get('x-ratelimit-remaining') === '0' ||
          /secondary rate limit|rate limit exceeded/i.test(body)));

    if (rateLimited) {
      githubRateLimitError = new HttpRequestError(
        response.status,
        `GitHub rate limit reached; aborting remaining fetches. Request failed (${response.status} ${response.statusText}) for ${url}: ${body}`
      );
      throw githubRateLimitError;
    }

    if (githubRateLimitError) {
      throw githubRateLimitError;
    }

    if (response.status < 500 || attempt === ATTEMPTS_LIMIT - 1) {
      throw new HttpRequestError(
        response.status,
        `Request failed (${response.status} ${response.statusText}) for ${url}: ${body}`
      );
    }

    await Bun.sleep(getRetryDelay(response, attempt));
  }

  throw new Error(`GitHub request exhausted retries for ${url}`);
}

async function fetchRepository(owner: string, repo: string): Promise<GitHubRepository> {
  const key = `${owner}/${repo}`;
  let repository = repositoryCache.get(key);

  if (!repository) {
    repository = fetchJson<GitHubRepository>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      getGitHubHeaders()
    );
    repositoryCache.set(key, repository);
  }

  return repository;
}

async function fetchPackageMetadata(
  owner: string,
  repo: string,
  ref: string,
  packagePath: string
): Promise<PackageMetadata> {
  const contentPath = [...packagePath.split('/').filter(Boolean), 'package.json'].map(encodeURIComponent).join('/');
  const url = new URL(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${contentPath}`
  );
  url.searchParams.set('ref', ref);

  const content = await fetchJson<GitHubContent>(url.toString(), getGitHubHeaders());

  if (content.encoding !== 'base64' || typeof content.content !== 'string') {
    throw new Error(`GitHub did not return package.json content for ${owner}/${repo}`);
  }

  return JSON.parse(Buffer.from(content.content, 'base64').toString('utf8'));
}

async function fetchChangelogUrl(
  owner: string,
  repo: string,
  ref: string,
  packagePath: string
): Promise<string | undefined> {
  const treeUrl = new URL(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(ref)}`
  );
  treeUrl.searchParams.set('recursive', '1');
  const treeKey = JSON.stringify([owner, repo, ref]);
  let treeRequest = treeCache.get(treeKey);

  if (!treeRequest) {
    treeRequest = fetchJson<GitHubTree>(treeUrl.toString(), getGitHubHeaders());
    treeCache.set(treeKey, treeRequest);
  }

  const { tree, truncated } = await treeRequest;
  const changelogPaths = tree
    .filter(({ path, type }) => type === 'blob' && path.split('/').at(-1) === 'CHANGELOG.md')
    .map(({ path }) => path);
  const changelogPath = changelogPaths.sort((a, b) => {
    const [aDirectory, aDepth] = getChangelogPathPriorities(a, packagePath);
    const [bDirectory, bDepth] = getChangelogPathPriorities(b, packagePath);
    return aDirectory - bDirectory || aDepth - bDepth || a.localeCompare(b);
  })[0];

  if (changelogPath) {
    const encodedRef = ref.split('/').map(encodeURIComponent).join('/');
    const encodedPath = changelogPath.split('/').map(encodeURIComponent).join('/');
    return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodedRef}/${encodedPath}`;
  }

  if (truncated) {
    throw new Error(`GitHub returned a truncated file tree for ${owner}/${repo}; changelog availability is unknown`);
  }
}

function getRetryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get('retry-after');
  let retryAfterMs = 0;

  if (retryAfter) {
    const seconds = Number(retryAfter);
    const retryAt = Date.parse(retryAfter);
    retryAfterMs = Number.isFinite(seconds)
      ? Math.max(0, seconds * 1000)
      : Number.isNaN(retryAt)
        ? 0
        : Math.max(0, retryAt - Date.now());
  }

  return Math.max(retryAfterMs, 500 * 2 ** attempt) + Math.random() * 250;
}

async function fetchNpmJson<T>(url: string): Promise<T | null> {
  for (let attempt = 0; attempt < ATTEMPTS_LIMIT; attempt++) {
    let response: Response;

    try {
      response = await fetch(url);
    } catch (error) {
      if (attempt === ATTEMPTS_LIMIT - 1) {
        throw new Error(`npm request failed for ${url}`, { cause: error });
      }

      await Bun.sleep(500 * 2 ** attempt + Math.random() * 250);
      continue;
    }

    if (response.status === 404) {
      return null;
    }

    if (response.ok) {
      return (await response.json()) as T;
    }

    const body = await response.text();
    const retryable = response.status === 429 || response.status >= 500;

    if (!retryable || attempt === ATTEMPTS_LIMIT - 1) {
      throw new Error(`Request failed (${response.status} ${response.statusText}) for ${url}: ${body}`);
    }

    await Bun.sleep(getRetryDelay(response, attempt));
  }

  throw new Error(`npm request exhausted retries for ${url}`);
}

function isNpmPackageDownload(response: NpmDownloadsResponse): response is Exclude<NpmPackageDownload, null> {
  return response !== null && (typeof response.downloads === 'number' || typeof response.error === 'string');
}

function parseNpmDownloadCount(
  response: NpmPackageDownload,
  packageName: string,
  period: DownloadPeriod
): number | null {
  if (response === null) {
    return null;
  }

  if (typeof response.error === 'string') {
    throw new Error(`npm downloads API could not find ${packageName}: ${response.error}`);
  }

  if (typeof response.downloads !== 'number') {
    throw new Error(`npm downloads API returned no count for ${packageName} (${period})`);
  }

  return response.downloads;
}

async function fetchDownloads(packageNames: string[], period: DownloadPeriod): Promise<Map<string, number | null>> {
  const uniqueNames = [...new Set(packageNames)];
  const bulkNames = uniqueNames.filter(name => !name.includes('/'));
  const individualNames = uniqueNames.filter(name => name.includes('/'));
  const downloads = new Map<string, number | null>();

  for (let offset = 0; offset < bulkNames.length; offset += NPM_BATCH) {
    const batch = bulkNames.slice(offset, offset + NPM_BATCH);
    const encodedNames = batch.map(encodeURIComponent).join(',');
    const response = await fetchNpmJson<NpmDownloadsResponse>(
      `https://api.npmjs.org/downloads/point/${period}/${encodedNames}`
    );

    for (const packageName of batch) {
      if (response === null) {
        downloads.set(packageName, null);
      } else if (isNpmPackageDownload(response)) {
        if (batch.length !== 1) {
          throw new Error(`npm downloads API returned a single-package response for a batch (${period})`);
        }

        downloads.set(packageName, parseNpmDownloadCount(response, packageName, period));
      } else if (packageName in response) {
        downloads.set(packageName, parseNpmDownloadCount(response[packageName], packageName, period));
      } else {
        throw new Error(`npm downloads API returned no count for ${packageName} (${period})`);
      }
    }
  }

  for (const packageName of individualNames) {
    const response = await fetchNpmJson<NpmPackageDownload>(
      `https://api.npmjs.org/downloads/point/${period}/${encodeURIComponent(packageName)}`
    );
    downloads.set(packageName, parseNpmDownloadCount(response, packageName, period));
  }

  return downloads;
}

async function fetchLatestPackages(packageNames: string[]): Promise<Map<string, NpmRegistryPackage>> {
  const uniqueNames = [...new Set(packageNames)];
  const packages = new Map<string, NpmRegistryPackage>();

  await Promise.all(
    uniqueNames.map(async packageName => {
      const packageData = await fetchNpmJson<NpmRegistryPackage>(
        `https://registry.npmjs.org/${encodeURIComponent(packageName)}`
      );
      const latestVersion = packageData?.['dist-tags']?.latest;
      const latestPackage = latestVersion ? (packageData?.versions?.[latestVersion] ?? null) : null;
      const size = latestPackage?.dist?.unpackedSize;

      if (size !== undefined && (!Number.isFinite(size) || size < 0)) {
        throw new Error(`npm registry returned an invalid unpacked size for ${packageName}`);
      }

      packages.set(packageName, packageData);
    })
  );

  return packages;
}

async function enrichEntry(entry: DirectoryEntry, skipNotFound = false): Promise<EnrichedEntry | null> {
  const { owner, repo, ref, packagePath } = getRepositoryCoordinates(entry.githubUrl);

  try {
    const repository = await fetchRepository(owner, repo);
    const packageRef = ref || repository.default_branch;
    const packageMetadata = await fetchPackageMetadata(owner, repo, packageRef, packagePath);
    const changelogUrl = await fetchChangelogUrl(owner, repo, packageRef, packagePath);

    if (packageMetadata.private === true) {
      throw new Error(`${owner}/${repo}${packagePath ? `/${packagePath}` : ''}/package.json is marked private`);
    }

    const npmPkg = typeof entry.npmPkg === 'string' ? entry.npmPkg : packageMetadata.name;

    if (packageMetadata.name !== npmPkg) {
      throw new Error(
        `${owner}/${repo}${packagePath ? `/${packagePath}` : ''}/package.json name "${packageMetadata.name}" does not match configured npmPkg "${entry.npmPkg}"`
      );
    }

    return {
      ...entry,
      npmPkg,
      version: packageMetadata.version,
      changelogUrl,
      description: packageMetadata.description ?? repository.description,
      keywords: packageMetadata.keywords?.filter(keyword => !EXCLUDED_KEYWORDS.has(keyword.trim().toLowerCase())),
      license: normalizeLicense(packageMetadata.license),
      homepage: packageMetadata.homepage,
      repository: packageMetadata.repository ?? repository.html_url,
      stars: repository.stargazers_count,
      forks: repository.forks_count,
      openIssues: repository.open_issues_count,
      watchers: repository.subscribers_count,
      createdAt: repository.created_at,
      updatedAt: repository.updated_at,
      pushedAt: repository.pushed_at,
      archived: repository.archived,
    };
  } catch (error) {
    if (skipNotFound && error instanceof HttpRequestError && error.status === 404) {
      console.error(`${entry.npmPkg ?? `${owner}/${repo}`} - 404 Not Found`);
      return null;
    }

    throw new Error(`Failed to update ${entry.githubUrl}: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    });
  }
}

async function main() {
  const checkChanged = Bun.argv.includes('--check-changed');
  const entries = await readEntries();
  const entriesToFetch = checkChanged ? await readChangedEntries(entries) : entries;
  const updatedEntries: (EnrichedEntry | null)[] = [];

  for (let offset = 0; offset < entriesToFetch.length; offset += GH_CONCURRENCY) {
    const batch = entriesToFetch.slice(offset, offset + GH_CONCURRENCY);
    console.log(`Fetching GitHub entries ${offset + 1}-${offset + batch.length}/${entriesToFetch.length}...`);

    const results = await Promise.allSettled(batch.map(entry => enrichEntry(entry, !checkChanged)));

    for (const result of results) {
      if (result.status === 'rejected') {
        throw result.reason;
      }

      updatedEntries.push(result.value);
    }

    console.log(`Fetched ${offset + batch.length}/${entriesToFetch.length} GitHub entries.`);
  }

  const enrichedEntries = updatedEntries.filter((entry): entry is EnrichedEntry => entry !== null);

  if (checkChanged) {
    console.log(`Validated ${enrichedEntries.length} changed package entries.`);
    return;
  }

  console.log('Fetching npm downloads and package metadata...');
  const npmPackages = enrichedEntries.flatMap(entry => (entry.npmPkg ? [entry.npmPkg] : []));
  const [lastWeekDownloads, lastMonthDownloads, latestPackages] = await Promise.all([
    fetchDownloads(npmPackages, 'last-week'),
    fetchDownloads(npmPackages, 'last-month'),
    fetchLatestPackages(npmPackages),
  ]);
  const outputEntries = enrichedEntries.map(entry => {
    const lastWeek = entry.npmPkg ? (lastWeekDownloads.get(entry.npmPkg) ?? null) : null;
    const lastMonth = entry.npmPkg ? (lastMonthDownloads.get(entry.npmPkg) ?? null) : null;
    const packageData = entry.npmPkg ? (latestPackages.get(entry.npmPkg) ?? null) : null;
    const latestVersion = packageData?.['dist-tags']?.latest;
    const latestPackage = latestVersion ? (packageData?.versions?.[latestVersion] ?? null) : null;
    const npmPackageSizeBytes = latestPackage?.dist?.unpackedSize ?? null;
    const hasProvenance =
      entry.version !== undefined &&
      latestPackage?.version === entry.version &&
      latestPackage?.dist?.attestations?.provenance?.predicateType === 'https://slsa.dev/provenance/v1';
    const lastReleaseAt = latestVersion ? packageData?.time?.[latestVersion] : undefined;

    if (lastReleaseAt !== undefined && !Number.isFinite(Date.parse(lastReleaseAt))) {
      throw new Error(`npm registry returned an invalid release date for ${entry.npmPkg}`);
    }

    return {
      ...entry,
      lastReleaseAt,
      npmDownloads: lastWeek === null || lastMonth === null ? null : { lastWeek, lastMonth },
      npmPackageSizeBytes,
      hasProvenance,
    };
  });

  await Bun.write(outputPath, `${JSON.stringify(outputEntries, null, 2)}\n`);
  console.log(`Successfully updated ${outputPath} with ${outputEntries.length} entries.`);
}

await main();
