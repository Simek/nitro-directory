'use client';

import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  type Placement,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { type PropsWithChildren, type ReactNode, useEffect, useState } from 'react';

import { usePointer } from '~/hooks/usePointer';
import { tw } from '~/lib/utils';

type Props = PropsWithChildren<{
  content?: ReactNode;
  placement?: Placement;
  sideOffset?: number;
  className?: string;
  tooltipClassName?: string;
  disabled?: boolean;
}>;

const TOOLTIP_TRANSITION_DURATION_MS = 200;

export default function Tooltip({
  children,
  content,
  className,
  tooltipClassName,
  placement = 'top',
  sideOffset = 5,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const pointer = usePointer();

  useEffect(() => {
    if (open || !hasOpened) {
      return;
    }

    const timeoutId = window.setTimeout(() => setHasOpened(false), TOOLTIP_TRANSITION_DURATION_MS);
    return () => window.clearTimeout(timeoutId);
  }, [hasOpened, open]);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: nextOpen => {
      setOpen(nextOpen);
      if (nextOpen) {
        setHasOpened(true);
      }
    },
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(sideOffset), flip({ padding: 8 }), shift({ padding: 8 })],
  });

  const hover = useHover(context, {
    move: false,
    enabled: !disabled && pointer !== 'coarse',
    delay: {
      open: 100,
    },
  });
  const click = useClick(context, {
    enabled: !disabled && pointer === 'coarse',
  });

  const focus = useFocus(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, click, focus, dismiss, role]);

  if (!content) {
    return children;
  }

  return (
    <>
      <span ref={refs.setReference} {...getReferenceProps()} className={tw('inline-flex', className)}>
        {children}
      </span>
      {hasOpened ? (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            data-open={open}
            {...getFloatingProps()}
            className={tw(
              'tooltip-wrapper dark:border-rule pointer-events-none z-40 max-w-64 border border-[#0e0b09] bg-[#0e0b09] px-2.5 py-1.5 text-xs font-light wrap-break-word text-zinc-200 shadow-lg backdrop-blur-sm',
              tooltipClassName
            )}>
            {content}
          </div>
        </FloatingPortal>
      ) : null}
    </>
  );
}
