import { ArrowsCounterClockwiseIcon } from '@phosphor-icons/react/ssr';

import { FOCUS_ACTIVE_CLASSES } from '~/lib/style';
import { tw } from '~/lib/utils';

type Props = {
  message: string;
  onClick: () => Promise<void>;
  className?: string;
};

export default function LibrariesErrorBox({ message, onClick, className }: Props) {
  return (
    <div
      role="alert"
      className={tw('border-rule mb-4 flex flex-wrap items-center justify-between gap-4 border px-5 py-4', className)}>
      <p className="text-muted text-sm">{message}</p>
      <button
        type="button"
        onClick={onClick}
        className={tw(
          'border-rule text-ink bg-paper-raised flex cursor-pointer items-center gap-1.5 rounded-sm border px-3 py-2 text-sm',
          'hover:border-pencil/50',
          FOCUS_ACTIVE_CLASSES
        )}>
        <ArrowsCounterClockwiseIcon className="text-muted" size={16} />
        Retry
      </button>
    </div>
  );
}
