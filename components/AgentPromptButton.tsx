'use client';

import { CheckIcon, RobotIcon } from '@phosphor-icons/react/ssr';
import { useEffect, useState } from 'react';

import Tooltip from '~/components/Tooltip';
import { AGENT_PROMPT } from '~/lib/agents';
import { FOCUS_ACTIVE_CLASSES } from '~/lib/style';
import { tw } from '~/lib/utils';

export default function AgentPromptButton() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (status === 'idle') {
      return;
    }

    const timeout = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <div className="text-muted mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm">
      <Tooltip content="Paste into Claude Code, Cursor, Codex or any coding agent">
        <button
          type="button"
          onClick={copyPrompt}
          className={tw(
            'border-rule bg-paper-raised text-ink inline-flex h-9 cursor-pointer items-center gap-2 border px-3 text-sm shadow-xs transition-[border]',
            'hover:border-pencil/50',
            FOCUS_ACTIVE_CLASSES
          )}>
          {status === 'copied' ? (
            <CheckIcon size={16} aria-hidden="true" />
          ) : (
            <RobotIcon size={16} aria-hidden="true" />
          )}
          {status === 'copied' ? 'Prompt copied' : status === 'failed' ? 'Couldn’t copy' : 'Copy prompt for your agent'}
        </button>
      </Tooltip>
      <span className="font-light">
        or point it at{' '}
        <a
          href="/llms.txt"
          target="_blank"
          className={tw(
            'text-ink rounded-sm font-mono text-xs underline-offset-2 hover:underline',
            FOCUS_ACTIVE_CLASSES
          )}>
          /llms.txt
        </a>
      </span>
      <span aria-live="polite" className="sr-only">
        {status === 'copied' ? 'Agent prompt copied to clipboard' : status === 'failed' ? 'Copy failed' : ''}
      </span>
    </div>
  );
}
