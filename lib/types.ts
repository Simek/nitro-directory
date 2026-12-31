import { type Icon } from '@phosphor-icons/react';

export type DirectoryEntry = {
  githubUrl: string;
  npmPkg?: string;
  ios?: boolean;
  android?: boolean;
  macos?: boolean;
  windows?: boolean;
  dev?: boolean;
};

export type License = string[];
export type PackageLicense = string | { type?: string };

export type EnrichedEntry = DirectoryEntry & {
  version?: string;
  description?: string | null;
  keywords?: string[];
  license: License;
  homepage?: string;
  repository?: string | { type?: string; url?: string; directory?: string };
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  createdAt: string;
  updatedAt: string;
  lastReleaseAt?: string;
  pushedAt: string | null;
  archived: boolean;
  changelogUrl?: string;
  npmDownloads?: { lastWeek: number; lastMonth: number } | null;
  npmPackageSizeBytes?: number | null;
  hasProvenance?: boolean;
};

export type GitHubRepository = {
  name: string;
  description: string | null;
  default_branch: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  subscribers_count: number;
  created_at: string;
  updated_at: string;
  pushed_at: string | null;
  archived: boolean;
  html_url: string;
};

export type GitHubContent = {
  content: string;
  encoding: string;
};

export type GitHubTree = {
  truncated: boolean;
  tree: { path: string; type: string }[];
};

export type PackageMetadata = {
  name?: string;
  version?: string;
  description?: string;
  keywords?: string[];
  private?: boolean;
  license?: PackageLicense;
  homepage?: string;
  repository?: string | { type?: string; url?: string; directory?: string };
};

export type LibraryMetric = {
  label: string;
  value: string;
  Icon: Icon;
  href?: string;
  small?: boolean;
};

export type LibrarySort = 'updated' | 'added' | 'downloads' | 'stars' | 'size';
export type LibrarySortDirection = 'asc' | 'desc';
export type LibraryPlatform = 'android' | 'ios' | 'macos' | 'windows';

export type PaginatedLibrariesResponse = {
  data: EnrichedEntry[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};
