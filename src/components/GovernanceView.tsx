import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileJson, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { ManifestationRecord, OverviewStats } from '../types/lontar';

interface LedgerEntry extends ManifestationRecord {
  work_title: string;
  genre: string;
  sensitivity_flag: string;
}

interface GovernanceViewProps {
  stats: OverviewStats | null;
}

export function GovernanceView({ stats }: GovernanceViewProps) {
  const { locale, t } = useI18n();
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [licenseFilter, setLicenseFilter] = useState<'ALL' | 'PUBLIC_DOMAIN' | 'RESEARCH_ONLY'>(
    'ALL'
  );

  useEffect(() => {
    fetch('/api/manifestations')
      .then((r) => r.json())
      .then((d) => setLedger(d.manifestations ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = ledger.filter((m) =>
    licenseFilter === 'ALL' ? true : m.license_status === licenseFilter
  );

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <header className="border-b border-hairline pb-7">
        <p className="text-xs font-medium tracking-widest uppercase text-ink-muted">
          {t('gv.kicker')}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
          {t('gv.title')}
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-ink-secondary">
          {t('gv.subtitle')}
        </p>
      </header>

      {/* Three Core Governance Pillars */}
      <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-md border border-hairline bg-surface p-6">
          <h2 className="font-display text-lg font-medium text-ink">
            {t('gv.pillar1Title')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            {locale === 'id'
              ? 'Pindaian IIIF domain publik dialirkan langsung dari server Leiden, Sydney, dan Wereldmuseum. Rekod HKS ANU berlabel RESEARCH_ONLY hanya menyimpan pointer bibliografi dan tautan handle langsung.'
              : 'Public-domain IIIF scans stream directly from Leiden, Sydney, and Wereldmuseum servers with institutional credit. ANU HKS items marked RESEARCH_ONLY store only bibliographic pointers, crosswalk IDs, and direct handle links.'}
          </p>
        </div>

        <div className="rounded-md border border-hairline bg-surface p-6">
          <h2 className="font-display text-lg font-medium text-ink">
            {t('gv.pillar2Title')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            {locale === 'id'
              ? 'Naskah dengan pembatasan adat—seperti Usada Pengiwa dan Puja—ditandai sebagai Teks Ritual Terbatas atau Terkontekstualisasi setelah ditinjau penyuluh bahasa Bali dan penjaga griya.'
              : 'Texts carrying customary restrictions—such as Usada Pengiwa and priestly Puja rituals—are flagged as Restricted Ritual Text or Contextualized, vetted by Balinese penyuluh bahasa Bali and griya custodians.'}
          </p>
        </div>

        <div className="rounded-md border border-hairline bg-surface p-6">
          <h2 className="font-display text-lg font-medium text-ink">
            {t('gv.pillar3Title')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            {locale === 'id'
              ? 'Setiap rekod naskah, transkripsi lembar, dan triplet etnobotani maupun silsilah menyimpan asal griya/desa, konteks akuisisi, nama pengetik/pemeriksa HKS, serta handle repositori.'
              : 'Every manuscript record, folio transcription, and extracted ethnobotanical or genealogical triplet retains originating griya/village provenance, colonial acquisition context, HKS typist/checker name, and repository handles.'}
          </p>
        </div>
      </section>

      {/* Open Dataset & REST API Exports (Phase 4) */}
      <section className="mt-10 rounded-md border border-hairline bg-surface p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-medium text-ink">
              {t('gv.exportsTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary max-w-[68ch]">
              {t('gv.exportsDesc')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/api/export/crosswalk.csv"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-lapis hover:text-white transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              {t('gv.dlCsv')}
            </a>
            <a
              href="/api/export/crosswalk.jsonld"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-hairline-strong bg-paper px-4 py-2 text-xs font-medium text-ink hover:bg-linen transition-colors whitespace-nowrap"
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              {t('gv.dlJsonld')}
            </a>
            <a
              href="/api/export/iiif-annotations/w-usada-taru-pramana"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-hairline-strong bg-paper px-4 py-2 text-xs font-medium text-ink hover:bg-linen transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t('gv.dlIiif')}
            </a>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-hairline pt-5 text-xs md:grid-cols-3">
          <div className="rounded bg-paper p-3">
            <p className="font-mono text-lapis-ink">GET /api/search?q=pramana&amp;matchMode=folded</p>
            <p className="mt-1 text-ink-muted">Dual-layer diacritic-folded full-text search.</p>
          </div>
          <div className="rounded bg-paper p-3">
            <p className="font-mono text-lapis-ink">GET /api/export/crosswalk.jsonld</p>
            <p className="mt-1 text-ink-muted">Linked Open Data crosswalk graph (CC-BY-4.0 metadata).</p>
          </div>
          <div className="rounded bg-paper p-3">
            <p className="font-mono text-lapis-ink">GET /api/export/iiif-annotations/:workId</p>
            <p className="mt-1 text-ink-muted">IIIF Presentation v2.1 folio annotation lists.</p>
          </div>
        </div>
      </section>

      {/* PRD Success Metrics (KPIs) */}
      {stats && (
        <section className="mt-10 border-t border-hairline pt-8">
          <h2 className="font-display text-xl font-medium text-ink">
            {t('gv.kpiHeading')}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="border-b border-hairline pb-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-ink">{t('cw.kpiCoverage')}</span>
                <span className="font-mono text-xl font-medium text-sage-ink tabular-nums">
                  {stats.crosswalk_coverage_pct}%
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Target: &gt;65%
              </p>
            </div>
            <div className="border-b border-hairline pb-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-ink">{t('cw.kpiRecall')}</span>
                <span className="font-mono text-xl font-medium text-lapis-ink tabular-nums">
                  +{stats.sample_recall_gain_pct}%
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Target: &gt;40%
              </p>
            </div>
            <div className="border-b border-hairline pb-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-ink">{t('cw.kpiIntegrity')}</span>
                <span className="font-mono text-xl font-medium text-lapis-ink tabular-nums">
                  {stats.provenance_integrity_pct}%
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {stats.verified_handles_count} {locale === 'id' ? 'handle' : 'handles'} ·{' '}
                {stats.collection_guides_count} {locale === 'id' ? 'panduan' : 'guide'} ·{' '}
                {stats.portal_links_count} {locale === 'id' ? 'portal repositori' : 'repository portals'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Full Chain-of-Custody Ledger */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sage-ink" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-ink">
              {t('gv.ledgerHeading')} ({filtered.length})
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 rounded-md border border-hairline bg-linen p-1 text-xs">
            {(
              [
                ['ALL', t('gv.allHoldings')],
                ['PUBLIC_DOMAIN', t('cw.publicDomain')],
                ['RESEARCH_ONLY', locale === 'id' ? 'Khusus Riset' : 'Research Only'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setLicenseFilter(val)}
                className={`rounded px-2.5 py-1 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  licenseFilter === val
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-md border border-hairline bg-linen/50 animate-pulse" />
        ) : (
          <div className="overflow-x-auto rounded-md border border-hairline bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline bg-paper text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Work</th>
                  <th className="px-4 py-3 font-medium">{t('cw.thShelfmark')}</th>
                  <th className="px-4 py-3 font-medium">License</th>
                  <th className="px-4 py-3 font-medium">{t('cw.thProvenance')}</th>
                  <th className="px-4 py-3 font-medium">Typist / Checker</th>
                  <th className="px-4 py-3 font-medium">Link Audit</th>
                  <th className="px-4 py-3 font-medium">{t('cw.culturalSensitivity')}</th>
                  <th className="px-4 py-3 text-right font-medium">{t('cw.handle')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((m) => (
                  <tr key={m.manifestation_id} className="hover:bg-linen/40">
                    <td className="px-4 py-3 font-medium text-ink">{m.work_title}</td>
                    <td className="px-4 py-3 font-mono text-ink whitespace-nowrap">
                      {m.institution} {m.shelfmark}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          m.license_status === 'PUBLIC_DOMAIN'
                            ? 'text-sage-ink font-medium'
                            : 'text-ochre font-medium'
                        }
                      >
                        {m.license_status === 'PUBLIC_DOMAIN'
                          ? t('cw.publicDomain')
                          : locale === 'id'
                          ? 'Khusus Riset'
                          : 'Research Only'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{m.origin_griya}</td>
                    <td className="px-4 py-3 text-ink-secondary">{m.typist_checker}</td>
                    <td className="px-4 py-3 whitespace-nowrap" title={m.link_note}>
                      <span
                        className={
                          m.link_status === 'VERIFIED_HANDLE'
                            ? 'font-medium text-sage-ink'
                            : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                            ? 'font-medium text-lapis-ink'
                            : 'text-ink-muted'
                        }
                      >
                        {m.link_status === 'VERIFIED_HANDLE'
                          ? t('cw.statusHandle')
                          : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                          ? t('cw.statusGuide')
                          : m.link_status === 'VERIFIED_PORTAL'
                          ? t('cw.statusPortal')
                          : t('cw.statusPending')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary whitespace-nowrap">
                      {m.sensitivity_flag}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <a
                        href={m.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={m.link_note}
                        className="inline-flex items-center gap-1 font-mono text-lapis-ink hover:underline"
                      >
                        {m.link_status === 'VERIFIED_HANDLE'
                          ? t('cw.handle')
                          : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                          ? t('cw.guideLink')
                          : t('cw.portalLink')}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
