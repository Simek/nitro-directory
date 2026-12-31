'use client';

import { SortAscendingIcon, SortDescendingIcon } from '@phosphor-icons/react/ssr';
import useSWR from 'swr';

import LibrariesErrorBox from '~/components/LibrariesErrorBox';
import LibrariesSkeleton from '~/components/LibrariesSkeleton';
import LibraryTile from '~/components/LibraryTile';
import Pagination from '~/components/Pagination';
import Select, { type SelectOption } from '~/components/Select';
import Tooltip from '~/components/Tooltip';
import { FOCUS_ACTIVE_CLASSES } from '~/lib/style';
import { type LibrarySort, type LibrarySortDirection, type PaginatedLibrariesResponse } from '~/lib/types';
import { countFormatter, tw } from '~/lib/utils';

const sortOptions: readonly SelectOption<LibrarySort>[] = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'added', label: 'Recently added' },
  { value: 'downloads', label: 'Most downloads' },
  { value: 'stars', label: 'Most stars' },
  { value: 'size', label: 'Package size' },
];

type Props = {
  page: number;
  query: string;
  sort: LibrarySort;
  sortDirection: LibrarySortDirection;
  onPageChange: (page: number) => void;
  onQueryChange: (query: string) => void;
  onSortChange: (sort: LibrarySort) => void;
  onSortDirectionChange: (direction: LibrarySortDirection) => void;
};

export default function LibrariesList({
  page,
  query,
  sort,
  sortDirection,
  onPageChange,
  onQueryChange,
  onSortChange,
  onSortDirectionChange,
}: Props) {
  const searchParams = new URLSearchParams({
    page: String(page),
    sort,
    direction: sortDirection,
  });
  if (query.trim()) {
    searchParams.set('q', query.trim());
  }

  const {
    data: libraries,
    error,
    isLoading,
    mutate,
  } = useSWR<PaginatedLibrariesResponse>(
    `/api/data?${searchParams}`,
    async (url: string) => {
      const response = await fetch(url, { cache: 'no-store' });

      if (!response.ok) {
        throw new Error(`Failed to load package data (${response.status})`);
      }

      return response.json();
    },
    { keepPreviousData: true }
  );

  const pageCount = libraries?.pagination.totalPages ?? 0;
  const itemCount = libraries?.pagination.totalItems ?? 0;

  function changePageFromBottom(nextPage: number) {
    onPageChange(nextPage);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <section aria-labelledby="libraries-heading" className="px-8 py-6 max-sm:px-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 id="libraries-heading" className="text-muted font-serif text-xl font-medium">
            Packages list
          </h2>
          <span className="text-muted opacity-40">•</span>
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-muted text-sm">
              {libraries ? (
                <span className="font-light">
                  <span className="font-semibold">{countFormatter.format(itemCount)}</span>{' '}
                  {itemCount === 1 ? 'package' : 'packages'}
                </span>
              ) : error ? (
                'Unavailable'
              ) : (
                'Loading…'
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 max-sm:min-w-full max-sm:flex-wrap max-sm:justify-end max-sm:gap-2">
          {pageCount > 1 && (
            <Pagination page={page} totalPages={pageCount} onPageChange={onPageChange} loading={isLoading} />
          )}
          <div className="min-w-32 flex-1">
            <span id="libraries-sort-label" className="sr-only">
              Sort packages
            </span>
            <Select
              labelledBy="libraries-sort-label"
              options={sortOptions}
              value={sort}
              onChange={onSortChange}
              className="min-w-42"
            />
          </div>
          <Tooltip content="Toggle sort direction">
            <button
              type="button"
              aria-label={`Sort ${sortDirection === 'asc' ? 'descending' : 'ascending'} (currently ${sortDirection})`}
              onClick={() => onSortDirectionChange(sortDirection === 'asc' ? 'desc' : 'asc')}
              className={tw(
                'border-rule bg-paper-raised text-muted flex size-9 shrink-0 cursor-pointer items-center justify-center border shadow-xs transition-[border]',
                'hover:border-pencil/50',
                FOCUS_ACTIVE_CLASSES
              )}>
              {sortDirection === 'asc' ? (
                <SortDescendingIcon aria-hidden="true" size={16} />
              ) : (
                <SortAscendingIcon aria-hidden="true" size={16} />
              )}
            </button>
          </Tooltip>
        </div>
      </div>
      {error && libraries && (
        <LibrariesErrorBox
          message="Couldn’t refresh packages. Showing the previous results."
          onClick={async () => {
            await mutate();
          }}
          className="mb-4"
        />
      )}
      {isLoading && !libraries ? (
        <LibrariesSkeleton />
      ) : error && !libraries ? (
        <LibrariesErrorBox
          message="Couldn’t load packages. Check your connection and try again."
          onClick={async () => {
            await mutate();
          }}
        />
      ) : libraries && libraries.data.length > 0 ? (
        <>
          <div className="grid gap-3.5">
            {libraries.data.map(library => (
              <LibraryTile key={library.githubUrl} library={library} />
            ))}
          </div>
          {pageCount > 1 && (
            <div className="mt-5 flex justify-end">
              <Pagination
                page={page}
                totalPages={pageCount}
                onPageChange={changePageFromBottom}
                announcePageChange
                loading={isLoading}
              />
            </div>
          )}
        </>
      ) : libraries && query.trim() ? (
        <div role="status" className="bg-paper-raised border-rule border px-4 py-6 text-center">
          <p className="text-ink text-sm">No packages match &quot;{query.trim()}&quot;.</p>
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
            }}
            className={tw(
              'text-muted decoration-pencil-muted mt-2 cursor-pointer rounded-sm text-sm underline underline-offset-4',
              'hover:decoration-pencil',
              FOCUS_ACTIVE_CLASSES
            )}>
            Clear search
          </button>
        </div>
      ) : (
        <p className="text-muted border-rule border px-4 py-6 text-center text-sm">
          No libraries yet. Run `bun run data:update` to populate this list.
        </p>
      )}
    </section>
  );
}
