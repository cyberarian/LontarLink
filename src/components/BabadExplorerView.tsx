import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import type { AssertionVerificationStatus, KnowledgeAssertion } from '../types/lontar';
import { useI18n } from '../lib/i18n';

interface EnrichedAssertion extends KnowledgeAssertion {
  work_title: string;
  folio_label: string;
  shelfmark: string;
  source_url: string;
}

interface BabadExplorerViewProps {
  onOpenWorkbench: (workId: string, folioLabel?: string) => void;
  onDataChanged: () => void;
}

// Accurate simplified geographic outlines for Bali, Nusa Penida & Lombok
// Projected cleanly into viewBox 0..920 x 0..420
const LON_MIN = 114.38;
const LON_MAX = 116.82;
const LAT_MAX = -7.98;
const LAT_MIN = -8.98;

function project(lng: number, lat: number): { x: number; y: number } {
  const x = ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * 920;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * 420;
  return { x, y };
}

function buildPath(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lng, lat], idx) => {
        const p = project(lng, lat);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const BALI_COAST: Array<[number, number]> = [
  [114.43, -8.17],
  [114.58, -8.14],
  [114.78, -8.18],
  [115.02, -8.11],
  [115.13, -8.07],
  [115.32, -8.12],
  [115.48, -8.19],
  [115.65, -8.33],
  [115.70, -8.40],
  [115.62, -8.50],
  [115.51, -8.54],
  [115.39, -8.59],
  [115.27, -8.68],
  [115.23, -8.78],
  [115.17, -8.84],
  [115.08, -8.83],
  [115.11, -8.73],
  [115.12, -8.64],
  [114.95, -8.55],
  [114.72, -8.42],
  [114.56, -8.36],
  [114.44, -8.25],
];

const NUSA_PENIDA_COAST: Array<[number, number]> = [
  [115.45, -8.69],
  [115.58, -8.67],
  [115.63, -8.76],
  [115.56, -8.81],
  [115.46, -8.76],
];

const LOMBOK_COAST: Array<[number, number]> = [
  [116.05, -8.35],
  [116.22, -8.24],
  [116.46, -8.22],
  [116.69, -8.30],
  [116.74, -8.47],
  [116.68, -8.65],
  [116.56, -8.80],
  [116.36, -8.90],
  [116.12, -8.89],
  [115.92, -8.78],
  [115.84, -8.71],
  [116.02, -8.64],
  [116.07, -8.50],
  [116.02, -8.40],
];

const PEAKS = [
  { name: 'Mt. Batur (1,717 m)', lng: 115.375, lat: -8.242 },
  { name: 'Mt. Agung (3,031 m)', lng: 115.508, lat: -8.343 },
  { name: 'Mt. Rinjani (3,726 m)', lng: 116.457, lat: -8.411 },
];

const ROUTE_ARCS = [
  {
    id: 'arc-gelgel-singaraja',
    label: 'Gelgel → Den Bukit (Panji Sakti)',
    from: [115.4089, -8.5642] as [number, number],
    to: [115.1013, -8.1256] as [number, number],
  },
  {
    id: 'arc-gelgel-tanahlot',
    label: 'Gelgel → Tanah Lot (Nirartha)',
    from: [115.4089, -8.5642] as [number, number],
    to: [115.0869, -8.6212] as [number, number],
  },
  {
    id: 'arc-tanahlot-uluwatu',
    label: 'Tanah Lot → Uluwatu',
    from: [115.0869, -8.6212] as [number, number],
    to: [115.0843, -8.8294] as [number, number],
  },
  {
    id: 'arc-karangasem-cakranegara',
    label: 'East Bali → Cakranegara (Lombok Strait)',
    from: [115.5283, -8.4475] as [number, number],
    to: [116.1308, -8.5881] as [number, number],
  },
  {
    id: 'arc-cakranegara-selaparang',
    label: 'Cakranegara → Selaparang',
    from: [116.1308, -8.5881] as [number, number],
    to: [116.601, -8.5477] as [number, number],
  },
];

export function BabadExplorerView({ onOpenWorkbench, onDataChanged }: BabadExplorerViewProps) {
  const { locale, t } = useI18n();
  const [genealogies, setGenealogies] = useState<EnrichedAssertion[]>([]);
  const [toponyms, setToponyms] = useState<EnrichedAssertion[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'map' | 'lineage'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState('Curatorial Reviewer');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/assertions?domain=BABAD_GENEALOGY').then((r) => r.json()),
      fetch('/api/assertions?domain=TOPONYM').then((r) => r.json()),
    ])
      .then(([gData, tData]) => {
        const gList = (gData.assertions ?? []) as EnrichedAssertion[];
        const tList = (tData.assertions ?? []) as EnrichedAssertion[];
        setGenealogies(gList);
        setToponyms(tList);
        if (tList.length > 0) setSelectedId(tList[0].assertion_id);
      })
      .finally(() => setLoading(false));
  }, []);

  const allItems = useMemo(() => [...toponyms, ...genealogies], [toponyms, genealogies]);
  const selected =
    allItems.find((a) => a.assertion_id === selectedId) ??
    (activeTab === 'map' ? toponyms[0] : genealogies[0]) ??
    null;

  const handleUpdateStatus = async (
    id: string,
    domain: 'BABAD_GENEALOGY' | 'TOPONYM',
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
      const updater = (prev: EnrichedAssertion[]) =>
        prev.map((a) =>
          a.assertion_id === id
            ? {
                ...a,
                verification_status: data.assertion.verification_status,
                verified_by: data.assertion.verified_by,
              }
            : a
        );
      if (domain === 'BABAD_GENEALOGY') setGenealogies(updater);
      else setToponyms(updater);
      onDataChanged();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <header className="flex flex-col gap-5 border-b border-hairline pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-ink-muted">
            {t('bb.kicker')}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            {t('bb.title')}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
            {t('bb.subtitle')}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Babad explorer mode"
          className="inline-flex items-center rounded-md border border-hairline bg-linen p-1 text-xs shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'map'}
            onClick={() => {
              setActiveTab('map');
              if (toponyms[0]) setSelectedId(toponyms[0].assertion_id);
            }}
            className={`rounded px-3.5 py-1.5 font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'map'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {t('bb.tabMap')} ({toponyms.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lineage'}
            onClick={() => {
              setActiveTab('lineage');
              if (genealogies[0]) setSelectedId(genealogies[0].assertion_id);
            }}
            className={`rounded px-3.5 py-1.5 font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'lineage'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {t('bb.tabLineage')} ({genealogies.length})
          </button>
        </div>
      </header>

      {loading ? (
        <div className="mt-8 h-96 rounded-md border border-hairline bg-linen/50 animate-pulse" />
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_0.9fr] items-stretch">
          {/* LEFT: Map OR Lineage View */}
          {activeTab === 'map' ? (
            <div className="rounded-md border border-hairline bg-[var(--map-ocean)] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between border-b border-hairline bg-surface px-4 py-2.5 text-xs text-ink-secondary">
                <span className="font-medium text-ink">
                  {t('bb.mapTitle')}
                </span>
                <span className="font-mono text-ink-muted">114.4°E – 116.8°E</span>
              </div>

              <div className="p-2 flex-1 flex items-center justify-center">
                <svg
                  viewBox="0 0 920 420"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Historical map of Bali and Lombok manuscript sites"
                >
                  {/* Subtle ocean graticule lines */}
                  {[114.5, 115.0, 115.5, 116.0, 116.5].map((lng) => {
                    const x = project(lng, -8.5).x;
                    return (
                      <line
                        key={lng}
                        x1={x}
                        y1={0}
                        x2={x}
                        y2={420}
                        stroke="var(--map-grid)"
                        strokeWidth={1}
                      />
                    );
                  })}
                  {[-8.2, -8.4, -8.6, -8.8].map((lat) => {
                    const y = project(115.5, lat).y;
                    return (
                      <line
                        key={lat}
                        x1={0}
                        y1={y}
                        x2={920}
                        y2={y}
                        stroke="var(--map-grid)"
                        strokeWidth={1}
                      />
                    );
                  })}

                  {/* Landmasses */}
                  <path
                    d={buildPath(BALI_COAST)}
                    fill="var(--map-land)"
                    stroke="var(--map-coast)"
                    strokeWidth={1.3}
                  />
                  <path
                    d={buildPath(NUSA_PENIDA_COAST)}
                    fill="var(--map-land)"
                    stroke="var(--map-coast)"
                    strokeWidth={1.1}
                  />
                  <path
                    d={buildPath(LOMBOK_COAST)}
                    fill="var(--map-land)"
                    stroke="var(--map-coast)"
                    strokeWidth={1.3}
                  />

                  {/* Subtle elevation contour rings around major volcanoes */}
                  {PEAKS.map((pk) => {
                    const p = project(pk.lng, pk.lat);
                    return (
                      <g key={pk.name}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={32}
                          fill="none"
                          stroke="var(--map-contour)"
                          strokeWidth={1}
                          strokeDasharray="2 3"
                        />
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={16}
                          fill="var(--map-peak-bg)"
                          stroke="var(--map-coast)"
                          strokeWidth={0.9}
                        />
                        <polygon
                          points={`${p.x},${p.y - 5} ${p.x - 4},${p.y + 3} ${p.x + 4},${p.y + 3}`}
                          fill="var(--svg-muted)"
                        />
                        <text
                          x={p.x}
                          y={p.y + 15}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill="var(--svg-muted)"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {pk.name.split(' (')[0]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Island & Strait labels */}
                  <text
                    x={project(115.83, -8.52).x}
                    y={project(115.83, -8.52).y}
                    textAnchor="middle"
                    fontSize="9"
                    fill="var(--map-strait)"
                    letterSpacing="2"
                  >
                    {locale === 'id' ? 'SELAT LOMBOK' : 'LOMBOK STRAIT'}
                  </text>

                  {/* Curved dynastic & migration arcs */}
                  {ROUTE_ARCS.map((arc) => {
                    const a = project(arc.from[0], arc.from[1]);
                    const b = project(arc.to[0], arc.to[1]);
                    const cx = (a.x + b.x) / 2;
                    const cy = (a.y + b.y) / 2 - 26;
                    return (
                      <path
                        key={arc.id}
                        d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                        fill="none"
                        stroke="var(--map-arc)"
                        strokeOpacity={0.44}
                        strokeWidth={1.4}
                        strokeDasharray="4 4"
                      />
                    );
                  })}

                  {/* Clickable manuscript toponym markers */}
                  {toponyms.map((tItem) => {
                    if (typeof tItem.lng !== 'number' || typeof tItem.lat !== 'number') return null;
                    const p = project(tItem.lng, tItem.lat);
                    const isSelected = selected?.assertion_id === tItem.assertion_id;
                    const fill =
                      tItem.verification_status === 'Scholar Verified'
                        ? 'var(--ll-sage-ink)'
                        : tItem.verification_status === 'Disputed'
                        ? 'var(--ll-garnet)'
                        : 'var(--ll-ochre)';
                    return (
                      <g
                        key={tItem.assertion_id}
                        className="cursor-pointer"
                        onClick={() => setSelectedId(tItem.assertion_id)}
                      >
                        {isSelected && (
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={13}
                            fill="var(--map-arc)"
                            fillOpacity={0.18}
                            stroke="var(--map-arc)"
                            strokeWidth={1.2}
                          />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSelected ? 6.5 : 5}
                          fill={fill}
                          stroke="var(--map-pin-ring)"
                          strokeWidth={1.8}
                        />
                        <text
                          x={p.x + 9}
                          y={p.y + 3}
                          fontSize="10"
                          fontWeight={isSelected ? '600' : '500'}
                          fill="var(--svg-text)"
                        >
                          {tItem.subject_entity.split(' (')[0]}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface px-4 py-2.5 text-[11px] text-ink-muted">
                <span>
                  {locale === 'id'
                    ? 'Pin hijau: Terverifikasi Pakar · Pin oker: Ekstraksi Otomatis'
                    : 'Green pin: Scholar Verified · Ochre pin: Automated Extraction'}
                </span>
                <span>
                  {locale === 'id'
                    ? 'Busur putus-putus: migrasi kronik & relasi kerajaan'
                    : 'Dashed arcs: chronicle migration & royal ties'}
                </span>
              </div>
            </div>
          ) : (
            /* Genealogical Lineage Graph View */
            <div className="rounded-md border border-hairline bg-surface p-5">
              <div className="border-b border-hairline pb-3 mb-4">
                <h2 className="font-display text-lg font-medium text-ink">
                  {t('bb.lineageTitle')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t('bb.lineageHint')}
                </p>
              </div>

              <div className="space-y-3">
                {genealogies.map((g) => {
                  const isSelected = selected?.assertion_id === g.assertion_id;
                  return (
                    <button
                      key={g.assertion_id}
                      type="button"
                      onClick={() => setSelectedId(g.assertion_id)}
                      className={`w-full rounded-md border p-4 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-lapis bg-lapis-soft/50'
                          : 'border-hairline bg-paper hover:bg-linen/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          {g.honorific_title && (
                            <span className="font-mono text-[11px] text-lapis-ink">
                              [{g.honorific_title}]
                            </span>
                          )}
                          <span className="font-medium text-ink">{g.subject_entity}</span>
                          <span className="font-mono text-xs text-ink-muted">
                            — {g.predicate.replace(/_/g, ' ')} →
                          </span>
                          <span className="font-medium text-ink">{g.object_entity}</span>
                        </div>
                        <span
                          className={`text-xs font-medium shrink-0 ${
                            g.verification_status === 'Scholar Verified'
                              ? 'text-sage-ink'
                              : g.verification_status === 'Disputed'
                              ? 'text-garnet'
                              : 'text-ochre'
                          }`}
                        >
                          {g.verification_status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-muted">
                        {g.work_title} · {g.shelfmark} folio {g.folio_label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* RIGHT: Citation & Verification Inspector */}
          <aside className="flex flex-col rounded-md border border-hairline bg-surface p-5">
            {selected ? (
              <>
                <div className="border-b border-hairline pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {selected.domain === 'TOPONYM' ? 'Historical Site' : 'Lineage Assertion'}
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
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {selected.predicate.replace(/_/g, ' ')} →{' '}
                    <span className="text-ink font-medium">{selected.object_entity}</span>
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

                <div className="mt-4 flex-1 space-y-3 text-xs">
                  <div>
                    <p className="text-ink-muted mb-1">{t('us.excerpt')}</p>
                    <p className="rounded bg-linen/70 p-3 italic leading-relaxed text-ink">
                      “{selected.excerpt}”
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 border-t border-hairline pt-3">
                    <div>
                      <dt className="text-ink-muted">Chronicle</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.work_title}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Folio</dt>
                      <dd className="mt-0.5 font-mono text-ink">
                        {selected.shelfmark} · {selected.folio_label}
                      </dd>
                    </div>
                    {selected.region && (
                      <div>
                        <dt className="text-ink-muted">Region</dt>
                        <dd className="mt-0.5 text-ink">{selected.region}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-ink-muted">Confidence</dt>
                      <dd className="mt-0.5 font-mono text-ink tabular-nums">
                        {Math.round(selected.confidence * 100)}%
                      </dd>
                    </div>
                  </dl>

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
                          void handleUpdateStatus(
                            selected.assertion_id,
                            selected.domain === 'TOPONYM' ? 'TOPONYM' : 'BABAD_GENEALOGY',
                            'Scholar Verified'
                          )
                        }
                        className="rounded bg-sage px-2 py-1.5 text-[11px] font-medium text-white hover:opacity-90 cursor-pointer"
                      >
                        {t('us.verify')}
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === selected.assertion_id}
                        onClick={() =>
                          void handleUpdateStatus(
                            selected.assertion_id,
                            selected.domain === 'TOPONYM' ? 'TOPONYM' : 'BABAD_GENEALOGY',
                            'Disputed'
                          )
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
                            selected.domain === 'TOPONYM' ? 'TOPONYM' : 'BABAD_GENEALOGY',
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
                    {t('bb.openFolio')}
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
                  ? 'Pilih situs atau asertasi silsilah.'
                  : 'Select a site or lineage assertion.'}
              </p>
            )}
          </aside>
        </div>
      )}

      {/* Below-the-fold Toponym Index Table */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-medium text-ink mb-4">
          {t('bb.siteLedger')} ({toponyms.length})
        </h2>
        <div className="overflow-x-auto rounded-md border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-paper text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Toponym</th>
                <th className="px-4 py-3 font-medium">Region</th>
                <th className="px-4 py-3 font-medium">Coordinates / OSM · GeoNames</th>
                <th className="px-4 py-3 font-medium">Chronicle &amp; Folio</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {toponyms.map((t) => (
                <tr
                  key={t.assertion_id}
                  onClick={() => {
                    setActiveTab('map');
                    setSelectedId(t.assertion_id);
                  }}
                  className={`cursor-pointer transition-colors ${
                    selected?.assertion_id === t.assertion_id
                      ? 'bg-lapis-soft/60'
                      : 'hover:bg-linen/50'
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-ink">{t.subject_entity}</td>
                  <td className="px-4 py-3 text-ink-secondary">{t.region ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-ink-secondary">
                    {t.reference_url && t.botanical_or_geo_id ? (
                      <a
                        href={t.reference_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-lapis-ink hover:underline"
                      >
                        {t.botanical_or_geo_id}
                      </a>
                    ) : (
                      t.botanical_or_geo_id ?? '—'
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-ink-secondary whitespace-nowrap">
                    {t.shelfmark} · {t.folio_label}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={
                        t.verification_status === 'Scholar Verified'
                          ? 'font-medium text-sage-ink'
                          : t.verification_status === 'Disputed'
                          ? 'font-medium text-garnet'
                          : 'font-medium text-ochre'
                      }
                    >
                      {t.verification_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
