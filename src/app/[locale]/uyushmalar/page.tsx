import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import PageHero from '@/components/PageHero';
import AssociationsDirectory from '@/components/AssociationsDirectory';
import {getAssociations} from '@/lib/associations';

/**
 * Rendered per request, like `/yangiliklar` and for the same reason.
 *
 * The directory comes from the database, and `next build` cannot reach it. A
 * prerender would therefore bake in the bundled fallback, and every deploy
 * would go back to serving that until a background refresh replaced it — the
 * control panel and the site disagreeing again after each release, which is the
 * fault this page was changed to remove.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'associations'});
  return {title: t('title'), description: t('lead')};
}

export default async function AssociationsPage({
  params,
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  // Same guard as the home page, and needed for the same reason now that this
  // page fetches on every request: a page renders in parallel with its layout,
  // so the layout's `notFound()` does not stop a junk locale from reaching
  // Django first.
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const t = await getTranslations('associations');
  const associations = await getAssociations(locale);

  return (
    <>
      <PageHero title={t('title')} lead={t('lead')} />
      <section className="shell py-section-sm">
        <AssociationsDirectory
          items={associations.map(({id, name, activity}) => ({id, name, activity}))}
          labels={{
            searchPlaceholder: t('searchPlaceholder'),
            activityLabel: t('activityLabel'),
            details: t('details'),
            noResults: t('noResults'),
            unit: t('unit'),
          }}
        />
      </section>
    </>
  );
}
