import { type EnrichedEntry, type LibraryPlatform, type LibrarySort } from '~/lib/types';
import { compareLibraries } from '~/lib/utils';
import data from '~/public/data.json';

export const revalidate = 3600;

const PAGE_SIZE = 20;
const ERROR_HEADERS = { status: 400, headers: { 'Cache-Control': 'no-store' } };

function isLibrarySort(value: string): value is LibrarySort {
  return value === 'updated' || value === 'added' || value === 'downloads' || value === 'stars' || value === 'size';
}

function isLibraryPlatform(value: string): value is LibraryPlatform {
  return value === 'android' || value === 'ios' || value === 'macos' || value === 'windows';
}

export function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const pageValue = searchParams.get('page') ?? '1';
  const sortValue = searchParams.get('sort') ?? 'updated';
  const directionValue = searchParams.get('direction') ?? 'desc';
  const platformValues = searchParams.getAll('platform').flatMap(value => value.split(','));

  if (!/^[1-9]\d*$/.test(pageValue) || !Number.isSafeInteger(Number(pageValue))) {
    return Response.json({ error: 'Page must be a positive integer.' }, ERROR_HEADERS);
  }

  if (!isLibrarySort(sortValue)) {
    return Response.json(
      { error: 'Sort must be one of: `updated`, `added`, `downloads`, `stars` or `size`.' },
      ERROR_HEADERS
    );
  }

  if (directionValue !== 'asc' && directionValue !== 'desc') {
    return Response.json({ error: 'Direction must be either `asc` or `desc`.' }, ERROR_HEADERS);
  }

  if (platformValues.some(value => !isLibraryPlatform(value))) {
    return Response.json({ error: 'Platform must be one of: `android`, `ios`, `macos` or `windows`.' }, ERROR_HEADERS);
  }

  const platforms = platformValues.filter(isLibraryPlatform);
  const query = searchParams.get('q')?.trim().toLowerCase() ?? '';

  const filteredData = (data as EnrichedEntry[]).filter(library => {
    if (platforms.length > 0 && !platforms.some(platform => library[platform])) {
      return false;
    }

    if (!query) {
      return true;
    }

    return [library.npmPkg, library.githubUrl, library.description, ...(library.keywords ?? [])]
      .filter((value): value is string => typeof value === 'string')
      .some(value => value.toLowerCase().includes(query));
  });

  if (sortValue !== 'added') {
    filteredData.sort((a, b) => compareLibraries(a, b, sortValue) * (directionValue === 'asc' ? -1 : 1));
  } else if (directionValue === 'desc') {
    filteredData.reverse();
  }

  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);
  const currentPage = totalPages === 0 ? 1 : Math.min(Number(pageValue), totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  return Response.json(
    {
      data: filteredData.slice(startIndex, startIndex + PAGE_SIZE),
      pagination: {
        currentPage,
        pageSize: PAGE_SIZE,
        totalItems,
        totalPages,
      },
    },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'Content-Type': 'application/json; charset=utf-8',
      },
    }
  );
}
