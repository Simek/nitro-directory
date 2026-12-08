import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react/ssr';

import Tooltip from '~/components/Tooltip';
import { FOCUS_ACTIVE_CLASSES } from '~/lib/style';
import { tw } from '~/lib/utils';

type Props = {
  announcePageChange?: boolean;
  loading?: boolean;
  onPageChange: (page: number) => void;
  page: number;
  totalPages: number;
};

export default function Pagination({
  announcePageChange = false,
  loading = false,
  onPageChange,
  page,
  totalPages,
}: Props) {
  return (
    <nav aria-label="Package pages" aria-busy={loading} className="flex shrink-0 items-center gap-1">
      <Tooltip content="Previous page" disabled={page <= 1}>
        <button
          type="button"
          aria-label="Previous page"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={tw(
            'border-rule bg-paper-raised text-muted flex size-9 cursor-pointer items-center justify-center border shadow-xs transition-colors',
            'hover:border-pencil/50 hover:text-ink disabled:border-rule disabled:cursor-not-allowed disabled:opacity-50',
            FOCUS_ACTIVE_CLASSES
          )}>
          <CaretLeftIcon aria-hidden="true" size={16} weight="bold" />
        </button>
      </Tooltip>
      <span
        aria-live={announcePageChange ? 'polite' : undefined}
        aria-atomic={announcePageChange ? true : undefined}
        className="text-ink min-w-10 text-center text-sm font-medium tabular-nums sm:min-w-12">
        {page} <span className="inline-flex w-3 items-center justify-center font-light">of</span> {totalPages}
        {loading && <span className="sr-only">Loading pages</span>}
      </span>
      <Tooltip content="Next page" disabled={page >= totalPages}>
        <button
          type="button"
          aria-label="Next page"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={tw(
            'border-rule bg-paper-raised text-muted flex size-9 cursor-pointer items-center justify-center border shadow-xs transition-colors',
            'hover:border-pencil/50 hover:text-ink disabled:border-rule disabled:cursor-not-allowed disabled:opacity-50',
            FOCUS_ACTIVE_CLASSES
          )}>
          <CaretRightIcon aria-hidden="true" size={16} weight="bold" />
        </button>
      </Tooltip>
    </nav>
  );
}
