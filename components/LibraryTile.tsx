import {
  BookOpenTextIcon,
  CalendarDotsIcon,
  DownloadSimpleIcon,
  GitForkIcon,
  GithubLogoIcon,
  GlobeIcon,
  PackageIcon,
  SealCheckIcon,
  StarIcon,
} from '@phosphor-icons/react/ssr';

import ExternalLink from '~/components/ExternalLink';
import LibraryBadge from '~/components/LibraryBadge';
import Tooltip from '~/components/Tooltip';
import { type EnrichedEntry, type LibraryMetric } from '~/lib/types';
import {
  countFormatter,
  dateTimeFormatter,
  formatBytes,
  formatRelativeTime,
  isRepositoryOrReadmeUrl,
  tw,
} from '~/lib/utils';

type Props = {
  library: EnrichedEntry;
};

export default function LibraryTile({ library }: Props) {
  const name = library.npmPkg ?? library.githubUrl.split('/').filter(Boolean).at(-1);
  const repositoryUrl = typeof library.repository === 'string' ? library.repository : library.repository?.url;
  const websiteUrl =
    library.homepage && !isRepositoryOrReadmeUrl(library.homepage, [library.githubUrl, repositoryUrl])
      ? library.homepage
      : undefined;

  const metrics = [
    library.npmDownloads && {
      label: 'Downloads',
      value: countFormatter.format(library.npmDownloads.lastMonth),
      Icon: DownloadSimpleIcon,
      href: library.npmPkg ? `https://www.npmjs.com/package/${library.npmPkg}` : undefined,
    },
    library.stars > 0 && {
      label: 'Stars',
      value: countFormatter.format(library.stars),
      Icon: StarIcon,
    },
    library.forks > 0 && {
      label: 'Forks',
      value: countFormatter.format(library.forks),
      Icon: GitForkIcon,
    },
    library.npmPackageSizeBytes != null && {
      label: 'Package size',
      value: formatBytes(library.npmPackageSizeBytes),
      Icon: PackageIcon,
      href: library.npmPkg ? `https://www.npmjs.com/package/${library.npmPkg}?activeTab=code` : undefined,
    },
    {
      label: 'License',
      value: library.license.join(', ') || 'Unknown',
      Icon: BookOpenTextIcon,
      small: true,
    },
  ].filter(Boolean) as LibraryMetric[];

  return (
    <article className="bg-paper-raised border-rule grid min-w-0 border sm:grid-cols-[minmax(0,1fr)_220px]">
      <div className="flex min-w-0 flex-col gap-3 px-5 py-4 max-sm:px-4 max-sm:py-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto]">
          <h3 className="font-serif text-lg leading-tight font-medium">
            <ExternalLink
              href={library.githubUrl}
              ariaLabel={`Open ${name} on GitHub`}
              className="inline-flex items-center gap-2">
              <span className="break-all">{name}</span>
              <GithubLogoIcon size={16} className="text-muted shrink-0" aria-hidden="true" />
            </ExternalLink>
          </h3>
          {(library.version || websiteUrl) && (
            <div className="flex items-center gap-x-2.5 max-sm:col-span-2 max-sm:row-start-2">
              <span className="text-muted opacity-40 max-sm:hidden">•</span>
              {library.version && (
                <span className="inline-flex items-center gap-1">
                  {library.changelogUrl ? (
                    <ExternalLink
                      href={library.changelogUrl}
                      ariaLabel={`View ${name} changelog`}
                      className="text-muted font-mono text-xs">
                      {library.version}
                    </ExternalLink>
                  ) : (
                    <span className="text-muted font-mono text-xs">{library.version}</span>
                  )}
                  {library.hasProvenance && (
                    <Tooltip content="Trusted publisher" sideOffset={9}>
                      <SealCheckIcon
                        size={14}
                        className="text-green-600 opacity-80"
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </Tooltip>
                  )}
                </span>
              )}
              {library.version && websiteUrl && <span className="text-muted opacity-40">•</span>}
              {websiteUrl && (
                <ExternalLink
                  href={websiteUrl}
                  ariaLabel={`Visit ${name} website`}
                  className="text-muted inline-flex items-center gap-1 text-xs font-light decoration-[0.5px]">
                  <GlobeIcon className="text-muted shrink-0" aria-hidden="true" />
                  Website
                </ExternalLink>
              )}
            </div>
          )}
          <Tooltip
            content={
              <>
                <span className="text-paper dark:text-muted opacity-85">Last updated</span>
                <br />
                {dateTimeFormatter.format(new Date(library.updatedAt))}
                {library.lastReleaseAt && (
                  <>
                    <div className="border-ink dark:border-rule mt-1.25 mb-1 border-t" />
                    <span className="text-paper dark:text-muted opacity-85">Latest release</span>
                    <br />
                    {dateTimeFormatter.format(new Date(library.lastReleaseAt))}
                  </>
                )}
              </>
            }
            className={tw(
              'text-muted ml-auto flex items-center gap-1 self-start text-xs font-light',
              'max-sm:col-start-2 max-sm:row-start-1'
            )}>
            <CalendarDotsIcon className="text-muted shrink-0 max-sm:hidden" aria-hidden="true" />
            <time dateTime={library.updatedAt}>{formatRelativeTime(new Date(library.updatedAt))}</time>
          </Tooltip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {library.android && <LibraryBadge label="Android" />}
          {library.ios && <LibraryBadge label="iOS" />}
          {library.macos && <LibraryBadge label="macOS" />}
          {library.windows && <LibraryBadge label="Windows" />}
          {library.dev && <LibraryBadge label="Developer tool" />}
        </div>
        <p className="text-muted/60 text-sm leading-6">{library.description ?? 'No description provided yet.'}</p>
      </div>
      <dl
        className={tw(
          'border-rule flex h-full flex-col gap-1.5 self-start border-l px-5 py-4',
          'max-sm:border-t max-sm:border-l-0 max-sm:px-4'
        )}>
        {metrics.map(metric => {
          const Icon = metric.Icon;
          return (
            <div key={metric.label} className="flex min-w-0 items-center justify-between">
              <dt className="text-muted flex items-center gap-1.5 text-[10px] tracking-wide uppercase">
                {Icon && <Icon size={12} aria-hidden="true" />}
                {metric.label}
              </dt>
              <dd className={tw('text-ink text-sm font-medium tabular-nums', metric.small && 'text-xs')}>
                {metric.label === 'License' && library.license.length > 0 ? (
                  <span className="inline-flex flex-wrap justify-end gap-x-1.5">
                    {library.license.map(license => (
                      <ExternalLink
                        key={license}
                        href={`https://spdx.org/licenses/${encodeURIComponent(license)}.html`}
                        ariaLabel={`View ${license} license details`}>
                        {license}
                      </ExternalLink>
                    ))}
                  </span>
                ) : metric.href ? (
                  <ExternalLink
                    href={metric.href}
                    ariaLabel={`View ${name} on npm`}
                    className="inline-flex items-center gap-1">
                    {metric.value}
                  </ExternalLink>
                ) : (
                  metric.value
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}
