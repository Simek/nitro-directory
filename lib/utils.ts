import { twMerge } from 'tailwind-merge';

import {
  type EnrichedEntry,
  type LibrarySort,
  type LibrarySortDirection,
  type License,
  type PackageLicense,
} from '~/lib/types';

export const countFormatter = new Intl.NumberFormat('en-US');
export const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
export const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'UTC',
  hourCycle: 'h24',
});
const relativeTimeFormatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'always' });

export function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 B';
  }

  const units = ['B', 'kB', 'MB', 'GB', 'TB'];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1000)), units.length - 1);
  const value = Number((bytes / 1000 ** unitIndex).toFixed(2));

  return `${value} ${units[unitIndex]}`;
}

export function formatRelativeTime(date: Date): string {
  const differenceInSeconds = (date.getTime() - Date.now()) / 1000;
  const absoluteDifferenceInSeconds = Math.abs(differenceInSeconds);
  const roundedAbsoluteDifferenceInSeconds = Math.round(absoluteDifferenceInSeconds);
  const units = [
    [60, 'second', 1],
    [60 * 60, 'minute', 60],
    [24 * 60 * 60, 'hour', 60 * 60],
    [30 * 24 * 60 * 60, 'day', 24 * 60 * 60],
    [365 * 24 * 60 * 60, 'month', 30 * 24 * 60 * 60],
    [Number.POSITIVE_INFINITY, 'year', 365 * 24 * 60 * 60],
  ] as const;
  const [, unit, secondsPerUnit] =
    units.find(([limit]) => roundedAbsoluteDifferenceInSeconds < limit) ?? units[units.length - 1];

  const value = Math.round(differenceInSeconds / secondsPerUnit);

  return unit === 'second' && value === 0 ? 'now' : relativeTimeFormatter.format(value, unit);
}

export function tw(...classes: (string | false | null | undefined)[]) {
  return twMerge(classes.filter(Boolean).join(' '));
}

export function getLicenses(license?: License | PackageLicense): string[] {
  const value = typeof license === 'string' ? license : Array.isArray(license) ? license : license?.type;
  const sources = Array.isArray(value) ? value : value ? [value] : [];
  const licenseIds = new Set<string>();

  for (const source of sources) {
    for (const expressionPart of source.split(/\s+(?:AND|OR)\s+/)) {
      const licenseId = expressionPart
        .replace(/[()]/g, '')
        .split(/\s+WITH\s+/)[0]
        .trim();
      if (licenseId) {
        licenseIds.add(licenseId);
      }
    }
  }

  return [...licenseIds];
}

export function normalizeLicense(license?: PackageLicense): License {
  return getLicenses(license);
}

export function compareLibraries(a: EnrichedEntry, b: EnrichedEntry, sort: LibrarySort): number {
  switch (sort) {
    case 'updated':
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    case 'added':
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    case 'downloads':
      return (b.npmDownloads?.lastMonth ?? 0) - (a.npmDownloads?.lastMonth ?? 0);
    case 'stars':
      return b.stars - a.stars;
    case 'size':
      return (b.npmPackageSizeBytes ?? 0) - (a.npmPackageSizeBytes ?? 0);
  }
}

export function parseSort(value: string | null): LibrarySort {
  return value === 'added' || value === 'downloads' || value === 'stars' || value === 'size' ? value : 'updated';
}

export function parseSortDirection(value: string | null): LibrarySortDirection {
  return value === 'asc' ? 'asc' : 'desc';
}

export function getChangelogPathPriorities(path: string, packagePath: string): [number, number] {
  const separator = path.lastIndexOf('/');
  const directory = separator < 0 ? '' : path.slice(0, separator);
  const directoryPriority =
    directory === packagePath
      ? 0
      : directory === ''
        ? 1
        : packagePath && directory.startsWith(`${packagePath}/`)
          ? 2
          : 3;

  return [directoryPriority, directory.split('/').length];
}

export function isRepositoryOrReadmeUrl(href: string, repositoryUrls: (string | undefined)[]) {
  try {
    const url = new URL(href);
    if (url.hash.toLowerCase().includes('readme') || /(?:^|\/)readme(?:\.[^/]+)?$/i.test(url.pathname)) {
      return true;
    }

    const path = url.pathname
      .replace(/\/+$/, '')
      .replace(/\.git$/i, '')
      .toLowerCase();
    return repositoryUrls.some(repositoryUrl => {
      if (!repositoryUrl) {
        return false;
      }

      try {
        const repository = new URL(repositoryUrl.replace(/^git\+/, ''));
        const repositoryPath = repository.pathname
          .replace(/\/+$/, '')
          .replace(/\.git$/i, '')
          .toLowerCase();
        return url.hostname.toLowerCase() === repository.hostname.toLowerCase() && path === repositoryPath;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}
