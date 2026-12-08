import { CheckIcon } from '@phosphor-icons/react/ssr';

type Props = {
  label: string;
};

export default function LibraryBadge({ label }: Props) {
  return (
    <div className="bg-rule/70 text-muted flex items-center gap-0.5 rounded-sm px-2 py-1 text-xs font-medium">
      <CheckIcon size={12} className="mr-1" aria-hidden="true" />
      {label}
    </div>
  );
}
