import {
  CircleHalfIcon,
  GithubLogoIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  XIcon,
} from '@phosphor-icons/react/ssr';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import DirectoryLogo from '~/components/DirectoryLogo';
import GridJoiner from '~/components/GridJoiner';
import KeyboardShortcut from '~/components/KeyboardShortcut';
import Tooltip from '~/components/Tooltip';
import { CONTENT_WRAPPER_CLASSES, FOCUS_ACTIVE_CLASSES } from '~/lib/style';
import { toggleTheme } from '~/lib/theme';
import { tw } from '~/lib/utils';

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
};

export default function Header({ query, onQueryChange }: Props) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const shortcutModifier = useSyncExternalStore(
    () => () => {},
    () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform) ? 'Cmd' : 'Ctrl'),
    () => ''
  );

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  return (
    <header
      id="top"
      className={tw(
        'border-rule bg-paper/85 sticky top-0 z-30 grid min-h-18 grid-cols-[minmax(0,1fr)_minmax(0,26rem)_minmax(0,1fr)] items-center gap-4 border border-t-0 backdrop-blur-md',
        'max-lg:h-auto max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:grid-rows-[auto_auto] max-lg:gap-x-3 max-lg:gap-y-1.5 max-lg:py-4',
        CONTENT_WRAPPER_CLASSES
      )}>
      <a
        className={tw(
          'text-ink inline-flex min-w-0 items-center gap-3 justify-self-start rounded-sm font-serif text-2xl font-medium transition-opacity max-lg:col-start-1 max-lg:row-start-1',
          'max-sm:text-base',
          'hover:opacity-80',
          FOCUS_ACTIVE_CLASSES,
          'focus-visible:outline-offset-4'
        )}
        href="https://nitro.directory"
        aria-label="Nitro Directory">
        <DirectoryLogo className="max-sm:w-5" />
        <span>
          NitroUI <span className="text-muted">Directory</span>
        </span>
      </a>
      <div
        className={tw(
          'group bg-paper-raised border-rule text-muted relative flex h-10 w-full min-w-0 items-center gap-2 border px-2.5',
          'hover:border-pencil/50 hover:focus-within:border-pencil',
          'focus-within:border-pencil',
          'max-lg:col-span-2 max-lg:row-start-2 max-sm:h-9 max-sm:px-2'
        )}>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <MagnifyingGlassIcon
            size={16}
            className="group-focus-within:text-pencil pointer-events-none shrink-0"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            aria-label="Search packages"
            placeholder="Search packages…"
            value={query}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={event => onQueryChange(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault();
                if (query) {
                  onQueryChange('');
                } else {
                  searchInputRef.current?.blur();
                }
              }
            }}
            className={tw(
              'package-search-input text-ink absolute inset-0 min-w-0 flex-1 border-0 bg-transparent px-8.5 text-sm outline-none',
              'placeholder:text-muted',
              'max-sm:text-xs'
            )}
          />
          {!query && shortcutModifier && (
            <span className="text-muted pointer-events-none inline-flex shrink-0 items-center gap-1 font-mono text-[10px] select-none group-focus-within:hidden max-sm:hidden">
              <KeyboardShortcut>{shortcutModifier}</KeyboardShortcut>
              <span aria-hidden="true" className="mb-px opacity-50">
                +
              </span>
              <KeyboardShortcut>K</KeyboardShortcut>
            </span>
          )}
          {(query || isSearchFocused) && (
            <span className="text-muted pointer-events-none hidden shrink-0 items-center gap-1 font-mono text-[10px] select-none sm:inline-flex">
              <KeyboardShortcut>Esc</KeyboardShortcut>
            </span>
          )}
        </div>
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onQueryChange('')}
            className={tw(
              'text-muted inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm sm:hidden',
              'hover:text-pencil',
              FOCUS_ACTIVE_CLASSES
            )}>
            <XIcon size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3 justify-self-end max-lg:col-start-2 max-lg:row-start-1 max-sm:gap-1">
        <Tooltip content="Toggle theme" sideOffset={0}>
          <button
            type="button"
            aria-label="Cycle color theme"
            onClick={toggleTheme}
            className={tw(
              'text-muted inline-flex size-10 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0',
              'hover:text-pencil',
              FOCUS_ACTIVE_CLASSES
            )}>
            <CircleHalfIcon
              size={20}
              className="theme-toggle-icon theme-toggle-icon-automatic transition-colors"
              aria-hidden="true"
            />
            <SunIcon
              size={20}
              className="theme-toggle-icon theme-toggle-icon-light transition-colors"
              aria-hidden="true"
            />
            <MoonIcon
              size={20}
              className="theme-toggle-icon theme-toggle-icon-dark transition-colors"
              aria-hidden="true"
            />
          </button>
        </Tooltip>
        <a
          href="https://github.com/simek/nitro-directory"
          target="_blank"
          rel="noopener noreferrer"
          className={tw(
            'text-muted inline-flex h-10 items-center gap-1.5 rounded-sm text-sm font-semibold transition-colors',
            'max-sm:text-xs',
            'hover:text-pencil',
            FOCUS_ACTIVE_CLASSES
          )}>
          <GithubLogoIcon size={20} />
          <span className="max-sm:hidden">GitHub</span>
        </a>
      </div>
      <GridJoiner className="bottom-0 left-0 -translate-x-1/2 translate-y-1/2" />
      <GridJoiner className="right-0 bottom-0 translate-x-1/2 translate-y-1/2" />
    </header>
  );
}
