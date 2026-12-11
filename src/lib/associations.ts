import {cache} from 'react';
import {apiGet} from './api';
import {
  getAssociations as bundledAssociations,
  type LocalizedAssociation,
} from '@/data/associations';

export type {LocalizedAssociation};

/**
 * Shape of `GET /api/v1/associations/`.
 *
 * The API resolves the locale server-side (`?locale=`), so `name` and
 * `activity` arrive as plain strings. A chairman's name and phone number are
 * kept in the control panel for staff and are not part of this response.
 */
type AssociationResponse = {
  slug: string;
  name: string;
  /** Empty string when no field of activity is on record. */
  activity: string;
};

function localize(association: AssociationResponse): LocalizedAssociation {
  return {
    id: association.slug,
    name: association.name,
    activity: association.activity || undefined,
  };
}

/**
 * The member associations for a locale, in the order the control panel gives
 * them (Django admin → Catalog → Associations).
 *
 * The directory used to render `data/associations.ts` directly and never asked
 * the API. So it went on showing fifty associations while the control panel
 * listed none, and nothing an editor did there could ever reach this page. The
 * database is the source of truth now; the bundled registry is only what is
 * served when the database cannot be read.
 *
 * Two answers fall back to it, and neither is the API saying "there are none":
 *
 *  - The API is unreachable. Unlike the seed posts in `data/news.ts`, the
 *    bundled registry is real — it is the list this page published until now —
 *    so a stale directory is an honest degradation where an invented article is
 *    not. See lib/news.ts for the other side of that line.
 *
 *  - The API answers with an empty list. An Assembly with no member
 *    associations is not somewhere an editor ends up on purpose; it is what the
 *    table looks like before the backend's registry migration (catalog 0003)
 *    has run — this image deployed ahead of that one. Rendering "0
 *    associations" on the live site for however long that takes would be a
 *    regression, not the truth.
 *
 * Both are logged, because either way the page is not showing what the control
 * panel holds, and that must not be silent a second time.
 *
 * Asked fresh on every request rather than cached for five minutes: these rows
 * are edited in the Django admin, and an editor who changes one and reloads the
 * site should see it. The response is fifty short rows from a container on the
 * same network. `cache()` keeps that to one request per page view — the detail
 * page needs the list for its metadata and again for its body, and `fetch` is
 * not deduplicated for us because `apiGet` passes it an abort signal.
 */
export const getAssociations = cache(async function getAssociations(
  locale: string,
): Promise<LocalizedAssociation[]> {
  try {
    const data = await apiGet<AssociationResponse[]>('associations/', locale, {fresh: true});
    if (data.length > 0) {
      return data.map(localize);
    }
    console.error(
      `[associations] API returned no associations for locale "${locale}"; ` +
        'serving the bundled registry. Has the backend run its migrations?',
    );
  } catch (error) {
    console.error(
      `[associations] API unreachable for locale "${locale}"; serving the bundled registry.`,
      error,
    );
  }
  return bundledAssociations(locale);
});

/**
 * One association, or undefined when the id is unknown or unpublished.
 *
 * Read from the list rather than `associations/{slug}/`. The list already
 * carries everything the detail page shows, so the directory and the pages it
 * links to are answered from the same response and cannot disagree about
 * whether an association exists. It also means the fallback above covers the
 * detail page with no second code path.
 */
export async function getAssociation(
  id: string,
  locale: string,
): Promise<LocalizedAssociation | undefined> {
  return (await getAssociations(locale)).find((association) => association.id === id);
}
