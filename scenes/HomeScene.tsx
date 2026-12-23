'use client';

import { useEffect, useState } from 'react';

import AgentPromptButton from '~/components/AgentPromptButton';
import Footer from '~/components/Footer';
import GridJoiner from '~/components/GridJoiner';
import Header from '~/components/Header';
import LibrariesList from '~/components/LibrariesList';
import { CONTENT_WRAPPER_CLASSES } from '~/lib/style';
import { applyTheme } from '~/lib/theme';
import { type LibrarySort, type LibrarySortDirection } from '~/lib/types';
import { parseSort, parseSortDirection, tw } from '~/lib/utils';

export default function HomeScene() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<LibrarySort>('updated');
  const [sortDirection, setSortDirection] = useState<LibrarySortDirection>('desc');

  useEffect(() => {
    const root = document.documentElement;
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');

    function syncSystemTheme(event: MediaQueryList | MediaQueryListEvent = colorScheme) {
      if ((root.dataset.themeMode ?? 'automatic') !== 'automatic') {
        return;
      }

      applyTheme('automatic', event.matches);
    }

    syncSystemTheme();
    colorScheme.addEventListener('change', syncSystemTheme);
    return () => colorScheme.removeEventListener('change', syncSystemTheme);
  }, []);

  useEffect(() => {
    function syncBrowseState() {
      const searchParams = new URLSearchParams(window.location.search);
      setQuery(searchParams.get('q') ?? '');
      setSort(parseSort(searchParams.get('sort')));
      setSortDirection(parseSortDirection(searchParams.get('direction')));
      setPage(1);
    }

    syncBrowseState();
    window.addEventListener('popstate', syncBrowseState);
    return () => window.removeEventListener('popstate', syncBrowseState);
  }, []);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);

    const url = new URL(window.location.href);
    if (value.trim()) {
      url.searchParams.set('q', value.trim());
    } else {
      url.searchParams.delete('q');
    }

    window.history.replaceState(null, '', url);
  }

  function updateSort(value: LibrarySort) {
    setSort(value);
    setPage(1);

    const url = new URL(window.location.href);
    if (value === 'updated') {
      url.searchParams.delete('sort');
    } else {
      url.searchParams.set('sort', value);
    }

    window.history.replaceState(null, '', url);
  }

  function updateSortDirection(value: LibrarySortDirection) {
    setSortDirection(value);
    setPage(1);

    const url = new URL(window.location.href);
    if (value === 'desc') {
      url.searchParams.delete('direction');
    } else {
      url.searchParams.set('direction', value);
    }

    window.history.replaceState(null, '', url);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header query={query} onQueryChange={updateQuery} />
      <main className={tw('border-rule flex-1 border-x', CONTENT_WRAPPER_CLASSES, 'px-0 max-sm:px-0')}>
        <section className="border-rule relative flex flex-col gap-1 border-b px-6 py-8 text-center">
          <h1 className="font-serif text-3xl font-medium">NitroUI packages registry</h1>
          <h2 className="text-muted font-light">
            Browse open-source packages and find the best ones for your current or next project.
          </h2>
          <AgentPromptButton />
          <GridJoiner className="bottom-0 left-0 -translate-x-1/2 translate-y-1/2" />
          <GridJoiner className="right-0 bottom-0 translate-x-1/2 translate-y-1/2" />
        </section>
        <LibrariesList
          query={query}
          page={page}
          sort={sort}
          sortDirection={sortDirection}
          onPageChange={setPage}
          onQueryChange={updateQuery}
          onSortChange={updateSort}
          onSortDirectionChange={updateSortDirection}
        />
      </main>
      <Footer />
    </div>
  );
}
