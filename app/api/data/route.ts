import { type EnrichedEntry, type LibrarySort } from '~/lib/types';
import { compareLibraries } from '~/lib/utils';
import data from '~/public/data.json';

export const revalidate = 3600;

const PAGE_SIZE = 20;

function isLibrarySort(value: string): value is LibrarySort {
  return value === 'updated' || value === 'added' || value === 'downloads' || value === 'stars';
}

export function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const pageValue = searchParams.get('page') ?? '1';
  const sortValue = searchParams.get('sort') ?? 'updated';
  const directionValue = searchParams.get('direction') ?? 'desc';

  if (!/^[1-9]\d*$/.test(pageValue) || !Number.isSafeInteger(Number(pageValue))) {
    return Response.json(
      { error: 'Page must be a positive integer.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!isLibrarySort(sortValue)) {
    return Response.json(
      { error: 'Sort must be one of: updated, added, downloads, stars.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (directionValue !== 'asc' && directionValue !== 'desc') {
    return Response.json(
      { error: 'Direction must be either asc or desc.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const query = searchParams.get('q')?.trim().toLowerCase() ?? '';
  const filteredData = (data as EnrichedEntry[])
    .filter(library => {
      if (!query) {
        return true;
      }

      return [library.npmPkg, library.githubUrl, library.description]
        .filter((value): value is string => typeof value === 'string')
        .some(value => value.toLowerCase().includes(query));
    })
    .sort((a, b) => compareLibraries(a, b, sortValue) * (directionValue === 'asc' ? -1 : 1));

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
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'Content-Type': 'application/json; charset=utf-8',
      },
    }
  );
}
