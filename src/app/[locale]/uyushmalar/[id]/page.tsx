import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';
import {getAssociation} from '@/lib/associations';
import {monogram} from '@/lib/uzLatin';

/**
 * No `generateStaticParams`, as on `/yangiliklar/[slug]`: the set of
 * associations lives in the database and the production image is built without
 * a reachable API. Enumerating the bundled registry here instead — which this
 * page used to do — bakes one page per bundled entry into the image, so an
 * association an editor had renamed or unpublished kept its old page until the
 * next refresh, and came back with every deploy.
 *
 * Stated outright rather than left to follow from the missing export, so the
 * directory and the pages it links to are rendered the same way.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{locale: string; id: string}>;
}): Promise<Metadata> {
  const {locale, id} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const assoc = await getAssociation(id, locale);
  if (!assoc) return {};
  return {title: assoc.name, description: assoc.activity};
}

export default async function AssociationDetailPage({
  params,
}: {
  params: Promise<{locale: string; id: string}>;
}) {
  const {locale, id} = await params;
  // See the directory page: the layout's own guard does not run first.
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const assoc = await getAssociation(id, locale);
  if (!assoc) notFound();

  const t = await getTranslations('associations');

  return (
    <article className="shell shell-tight py-section-sm">
      <Link
        href="/uyushmalar"
        className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-muted transition hover:text-brand"
      >
        ← {t('backToList')}
      </Link>

      <header className="mt-6 flex items-start gap-4 border-b border-border-base pb-8">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-3xl font-bold text-brand">
          {monogram(assoc.name)}
        </span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-brand">{t('title')}</p>
          <h1 className="mt-1 text-fluid-3xl font-bold leading-tight tracking-tight text-foreground">
            {assoc.name}
          </h1>
        </div>
      </header>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">{t('aboutTitle')}</h2>
        <p className="mt-3 leading-relaxed text-muted">{t('about', {name: assoc.name})}</p>

        {assoc.activity && (
          <div className="mt-6 rounded-2xl border border-border-base bg-card p-5">
            <p className="text-sm font-medium text-foreground">{t('activityLabel')}</p>
            <p className="mt-1 leading-relaxed text-muted">{assoc.activity}</p>
          </div>
        )}
      </section>
    </article>
  );
}
