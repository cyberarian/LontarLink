import { Mail } from 'lucide-react';
import { BRAND_LOGO_URL } from './TopBar';
import { useI18n } from '../lib/i18n';
import type { OverviewStats } from '../types/lontar';

interface AboutViewProps {
  stats: OverviewStats | null;
  onNavigateCrosswalk: () => void;
  onNavigateGovernance: () => void;
}

export function AboutView({
  stats,
  onNavigateCrosswalk,
  onNavigateGovernance,
}: AboutViewProps) {
  const { locale, t } = useI18n();

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-12">
      {/* Editorial Header with Brand Emblem */}
      <header className="border-b border-hairline pb-10">
        <div className="flex items-center gap-4 mb-5">
          <img
            src={BRAND_LOGO_URL}
            alt="LontarLink emblem"
            width={56}
            height={56}
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-sm object-cover shrink-0 mix-blend-multiply border border-hairline/70 dark:mix-blend-normal dark:bg-[#FAF9F6] dark:p-1"
          />
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-ink-muted">
              {t('ab.kicker')}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              {t('ab.title')}
            </h1>
          </div>
        </div>

        <p className="max-w-[68ch] text-[16px] leading-relaxed text-ink-secondary">
          {t('ab.lead')}
        </p>

        {stats && (
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-hairline pt-6 sm:grid-cols-4">
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">
                {stats.total_works}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{t('ab.statWorks')}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">
                {stats.total_manifestations}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{t('ab.statRecords')}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">
                {stats.total_folios}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{t('ab.statFolios')}</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-ink tabular-nums">
                {stats.total_assertions}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{t('ab.statAssertions')}</p>
            </div>
          </div>
        )}
      </header>

      {/* Creator & Maintainer Attribution */}
      <section className="grid grid-cols-1 gap-8 border-b border-hairline py-10 md:grid-cols-[240px_1fr]">
        <div>
          <h2 className="font-display text-xl font-medium text-ink">
            {t('ab.conceptionTitle')}
          </h2>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-hairline bg-surface p-6">
            <p className="text-xs font-medium tracking-wider uppercase text-ink-muted">
              {t('ab.conceivedByLabel')}
            </p>
            <h3 className="mt-2 font-display text-2xl font-medium text-ink">
              Adnuri Mohamidi
            </h3>
            <p className="mt-1">
              <a
                href="mailto:adnuri.mohamidi@gmail.com"
                className="inline-flex min-h-[36px] items-center gap-2 font-mono text-sm text-lapis-ink hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                adnuri.mohamidi@gmail.com
              </a>
            </p>
            <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-ink-secondary">
              {locale === 'id' ? (
                <>
                  LontarLink digagas dan dipelihara oleh{' '}
                  <strong className="font-medium text-ink">Adnuri Mohamidi</strong>, serta
                  dibangun dengan bantuan{' '}
                  <strong className="font-medium text-ink">Google AI Studio</strong>. Untuk
                  pertanyaan ilmiah, koreksi padanan naskah, masukan penjagaan budaya, atau
                  kolaborasi, silakan hubungi langsung melalui surel.
                </>
              ) : (
                <>
                  LontarLink was conceived and is maintained by{' '}
                  <strong className="font-medium text-ink">Adnuri Mohamidi</strong>, and was built
                  with the help of{' '}
                  <strong className="font-medium text-ink">Google AI Studio</strong>. For scholarly
                  inquiries, manuscript crosswalk corrections, cultural custodianship feedback, or
                  collaboration proposals, please reach out directly via email.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Vision & Architectural Pillars */}
      <section className="grid grid-cols-1 gap-8 border-b border-hairline py-10 md:grid-cols-[240px_1fr]">
        <div>
          <h2 className="font-display text-xl font-medium text-ink">
            {t('ab.whyTitle')}
          </h2>
        </div>

        <div className="space-y-5 max-w-[68ch] text-[15px] leading-relaxed text-ink-secondary">
          <p>{t('ab.whyP1')}</p>
          <p>{t('ab.whyP2')}</p>
        </div>
      </section>

      {/* Key Institutional Collections & Standards */}
      <section className="grid grid-cols-1 gap-8 border-b border-hairline py-10 md:grid-cols-[240px_1fr]">
        <div>
          <h2 className="font-display text-xl font-medium text-ink">
            {t('ab.collectionsTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">{t('ab.reposHeading')}</h3>
            <ul className="mt-2.5 space-y-2 text-sm text-ink-secondary">
              <li>
                Leiden University Libraries (UBL) — <span className="font-mono text-xs">Or.</span>{' '}
                &amp; Van der Tuuk
              </li>
              <li>
                Australian National University (ANU) — Hooykaas–Ketut Sangka (
                <span className="font-mono text-xs">HKS</span>)
              </li>
              <li>
                University of Sydney Rare Books —{' '}
                <span className="font-mono text-xs">Add.Ms.</span>
              </li>
              <li>Wereldmuseum Leiden — ethnographic palm-leaf holdings</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">{t('ab.techHeading')}</h3>
            <ul className="mt-2.5 space-y-2 text-sm text-ink-secondary">
              <li>IIIF Presentation API v2.1 &amp; Image API alignment</li>
              <li>
                ANU DSpace OAI-PMH (<span className="font-mono text-xs">oai_dc</span>) harvesting
              </li>
              <li>PDF.js browser-local parsing (BYO-PDF)</li>
              <li>CSV, W3C JSON-LD, &amp; IIIF Annotation Lists</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Navigation Actions */}
      <section className="pt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onNavigateCrosswalk}
          className="min-h-[42px] rounded-md bg-lapis px-5 py-2.5 text-xs font-medium text-white hover:bg-lapis-hover transition-colors cursor-pointer"
        >
          {t('ab.ctaCrosswalk')}
        </button>
        <button
          type="button"
          onClick={onNavigateGovernance}
          className="min-h-[42px] rounded-md border border-hairline-strong bg-surface px-5 py-2.5 text-xs font-medium text-ink hover:bg-linen transition-colors cursor-pointer"
        >
          {t('ab.ctaGovernance')}
        </button>
      </section>
    </div>
  );
}
