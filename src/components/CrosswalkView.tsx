import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  HarvestLogEntry,
  ManifestationRecord,
  OverviewStats,
  WorkSummary,
} from '../types/lontar';
import { foldDiacriticsAndSpelling, SEARCH_EXAMPLES } from '../lib/transliterate';
import { useI18n } from '../lib/i18n';

interface CrosswalkViewProps {
  stats: OverviewStats | null;
  harvestLogs: HarvestLogEntry[];
  onOpenWorkbench: (workId: string, folioLabel?: string) => void;
  onDataChanged: () => void;
}

const GENRES = ['ALL', 'Babad', 'Usada', 'Kakawin', 'Kidung', 'Gaguritan', 'Tutur', 'Wariga'];
const LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'ALL', label: 'All Languages' },
  { code: 'kaw', label: 'Old Javanese / Kawi' },
  { code: 'ban', label: 'Balinese' },
  { code: 'sas', label: 'Sasak' },
  { code: 'jav', label: 'Middle Javanese' },
];
const INSTITUTIONS: Array<{ code: string; label: string }> = [
  { code: 'ALL', label: 'All Repositories' },
  { code: 'UBL', label: 'Leiden University (UBL)' },
  { code: 'ANU', label: 'ANU HKS Archive' },
  { code: 'USYD', label: 'Univ. of Sydney' },
  { code: 'WERELDMUSEUM', label: 'Wereldmuseum' },
];
const ASSET_TYPES: Array<{ code: string; label: string }> = [
  { code: 'ALL', label: 'Any Asset' },
  { code: 'IIIF_SCAN', label: 'IIIF Scan Available' },
  { code: 'LATIN_TYPESCRIPT', label: 'HKS Latin Reference' },
];
const SENSITIVITIES = ['ALL', 'Open', 'Contextualized', 'Restricted Ritual Text'];

export function CrosswalkView({
  stats,
  harvestLogs,
  onOpenWorkbench,
  onDataChanged,
}: CrosswalkViewProps) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState('');
  const [matchMode, setMatchMode] = useState<'folded' | 'raw'>('folded');
  const [genre, setGenre] = useState('ALL');
  const [language, setLanguage] = useState('ALL');
  const [institution, setInstitution] = useState('ALL');
  const [assetType, setAssetType] = useState('ALL');
  const [sensitivity, setSensitivity] = useState('ALL');

  const [results, setResults] = useState<WorkSummary[]>([]);
  const [rawHitCount, setRawHitCount] = useState(0);
  const [foldedHitCount, setFoldedHitCount] = useState(0);
  const [recallGainPct, setRecallGainPct] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Manual crosswalk curation modal state
  const [editingManifest, setEditingManifest] = useState<ManifestationRecord | null>(null);
  const [editConfidence, setEditConfidence] = useState(0.9);
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // ANU OAI-PMH Harvester drawer state
  const [harvesterOpen, setHarvesterOpen] = useState(false);
  const [harvestSet, setHarvestSet] = useState('com_1885_11805');
  const [harvesting, setHarvesting] = useState(false);
  const [harvestResult, setHarvestResult] = useState<{
    message: string;
    live: boolean;
    sample_records: Array<{ title: string; identifier: string }>;
  } | null>(null);

  const curateDialogRef = useRef<HTMLDialogElement>(null);
  const harvestDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = curateDialogRef.current;
    if (!el) return;
    if (editingManifest && !el.open) el.showModal();
    if (!editingManifest && el.open) el.close();
  }, [editingManifest]);

  useEffect(() => {
    const el = harvestDialogRef.current;
    if (!el) return;
    if (harvesterOpen && !el.open) el.showModal();
    if (!harvesterOpen && el.open) el.close();
  }, [harvesterOpen]);

  const foldingInfo = useMemo(() => foldDiacriticsAndSpelling(query), [query]);

  const fetchResults = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        q: query,
        genre,
        language,
        institution,
        assetType,
        sensitivity,
        matchMode,
      });
      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) throw new Error('Search request failed');
      const data = await res.json();
      setResults(data.results ?? []);
      setRawHitCount(data.rawHitCount ?? 0);
      setFoldedHitCount(data.foldedHitCount ?? 0);
      setRecallGainPct(data.recallGainPct ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load crosswalk index');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchResults();
    }, 120);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, genre, language, institution, assetType, sensitivity, matchMode]);

  const openCurateModal = (m: ManifestationRecord) => {
    setEditingManifest(m);
    setEditConfidence(m.match_confidence);
    setEditNotes(m.curation_notes);
  };

  const handleSaveCuration = async () => {
    if (!editingManifest) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/manifestations/${editingManifest.manifestation_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          match_confidence: editConfidence,
          curation_notes: editNotes,
        }),
      });
      if (!res.ok) throw new Error('Failed to save curation override');
      setEditingManifest(null);
      await fetchResults();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update crosswalk record');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRunHarvest = async () => {
    setHarvesting(true);
    setHarvestResult(null);
    try {
      const res = await fetch('/api/harvest/anu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: 'https://openresearch-repository.anu.edu.au/server/oai/request',
          setSpec: harvestSet,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Harvest request failed');
      setHarvestResult({
        message: data.log?.message ?? 'Harvest complete.',
        live: Boolean(data.live),
        sample_records: data.sample_records ?? [],
      });
      onDataChanged();
    } catch (err) {
      setHarvestResult({
        message: err instanceof Error ? err.message : 'Harvest failed',
        live: false,
        sample_records: [],
      });
    } finally {
      setHarvesting(false);
    }
  };

  const activeFiltersCount = [
    genre !== 'ALL',
    language !== 'ALL',
    institution !== 'ALL',
    assetType !== 'ALL',
    sensitivity !== 'ALL',
  ].filter(Boolean).length;

  const clearFilters = () => {
    setGenre('ALL');
    setLanguage('ALL');
    setInstitution('ALL');
    setAssetType('ALL');
    setSensitivity('ALL');
    setQuery('');
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      {/* Editorial Hero Header */}
      <section className="border-b border-hairline pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-widest uppercase text-ink-muted">
              {t('cw.kicker')}
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium leading-[1.12] tracking-tight text-ink">
              {t('cw.title')}
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
              {t('cw.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setHarvesterOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-hairline-strong bg-surface px-4 py-2.5 text-xs font-medium text-ink hover:border-lapis hover:text-lapis-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('cw.harvestBtn')}
            </button>
          </div>
        </div>

        {/* Full-width 4-column quantitative proof strip */}
        {stats && (
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-hairline pt-6 md:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                {stats.crosswalk_coverage_pct}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {t('cw.kpiCoverage')} ({stats.total_works}{' '}
                {locale === 'id' ? 'karya' : 'works'})
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                +{stats.sample_recall_gain_pct}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {t('cw.kpiRecall')}
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                {stats.provenance_integrity_pct}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {t('cw.kpiIntegrity')} ({stats.verified_handles_count + stats.collection_guides_count}/{stats.total_manifestations};{' '}
                {stats.portal_links_count} {locale === 'id' ? 'portal' : 'portals'})
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                {stats.verified_assertions_count}/{stats.total_assertions}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {t('cw.kpiVerified')}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Dual-Layer Search Bar */}
      <section className="py-7 border-b border-hairline">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('cw.searchPlaceholder')}
              aria-label={t('cw.searchPlaceholder')}
              className="w-full rounded-md border border-hairline-strong bg-surface py-3 pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-lapis focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Interactive Match Mode Segmented Control */}
          <div
            role="group"
            aria-label="Search matching mode"
            className="inline-flex items-center rounded-md border border-hairline bg-linen p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => setMatchMode('folded')}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                matchMode === 'folded'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t('cw.modeFolded')}
            </button>
            <button
              type="button"
              onClick={() => setMatchMode('raw')}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                matchMode === 'raw'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t('cw.modeRaw')}
            </button>
          </div>
        </div>

        {/* Orthography Folding Preview or Try Examples */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          {query.trim() ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-secondary">
              <span>
                {locale === 'id' ? 'Kueri ternormalisasi:' : 'Normalized query:'}{' '}
                <code className="font-mono text-lapis-ink">{foldingInfo.folded || '—'}</code>
              </span>
              {foldingInfo.transformations.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {locale === 'id' ? 'Dilipat:' : 'Folded:'}{' '}
                    {foldingInfo.transformations.map((tr) => tr.rule).join(', ')}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {locale === 'id' ? 'Mentah' : 'Raw'}: {rawHitCount} /{' '}
                {locale === 'id' ? 'Diakritik' : 'Folded'}: {foldedHitCount}
                {recallGainPct > 0 ? ` (+${recallGainPct}% recall)` : ''}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ink-muted">
              <span>{t('cw.tryExamples')}</span>
              {SEARCH_EXAMPLES.map((ex) => (
                <button
                  key={ex.query}
                  type="button"
                  onClick={() => setQuery(ex.query)}
                  title={ex.note}
                  className="font-mono text-lapis-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-lapis-ink cursor-pointer"
                >
                  {ex.query}
                </button>
              ))}
            </div>
          )}

          <span className="text-ink-muted tabular-nums">
            {locale === 'id'
              ? `Menampilkan ${results.length} karya kanonik`
              : `Showing ${results.length} canonical ${results.length === 1 ? 'work' : 'works'}`}
          </span>
        </div>
      </section>

      {/* Main Content Grid: Faceted Left Rail + Crosswalk Results */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
        {/* Faceted Filters Sidebar */}
        <aside className="space-y-6">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-ink">
              {t('cw.filters')}
            </h2>
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-lapis-ink hover:underline cursor-pointer"
              >
                {t('cw.reset')} ({activeFiltersCount})
              </button>
            )}
          </div>

          <fieldset>
            <legend className="text-xs font-medium text-ink-secondary mb-2">
              {t('cw.genre')}
            </legend>
            <div className="flex flex-wrap lg:flex-col gap-1">
              {GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`flex items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    genre === g
                      ? 'bg-linen font-medium text-ink'
                      : 'text-ink-secondary hover:bg-linen/60 hover:text-ink'
                  }`}
                >
                  <span>{g === 'ALL' ? t('cw.allGenres') : g}</span>
                  {g !== 'ALL' && stats?.by_genre[g] ? (
                    <span className="font-mono text-ink-muted tabular-nums">
                      {stats.by_genre[g]}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-ink-secondary mb-2">
              {t('cw.language')}
            </legend>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('cw.language')}
              className="w-full rounded-md border border-hairline-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-lapis focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-ink-secondary mb-2">
              {t('cw.repository')}
            </legend>
            <select
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              aria-label={t('cw.repository')}
              className="w-full rounded-md border border-hairline-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-lapis focus:outline-none"
            >
              {INSTITUTIONS.map((inst) => (
                <option key={inst.code} value={inst.code}>
                  {inst.label}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-ink-secondary mb-2">
              {t('cw.assetAvailability')}
            </legend>
            <select
              value={assetType}
              onChange={(e) => setAssetType(e.target.value)}
              aria-label={t('cw.assetAvailability')}
              className="w-full rounded-md border border-hairline-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-lapis focus:outline-none"
            >
              {ASSET_TYPES.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.label}
                </option>
              ))}
            </select>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-ink-secondary mb-2">
              {t('cw.culturalSensitivity')}
            </legend>
            <div className="flex flex-wrap lg:flex-col gap-1">
              {SENSITIVITIES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSensitivity(s)}
                  className={`rounded px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    sensitivity === s
                      ? 'bg-linen font-medium text-ink'
                      : 'text-ink-secondary hover:bg-linen/60 hover:text-ink'
                  }`}
                >
                  {s === 'ALL' ? t('cw.allAccessTiers') : s}
                </button>
              ))}
            </div>
          </fieldset>
        </aside>

        {/* Crosswalk Work List */}
        <div>
          {error && (
            <div className="mb-6 rounded-md border border-garnet/30 bg-garnet-soft p-4 text-sm text-garnet">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-40 rounded-md border border-hairline bg-linen/50 animate-pulse"
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-md border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-lg text-ink">{t('cw.noMatches')}</p>
              <p className="mt-2 text-sm text-ink-secondary">
                {matchMode === 'raw' && query
                  ? locale === 'id'
                    ? 'Pencocokan mentah melewatkan variasi diakritik dan ejaan lama Belanda. Coba beralih ke Lipat Diakritik.'
                    : 'Exact raw matching skips diacritic and Dutch-spelling variants. Try switching to Diacritic-Folded search.'
                  : locale === 'id'
                  ? 'Sesuaikan filter repositori, genre, atau kata kunci.'
                  : 'Adjust your repository, genre, or query filters.'}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                {matchMode === 'raw' && query && (
                  <button
                    type="button"
                    onClick={() => setMatchMode('folded')}
                    className="rounded-md bg-lapis px-4 py-2 text-xs font-medium text-white hover:bg-lapis-hover cursor-pointer"
                  >
                    {t('cw.switchFolded')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-md border border-hairline-strong px-4 py-2 text-xs font-medium text-ink hover:bg-linen cursor-pointer"
                >
                  {t('cw.clearFilters')}
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-hairline border-t border-b border-hairline">
              {results.map((work) => (
                <article key={work.work_id} className="py-7">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      {/* Title leading directly, quiet unboxed metadata below */}
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="font-display text-xl font-medium text-ink">
                          <button
                            type="button"
                            onClick={() => onOpenWorkbench(work.work_id, work.matched_folio_label)}
                            className="text-left hover:text-lapis-ink transition-colors cursor-pointer"
                          >
                            {work.canonical_title}
                          </button>
                        </h3>
                        {work.sensitivity_flag === 'Restricted Ritual Text' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-garnet">
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            Sakral / Tenget
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                        <span>{work.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono uppercase">{work.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {work.saka_year ? `Śaka ${work.saka_year} (${work.common_era_approx})` : work.common_era_approx}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{work.origin_location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{work.sensitivity_flag}</span>
                      </div>

                      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-secondary">
                        {work.summary}
                      </p>

                      {work.matched_snippet && (
                        <div className="mt-3 rounded bg-linen/75 px-3.5 py-2.5 text-xs text-ink">
                          <span className="font-mono text-ink-muted">
                            Folio {work.matched_folio_label}
                            {work.match_type === 'folded' ? ' (folded match)' : ' (direct match)'}:
                          </span>{' '}
                          <span className="italic">{work.matched_snippet}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenWorkbench(work.work_id, work.matched_folio_label)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-lapis px-3.5 py-2 text-xs font-medium text-white hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('cw.openWorkbench')}
                      </button>
                    </div>
                  </div>

                  {/* Aligned Repository Manifestations Table */}
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-hairline text-ink-muted">
                          <th className="py-2 pr-4 font-medium">{t('cw.thRepo')}</th>
                          <th className="py-2 pr-4 font-medium">{t('cw.thShelfmark')}</th>
                          <th className="py-2 pr-4 font-medium">{t('cw.thAsset')}</th>
                          <th className="py-2 pr-4 font-medium">{t('cw.thProvenance')}</th>
                          <th className="py-2 pr-4 font-medium text-right">{t('cw.thMatch')}</th>
                          <th className="py-2 text-right font-medium">{t('cw.thActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline/70">
                        {work.manifestations.map((m) => (
                          <tr key={m.manifestation_id} className="align-middle">
                            <td className="py-2.5 pr-4 font-medium text-ink whitespace-nowrap">
                              {m.institution}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-ink whitespace-nowrap">
                              {m.shelfmark}
                            </td>
                            <td className="py-2.5 pr-4 text-ink-secondary whitespace-nowrap">
                              {m.asset_type === 'IIIF_SCAN'
                                ? 'IIIF Scan'
                                : m.asset_type === 'LATIN_TYPESCRIPT'
                                ? 'Latin Typescript'
                                : 'Catalogue'}{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span
                                className={
                                  m.license_status === 'PUBLIC_DOMAIN'
                                    ? 'text-sage-ink'
                                    : 'text-ochre'
                                }
                              >
                                {m.license_status === 'PUBLIC_DOMAIN'
                                  ? t('cw.publicDomain')
                                  : t('cw.researchOnly')}
                              </span>
                            </td>
                            <td className="py-2.5 pr-4 text-ink-secondary max-w-[260px]">
                              <div className="truncate">{m.origin_griya} — {m.typist_checker}</div>
                              <div
                                className={`mt-0.5 text-[11px] font-medium ${
                                  m.link_status === 'VERIFIED_HANDLE'
                                    ? 'text-sage-ink'
                                    : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                                    ? 'text-lapis-ink'
                                    : 'text-ink-muted'
                                }`}
                                title={m.link_note}
                              >
                                {m.link_status === 'VERIFIED_HANDLE'
                                  ? t('cw.statusHandle')
                                  : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                                  ? t('cw.statusGuide')
                                  : m.link_status === 'VERIFIED_PORTAL'
                                  ? t('cw.statusPortal')
                                  : t('cw.statusPending')}
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 text-right font-mono tabular-nums whitespace-nowrap">
                              {Math.round(m.match_confidence * 100)}%
                            </td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => openCurateModal(m)}
                                  className="inline-flex items-center gap-1 text-ink-secondary hover:text-lapis-ink cursor-pointer"
                                  title="Override match confidence and curation notes"
                                >
                                  <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                                  {t('cw.curate')}
                                </button>
                                <a
                                  href={m.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={m.link_note}
                                  className="inline-flex items-center gap-1 text-lapis-ink hover:underline"
                                >
                                  {m.link_status === 'VERIFIED_HANDLE'
                                    ? t('cw.handle')
                                    : m.link_status === 'VERIFIED_COLLECTION_GUIDE'
                                    ? t('cw.guideLink')
                                    : t('cw.portalLink')}
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Native HTML <dialog>: Manual Crosswalk Curation */}
      <dialog
        ref={curateDialogRef}
        aria-labelledby="curate-modal-title"
        onCancel={() => setEditingManifest(null)}
        onClick={(e) => {
          if (e.target === curateDialogRef.current) setEditingManifest(null);
        }}
        className="w-[calc(100%-2rem)] max-w-lg"
      >
        {editingManifest && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <h2 id="curate-modal-title" className="font-display text-lg font-medium text-ink">
                  {t('cw.modalCurateTitle')}
                </h2>
                <p className="mt-1 font-mono text-xs text-ink-muted">
                  {editingManifest.institution} · {editingManifest.shelfmark}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingManifest(null)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-ink-muted hover:bg-linen hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="text-xs text-ink-secondary">
                  Method: <span className="text-ink">{editingManifest.match_method}</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="confidence-slider"
                  className="flex items-center justify-between text-xs font-medium text-ink"
                >
                  <span>Match Confidence Score</span>
                  <span className="font-mono tabular-nums">{Math.round(editConfidence * 100)}%</span>
                </label>
                <input
                  id="confidence-slider"
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.01}
                  value={editConfidence}
                  onChange={(e) => setEditConfidence(Number(e.target.value))}
                  className="mt-2 w-full accent-lapis"
                />
              </div>

              <div>
                <label htmlFor="curation-notes" className="block text-xs font-medium text-ink">
                  Curator Notes
                </label>
                <textarea
                  id="curation-notes"
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm text-ink focus:border-lapis focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={() => setEditingManifest(null)}
                className="min-h-[40px] rounded-md border border-hairline-strong px-4 py-2 text-xs font-medium text-ink hover:bg-linen cursor-pointer"
              >
                {t('cw.cancel')}
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveCuration()}
                className="min-h-[40px] rounded-md bg-lapis px-4 py-2 text-xs font-medium text-white hover:bg-lapis-hover disabled:opacity-60 cursor-pointer"
              >
                {savingEdit ? (locale === 'id' ? 'Menyimpan...' : 'Saving...') : t('cw.saveOverride')}
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Native HTML <dialog>: ANU OAI-PMH Harvester */}
      <dialog
        ref={harvestDialogRef}
        aria-labelledby="harvest-modal-title"
        onCancel={() => setHarvesterOpen(false)}
        onClick={(e) => {
          if (e.target === harvestDialogRef.current) setHarvesterOpen(false);
        }}
        className="w-[calc(100%-2rem)] max-w-xl"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h2 id="harvest-modal-title" className="font-display text-lg font-medium text-ink">
                {t('cw.modalHarvestTitle')}
              </h2>
              <p className="mt-1 text-xs text-ink-secondary max-w-[60ch]">
                {t('cw.modalHarvestSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHarvesterOpen(false)}
              aria-label="Close harvester"
              className="inline-flex h-9 w-9 items-center justify-center rounded text-ink-muted hover:bg-linen hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-ink">Endpoint</p>
              <p className="mt-1 rounded bg-linen px-3 py-2 font-mono text-xs text-ink-secondary break-all">
                https://openresearch-repository.anu.edu.au/server/oai/request
              </p>
            </div>

            <div>
              <label htmlFor="oai-set" className="block text-xs font-medium text-ink">
                OAI-PMH Set Identifier
              </label>
              <input
                id="oai-set"
                type="text"
                spellCheck={false}
                value={harvestSet}
                onChange={(e) => setHarvestSet(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-lapis focus:outline-none"
              />
              <p className="mt-1 text-xs text-ink-muted">
                Balinese Manuscript Collection UUID: 9232070e-cf8b-428e-9971-87734455b71f
              </p>
            </div>

            {harvestResult && (
              <div
                className={`rounded-md border p-3.5 text-xs ${
                  harvestResult.live
                    ? 'border-sage/30 bg-sage-soft text-sage-ink'
                    : 'border-ochre/30 bg-ochre-soft text-ochre'
                }`}
              >
                <p className="font-medium">{harvestResult.message}</p>
                {harvestResult.sample_records.length > 0 && (
                  <ul className="mt-2 space-y-1 text-ink">
                    {harvestResult.sample_records.map((rec, i) => (
                      <li key={i} className="flex items-center justify-between gap-2">
                        <span className="truncate">{rec.title}</span>
                        <span className="font-mono text-ink-muted shrink-0">
                          <ArrowUpRight className="inline h-3 w-3" aria-hidden="true" />{' '}
                          {rec.identifier.slice(0, 32)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="border-t border-hairline pt-4">
              <p className="text-xs font-medium text-ink mb-2">Recent Harvest History</p>
              <div className="max-h-36 space-y-2 overflow-y-auto overscroll-contain text-xs">
                {harvestLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.harvest_id}
                    className="flex items-start justify-between gap-3 border-b border-hairline/60 pb-2"
                  >
                    <div className="min-w-0">
                      <p className="text-ink-secondary">{log.message}</p>
                      <p className="font-mono text-[11px] text-ink-muted mt-0.5">
                        {new Date(log.timestamp).toLocaleString()} · Set {log.set_spec}
                      </p>
                    </div>
                    <span className="font-mono text-ink tabular-nums shrink-0">
                      {log.records_fetched} rec
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => setHarvesterOpen(false)}
              className="min-h-[40px] rounded-md border border-hairline-strong px-4 py-2 text-xs font-medium text-ink hover:bg-linen cursor-pointer"
            >
              {t('cw.close')}
            </button>
            <button
              type="button"
              disabled={harvesting}
              onClick={() => void handleRunHarvest()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-lapis px-4 py-2 text-xs font-medium text-white hover:bg-lapis-hover disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${harvesting ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {harvesting ? (locale === 'id' ? 'Memanen...' : 'Harvesting...') : t('cw.runHarvest')}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
