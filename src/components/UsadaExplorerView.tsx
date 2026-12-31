import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type { AssertionVerificationStatus, KnowledgeAssertion } from '../types/lontar';
import { useI18n } from '../lib/i18n';

interface EnrichedAssertion extends KnowledgeAssertion {
  work_title: string;
  work_sensitivity: string;
  folio_label: string;
  shelfmark: string;
  hks_shelfmark: string | null;
  source_url: string;
  hks_url: string | null;
}

interface UsadaExplorerViewProps {
  onOpenWorkbench: (workId: string, folioLabel?: string) => void;
  onDataChanged: () => void;
}

export function UsadaExplorerView({ onOpenWorkbench, onDataChanged }: UsadaExplorerViewProps) {
  const { locale, t } = useI18n();
  const [assertions, setAssertions] = useState<EnrichedAssertion[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AssertionVerificationStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState('Curatorial Reviewer');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAssertions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/assertions?domain=USADA_REMEDY');
      const data = await res.json();
      const list = (data.assertions ?? []) as EnrichedAssertion[];
      setAssertions(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].assertion_id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAssertions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assertions.filter((a) => {
      if (statusFilter !== 'ALL' && a.verification_status !== statusFilter) return false;
      if (!q) return true;
      return [
        a.subject_entity,
        a.object_entity,
        a.botanical_or_geo_id ?? '',
        a.work_title,
        a.excerpt,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [assertions, search, statusFilter]);

  const selected =
    filtered.find((a) => a.assertion_id === selectedId) ?? filtered[0] ?? null;

  // Build bipartite/tripartite SVG graph nodes from filtered remedies
  const graphData = useMemo(() => {
    const conditions = Array.from(new Set(filtered.map((a) => a.subject_entity))).slice(0, 6);
    const plants = Array.from(
      new Set(filtered.filter((a) => a.predicate === 'treated_with').map((a) => a.object_entity))
    ).slice(0, 6);
    const preps = Array.from(
      new Set(filtered.filter((a) => a.predicate !== 'treated_with').map((a) => a.object_entity))
    ).slice(0, 5);

    const width = 820;
    const height = Math.max(320, Math.max(conditions.length, plants.length, preps.length) * 62 + 52);

    const placeCol = (items: string[], x: number) => {
      const gap = (height - 84) / Math.max(items.length, 1);
      return items.map((label, i) => ({
        label,
        x,
        y: 58 + i * gap + gap / 2,
      }));
    };

    const condNodes = placeCol(conditions, 128);
    const plantNodes = placeCol(plants, 410);
    const prepNodes = placeCol(preps, 692);

    const condMap = new Map(condNodes.map((n) => [n.label, n]));
    const plantMap = new Map(plantNodes.map((n) => [n.label, n]));
    const prepMap = new Map(prepNodes.map((n) => [n.label, n]));

    const edges = filtered
      .map((a) => {
        const src = condMap.get(a.subject_entity);
        const dst =
          a.predicate === 'treated_with'
            ? plantMap.get(a.object_entity)
            : prepMap.get(a.object_entity);
        if (!src || !dst) return null;
        return { assertion: a, src, dst };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    return { width, height, condNodes, plantNodes, prepNodes, edges };
  }, [filtered]);

  const handleUpdateStatus = async (
    id: string,
    nextStatus: AssertionVerificationStatus
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/assertions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verification_status: nextStatus,
          verified_by: reviewerName.trim() || 'Curatorial Reviewer',
        }),
      });
      const data = await res.json();
      if (!res.ok) return;
      setAssertions((prev) =>
        prev.map((a) =>
          a.assertion_id === id
            ? {
                ...a,
                verification_status: data.assertion.verification_status,
                verified_by: data.assertion.verified_by,
              }
            : a
        )
      );
      onDataChanged();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <header className="border-b border-hairline pb-7">
        <p className="text-xs font-medium tracking-widest uppercase text-ink-muted">
          {t('us.kicker')}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
          {t('us.title')}
        </h1>
        <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
          {t('us.subtitle')}
        </p>
        <p className="mt-2 text-xs text-ink-muted">
          {t('us.disclaimer')}
        </p>
      </header>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between border-b border-hairline">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            enterKeyHint="search"
            spellCheck={false}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('us.placeholder')}
            aria-label={t('us.placeholder')}
            className="w-full rounded-md border border-hairline-strong bg-surface py-2.5 pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-lapis focus:outline-none"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-hairline bg-linen p-1 text-xs">
          {(['ALL', 'Scholar Verified', 'Automated Extraction', 'Disputed'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-2.5 py-1 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {st === 'ALL' ? `${locale === 'id' ? 'Semua' : 'All'} (${assertions.length})` : st}
              </button>
            )
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 h-96 rounded-md border border-hairline bg-linen/50 animate-pulse" />
      ) : (
        <>
          {/* Interactive Triplet Graph + Citation Inspector */}
          <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_0.95fr] items-stretch">
            <div className="rounded-md border border-hairline bg-surface p-4 overflow-x-auto">
              <div className="flex items-center justify-between text-xs text-ink-muted mb-3">
                <span>{t('us.colCondition')}</span>
                <span>{t('us.colPlant')}</span>
                <span>{t('us.colPrep')}</span>
              </div>

              {filtered.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-ink-muted">
                  {locale === 'id'
                    ? 'Tidak ada ramuan yang sesuai dengan filter.'
                    : 'No remedies match the active filters.'}
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${graphData.width} ${graphData.height}`}
                  className="h-auto w-full min-w-[640px]"
                  role="img"
                  aria-label="Usada ethnobotany relationship graph"
                >
                  {/* Column guide lines */}
                  <line x1="128" y1="16" x2="128" y2={graphData.height - 16} stroke="var(--svg-guide)" strokeDasharray="3 4" />
                  <line x1="410" y1="16" x2="410" y2={graphData.height - 16} stroke="var(--svg-guide)" strokeDasharray="3 4" />
                  <line x1="692" y1="16" x2="692" y2={graphData.height - 16} stroke="var(--svg-guide)" strokeDasharray="3 4" />

                  {/* Relationship Curves */}
                  {graphData.edges.map(({ assertion, src, dst }) => {
                    const isSelected = selected?.assertion_id === assertion.assertion_id;
                    const strokeColor =
                      assertion.verification_status === 'Scholar Verified'
                        ? 'var(--ll-sage-ink)'
                        : assertion.verification_status === 'Disputed'
                        ? 'var(--ll-garnet)'
                        : 'var(--ll-ochre)';
                    const midX = (src.x + dst.x) / 2;
                    return (
                      <path
                        key={assertion.assertion_id}
                        d={`M ${src.x + 92} ${src.y} C ${midX} ${src.y}, ${midX} ${dst.y}, ${dst.x - 92} ${dst.y}`}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 2.6 : 1.25}
                        strokeOpacity={isSelected ? 0.95 : 0.42}
                        strokeDasharray={
                          assertion.verification_status === 'Automated Extraction'
                            ? '5 4'
                            : undefined
                        }
                        className="cursor-pointer transition-opacity"
                        onClick={() => setSelectedId(assertion.assertion_id)}
                      />
                    );
                  })}

                  {/* Condition Nodes */}
                  {graphData.condNodes.map((n) => {
                    const active = selected?.subject_entity === n.label;
                    return (
                      <g
                        key={n.label}
                        className="cursor-pointer"
                        onClick={() => {
                          const match = filtered.find((a) => a.subject_entity === n.label);
                          if (match) setSelectedId(match.assertion_id);
                        }}
                      >
                        <rect
                          x={n.x - 108}
                          y={n.y - 21}
                          width="216"
                          height="42"
                          rx="5"
                          fill={active ? 'var(--svg-node-active-blue)' : 'var(--svg-node-bg)'}
                          stroke={active ? 'var(--ll-lapis-ink)' : 'var(--svg-node-stroke)'}
                          strokeWidth={active ? 1.8 : 1}
                        />
                        <text
                          x={n.x}
                          y={n.y + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={active ? '600' : '500'}
                          fill="var(--svg-text)"
                        >
                          {n.label.length > 29 ? `${n.label.slice(0, 28)}…` : n.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Plant Nodes */}
                  {graphData.plantNodes.map((n) => {
                    const active = selected?.object_entity === n.label;
                    return (
                      <g
                        key={n.label}
                        className="cursor-pointer"
                        onClick={() => {
                          const match = filtered.find((a) => a.object_entity === n.label);
                          if (match) setSelectedId(match.assertion_id);
                        }}
                      >
                        <rect
                          x={n.x - 110}
                          y={n.y - 21}
                          width="220"
                          height="42"
                          rx="5"
                          fill={active ? 'var(--svg-node-active-green)' : 'var(--svg-node-center)'}
                          stroke={active ? 'var(--ll-sage-ink)' : 'var(--svg-node-stroke)'}
                          strokeWidth={active ? 1.8 : 1}
                        />
                        <text
                          x={n.x}
                          y={n.y + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={active ? '600' : '500'}
                          fill="var(--svg-text)"
                        >
                          {n.label.length > 30 ? `${n.label.slice(0, 29)}…` : n.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Preparation Nodes */}
                  {graphData.prepNodes.map((n) => {
                    const active = selected?.object_entity === n.label;
                    return (
                      <g
                        key={n.label}
                        className="cursor-pointer"
                        onClick={() => {
                          const match = filtered.find((a) => a.object_entity === n.label);
                          if (match) setSelectedId(match.assertion_id);
                        }}
                      >
                        <rect
                          x={n.x - 108}
                          y={n.y - 21}
                          width="216"
                          height="42"
                          rx="5"
                          fill={active ? 'var(--svg-node-active-ochre)' : 'var(--svg-node-bg)'}
                          stroke={active ? 'var(--ll-ochre)' : 'var(--svg-node-stroke)'}
                          strokeWidth={active ? 1.8 : 1}
                        />
                        <text
                          x={n.x}
                          y={n.y + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={active ? '600' : '500'}
                          fill="var(--svg-text)"
                        >
                          {n.label.length > 29 ? `${n.label.slice(0, 28)}…` : n.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-hairline pt-3 text-[11px] text-ink-muted">
                <span>
                  {locale === 'id'
                    ? 'Garis hijau tegas: Terverifikasi Pakar'
                    : 'Solid green line: Scholar Verified'}
                </span>
                <span>
                  {locale === 'id'
                    ? 'Garis oker putus-putus: Ekstraksi Otomatis'
                    : 'Dashed ochre line: Automated Extraction'}
                </span>
                <span>
                  {locale === 'id' ? 'Garis merah: Disanggah' : 'Red line: Disputed'}
                </span>
              </div>
            </div>

            {/* Right Provenance & Human-in-the-Loop Verification Inspector */}
            <aside className="flex flex-col rounded-md border border-hairline bg-surface p-5">
              {selected ? (
                <>
                  <div className="border-b border-hairline pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        {t('us.inspector')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          selected.verification_status === 'Scholar Verified'
                            ? 'text-sage-ink'
                            : selected.verification_status === 'Disputed'
                            ? 'text-garnet'
                            : 'text-ochre'
                        }`}
                      >
                        {selected.verification_status === 'Scholar Verified' && (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {selected.verification_status === 'Disputed' && (
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {selected.verification_status}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-lg font-medium text-ink">
                      {selected.subject_entity}
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      {selected.predicate.replace(/_/g, ' ')} →
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-ink">
                      {selected.object_entity}
                    </p>

                    {selected.botanical_or_geo_id && (
                      <p className="mt-2 font-mono text-xs text-lapis-ink">
                        {selected.reference_url ? (
                          <a
                            href={selected.reference_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            {selected.botanical_or_geo_id}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          selected.botanical_or_geo_id
                        )}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 text-xs flex-1">
                    <div>
                      <p className="text-ink-muted mb-1">{t('us.excerpt')}</p>
                      <p className="rounded bg-linen/70 p-3 italic leading-relaxed text-ink">
                        “{selected.excerpt}”
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 border-t border-hairline pt-3">
                      <div>
                        <dt className="text-ink-muted">Manuscript</dt>
                        <dd className="mt-0.5 font-medium text-ink">{selected.work_title}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Folio &amp; Shelfmark</dt>
                        <dd className="mt-0.5 font-mono text-ink">
                          {selected.shelfmark} · {selected.folio_label}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Extraction Method</dt>
                        <dd className="mt-0.5 text-ink">{selected.source_method}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Confidence</dt>
                        <dd className="mt-0.5 font-mono text-ink tabular-nums">
                          {Math.round(selected.confidence * 100)}%
                        </dd>
                      </div>
                    </dl>

                    {selected.work_sensitivity === 'Restricted Ritual Text' && (
                      <div className="flex items-start gap-2 rounded border border-garnet/25 bg-garnet-soft p-2.5 text-garnet">
                        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Drawn from a Restricted Ritual Text (Sakral / Tenget). Review with
                          custodial guidance.
                        </span>
                      </div>
                    )}

                    {/* Human-in-the-Loop Verification Controls */}
                    <div className="border-t border-hairline pt-4">
                      <label className="block font-medium text-ink mb-1.5">
                        {t('us.reviewer')}
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          className="mt-1 w-full rounded border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs font-normal text-ink"
                        />
                      </label>
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          disabled={updatingId === selected.assertion_id}
                          onClick={() =>
                            void handleUpdateStatus(selected.assertion_id, 'Scholar Verified')
                          }
                          className="rounded bg-sage px-2 py-1.5 text-[11px] font-medium text-white hover:opacity-90 cursor-pointer"
                        >
                          {t('us.verify')}
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === selected.assertion_id}
                          onClick={() =>
                            void handleUpdateStatus(selected.assertion_id, 'Disputed')
                          }
                          className="rounded border border-garnet/40 px-2 py-1.5 text-[11px] font-medium text-garnet hover:bg-garnet-soft cursor-pointer"
                        >
                          {t('us.dispute')}
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === selected.assertion_id}
                          onClick={() =>
                            void handleUpdateStatus(
                              selected.assertion_id,
                              'Automated Extraction'
                            )
                          }
                          className="rounded border border-hairline-strong px-2 py-1.5 text-[11px] font-medium text-ink-secondary hover:bg-linen cursor-pointer"
                        >
                          {t('us.resetBtn')}
                        </button>
                      </div>
                      {selected.verified_by && (
                        <p className="mt-2 text-[11px] text-ink-muted">
                          Last reviewed by {selected.verified_by}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-hairline pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenWorkbench(selected.work_id, selected.folio_label)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-lapis px-3.5 py-2 text-xs font-medium text-white hover:bg-lapis-hover cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('us.inspectFolio')}
                    </button>
                    {selected.source_url && (
                      <a
                        href={selected.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-lapis-ink hover:underline"
                      >
                        {selected.source_url.startsWith('https://hdl.handle.net/')
                          ? 'Source Handle'
                          : 'Repository Portal'}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  {locale === 'id'
                    ? 'Pilih simpul ramuan atau baris tabel untuk memeriksa asal-usul.'
                    : 'Select a remedy node or row to inspect provenance.'}
                </p>
              )}
            </aside>
          </div>

          {/* Evidence Concordance Table */}
          <section className="mt-10">
            <h2 className="font-display text-xl font-medium text-ink mb-4">
              {t('us.ledgerTitle')} ({filtered.length})
            </h2>
            <div className="overflow-x-auto rounded-md border border-hairline bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-hairline bg-paper text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Condition / Symptom</th>
                    <th className="px-4 py-3 font-medium">Predicate</th>
                    <th className="px-4 py-3 font-medium">Plant / Preparation</th>
                    <th className="px-4 py-3 font-medium">Taxon / GBIF</th>
                    <th className="px-4 py-3 font-medium">Citation</th>
                    <th className="px-4 py-3 font-medium">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filtered.map((a) => (
                    <tr
                      key={a.assertion_id}
                      onClick={() => setSelectedId(a.assertion_id)}
                      className={`cursor-pointer transition-colors ${
                        selected?.assertion_id === a.assertion_id
                          ? 'bg-lapis-soft/60'
                          : 'hover:bg-linen/50'
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-ink">{a.subject_entity}</td>
                      <td className="px-4 py-3 font-mono text-ink-muted">
                        {a.predicate}
                      </td>
                      <td className="px-4 py-3 text-ink">{a.object_entity}</td>
                      <td className="px-4 py-3 font-mono text-ink-secondary">
                        {a.reference_url && a.botanical_or_geo_id ? (
                          <a
                            href={a.reference_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-lapis-ink hover:underline"
                          >
                            {a.botanical_or_geo_id}
                          </a>
                        ) : (
                          a.botanical_or_geo_id ?? '—'
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-secondary whitespace-nowrap">
                        {a.shelfmark} · {a.folio_label}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={
                            a.verification_status === 'Scholar Verified'
                              ? 'font-medium text-sage-ink'
                              : a.verification_status === 'Disputed'
                              ? 'font-medium text-garnet'
                              : 'font-medium text-ochre'
                          }
                        >
                          {a.verification_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
