import { type NextRequest } from 'next/server';

import { filterLibraries, getInstallCommand } from '~/lib/agents';
import { type EnrichedEntry } from '~/lib/types';
import data from '~/public/data.json';

const libraries = (data as EnrichedEntry[]).map(library => ({
  ...library,
  install: getInstallCommand(library),
}));

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  return Response.json(
    filterLibraries(libraries, { query: searchParams.get('q'), platform: searchParams.get('platform') }),
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'Content-Type': 'application/json; charset=utf-8',
      },
    }
  );
}
