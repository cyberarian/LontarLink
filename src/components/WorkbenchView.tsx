import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Save,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  FolioRecord,
  FolioVerificationStatus,
  KnowledgeAssertion,
  ManifestationRecord,
  WorkRecord,
  WorkSummary,
} from '../types/lontar';
import {
  foldDiacriticsAndSpelling,
  latinToAksaraBali,
  lookupGlossaryTerm,
  type GlossaryEntry,
} from '../lib/transliterate';
import { PalmLeafViewer } from './PalmLeafViewer';
import { useI18n } from '../lib/i18n';

interface WorkbenchViewProps {
  selectedWorkId: string;
  initialFolioLabel?: string;
  openByoPdfOnMount?: boolean;
  onByoPdfHandled?: () => void;
  onSelectWork: (workId: string) => void;
  onDataChanged: () => void;
}

type ScriptMode = 'diplomatic' | 'ascii' | 'aksara' | 'parallel';

interface LocalPdfPage {
  pageNum: number;
  text: string;
}

export function WorkbenchView({
  selectedWorkId,
  initialFolioLabel,
  openByoPdfOnMount,
  onByoPdfHandled,
  onSelectWork,
  onDataChanged,
}: WorkbenchViewProps) {
  const { locale, t } = useI18n();
  const [allWorks, setAllWorks] = useState<WorkSummary[]>([]);
  const [work, setWork] = useState<WorkRecord | null>(null);
  const [manifestations, setManifestations] = useState<ManifestationRecord[]>([]);
  const [folios, setFolios] = useState<FolioRecord[]>([]);
  const [assertions, setAssertions] = useState<KnowledgeAssertion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeFolioId, setActiveFolioId] = useState<string | null>(null);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(0);
  const [scriptMode, setScriptMode] = useState<ScriptMode>('diplomatic');
  const [activeGlossary, setActiveGlossary] = useState<GlossaryEntry | null>(null);

  // Sakral / Tenget acknowledgement gate per work
  const [acknowledgedSacred, setAcknowledgedSacred] = useState<Record<string, boolean>>({});

  // Inline OCR editing & verification state
  const [editingOcr, setEditingOcr] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftStatus, setDraftStatus] = useState<FolioVerificationStatus>('UNVERIFIED');
  const [reviewerName, setReviewerName] = useState('Community Philologist');
  const [savingFolio, setSavingFolio] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Gemini structured extraction state
  const [extracting, setExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // BYO-PDF Client-Side Loader (FR-3.4 — processed 100% in browser via pdfjs-dist)
  const [byoPdfOpen, setByoPdfOpen] = useState(false);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<LocalPdfPage[]>([]);
  const [activePdfPage, setActivePdfPage] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (openByoPdfOnMount) {
      setByoPdfOpen(true);
      onByoPdfHandled?.();
    }
  }, [openByoPdfOnMount, onByoPdfHandled]);

  // Fetch list of works for switcher
  useEffect(() => {
    fetch('/api/search')
      .then((r) => r.json())
      .then((d) => setAllWorks(d.results ?? []))
      .catch(() => {});
  }, []);

  // Fetch selected work detail
  const loadWork = async (id: string) => {
    setLoading(true);
    setError(null);
    setEditingOcr(false);
    setExtractNotice(null);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/works/${id}`);
      if (!res.ok) throw new Error('Unable to load manuscript work');
      const data = await res.json();
      setWork(data.work);
      setManifestations(data.manifestations ?? []);
      setFolios(data.folios ?? []);
      setAssertions(data.assertions ?? []);

      const nextFolio =
        (initialFolioLabel
          ? (data.folios as FolioRecord[]).find((f) => f.folio_label === initialFolioLabel)
          : null) ?? (data.folios?.[0] as FolioRecord | undefined);
      setActiveFolioId(nextFolio?.folio_id ?? null);
      setActiveLineIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workbench');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWork(selectedWorkId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWorkId, initialFolioLabel]);

  const activeFolio = folios.find((f) => f.folio_id === activeFolioId) ?? folios[0] ?? null;
  const primaryScanManifest =
    manifestations.find((m) => m.asset_type === 'IIIF_SCAN') ?? manifestations[0] ?? null;
  const hksManifest = manifestations.find((m) => m.institution === 'ANU') ?? null;

  const folioAssertions = activeFolio
    ? assertions.filter((a) => a.folio_id === activeFolio.folio_id)
    : [];

  const isRestrictedAndLocked =
    work?.sensitivity_flag === 'Restricted Ritual Text' && !acknowledgedSacred[work.work_id];

  const startOcrEdit = () => {
    if (!activeFolio) return;
    setDraftText(activeFolio.raw_latin_text);
    setDraftStatus(activeFolio.verification_status);
    setReviewerName(activeFolio.verified_by ?? 'Community Philologist');
    setEditingOcr(true);
    setSaveMessage(null);
  };

  const handleSaveFolio = async () => {
    if (!activeFolio) return;
    setSavingFolio(true);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/folios/${activeFolio.folio_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raw_latin_text: draftText,
          verification_status: draftStatus,
          verified_by: reviewerName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save folio changes');
      setFolios((prev) =>
        prev.map((f) => (f.folio_id === activeFolio.folio_id ? data.folio : f))
      );
      setEditingOcr(false);
      setSaveMessage('Transcription and verification status saved.');
      onDataChanged();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingFolio(false);
    }
  };

  const handleExtractFromFolio = async () => {
    if (!activeFolio || !work) return;
    setExtracting(true);
    setExtractNotice(null);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folio_id: activeFolio.folio_id,
          domain: work.genre === 'Usada' ? 'USADA_REMEDY' : 'BABAD_GENEALOGY',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractNotice({
          type: 'error',
          message: data.error || 'Structured extraction failed',
        });
        return;
      }
      const added = (data.extracted ?? []) as KnowledgeAssertion[];
      setAssertions((prev) => [...added, ...prev]);
      setExtractNotice({
        type: 'success',
        message: `Extracted ${added.length} new assertion${
          added.length === 1 ? '' : 's'
        } tagged Automated Extraction. Review and verify in Usada/Babad explorers.`,
      });
      onDataChanged();
    } catch (err) {
      setExtractNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Extraction request error',
      });
    } finally {
      setExtracting(false);
    }
  };

  // Client-side PDF parsing (100% browser memory, zero server upload)
  const handlePdfFile = async (file: File) => {
    setPdfLoading(true);
    setPdfError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

      const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const maxPages = Math.min(doc.numPages, 25);
      const parsedPages: LocalPdfPage[] = [];

      for (let i = 1; i <= maxPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        parsedPages.push({
          pageNum: i,
          text: text || '(No embedded text layer found on this scanned PDF page.)',
        });
      }

      setPdfFileName(file.name);
      setPdfPages(parsedPages);
      setActivePdfPage(0);
    } catch {
      setPdfError(
        'Could not parse this PDF locally in the browser. Please verify it is a valid, unencrypted PDF file.'
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const renderInteractiveTextLine = (line: string, idx: number) => {
    const tokens = line.split(/(\s+|[,.;:()]+)/);
    return (
      <div
        key={idx}
        onClick={() => setActiveLineIndex(idx)}
        className={`flex gap-3 rounded px-2.5 py-2 transition-colors cursor-pointer ${
          activeLineIndex === idx ? 'bg-lapis-soft' : 'hover:bg-linen/70'
        }`}
      >
        <span className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums select-none w-5 shrink-0">
          {idx + 1}
        </span>
        <p className="flex-1 text-[15px] leading-relaxed text-ink">
          {tokens.map((tok, tIdx) => {
            if (/^[\s,.;:()]+$/.test(tok) || !tok) {
              return <span key={tIdx}>{tok}</span>;
            }
            const entry = lookupGlossaryTerm(tok);
            if (entry) {
              return (
                <button
                  key={tIdx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveGlossary(entry);
                  }}
                  title={`${entry.term}: ${entry.definition}`}
                  className="glossary-term inline font-inherit text-inherit px-0.5 rounded-xs"
                >
                  {tok}
                </button>
              );
            }
            return <span key={tIdx}>{tok}</span>;
          })}
        </p>
      </div>
    );
  };

  if (loading && !work) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-12">
        <div className="h-[520px] rounded-md border border-hairline bg-linen/50 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      {/* Top Workbench Header & Manuscript Selector */}
      <div className="flex flex-col gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-ink-muted mb-1">
            {t('wb.kicker')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-medium tracking-tight text-ink">
              {work?.canonical_title ?? 'Manuscript Workbench'}
            </h1>
            <select
              aria-label="Switch manuscript work"
              value={selectedWorkId}
              onChange={(e) => onSelectWork(e.target.value)}
              className="min-h-[38px] rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary focus:border-lapis focus:outline-none"
            >
              {allWorks.map((w) => (
                <option key={w.work_id} value={w.work_id}>
                  {w.canonical_title} ({w.genre})
                </option>
              ))}
            </select>
            {work?.sensitivity_flag === 'Restricted Ritual Text' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-garnet">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Restricted Ritual Text (Sakral / Tenget)
              </span>
            )}
          </div>

          {work && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
              <span>{work.origin_location}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono uppercase">{work.language}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {work.saka_year ? `Śaka ${work.saka_year}` : work.common_era_approx}
              </span>
              {primaryScanManifest && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={primaryScanManifest.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={primaryScanManifest.link_note}
                    className="font-mono text-lapis-ink hover:underline inline-flex items-center gap-1"
                  >
                    {primaryScanManifest.institution} {primaryScanManifest.shelfmark}
                    {primaryScanManifest.link_status === 'VERIFIED_PORTAL' ? ' (Portal)' : ''}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </>
              )}
              {hksManifest && (
                <>
                  <span aria-hidden="true">↔</span>
                  <a
                    href={hksManifest.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={hksManifest.link_note}
                    className="font-mono text-ochre hover:underline inline-flex items-center gap-1"
                  >
                    {hksManifest.shelfmark} (
                    {hksManifest.link_status === 'VERIFIED_HANDLE' ? 'Handle · Research Only' : 'Portal · Research Only'})
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </>
              )}
            </div>
          )}
        </div>

        {/* Folio switcher & BYO-PDF button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-linen p-1">
            {folios.map((f) => (
              <button
                key={f.folio_id}
                type="button"
                onClick={() => {
                  setActiveFolioId(f.folio_id);
                  setEditingOcr(false);
                  setActiveLineIndex(0);
                  setSaveMessage(null);
                }}
                className={`rounded px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer ${
                  activeFolio?.folio_id === f.folio_id
                    ? 'bg-surface font-medium text-ink shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {f.folio_label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setByoPdfOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              byoPdfOpen || pdfPages.length > 0
                ? 'border-lapis bg-lapis-soft text-lapis-ink'
                : 'border-hairline-strong bg-surface text-ink hover:bg-linen'
            }`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {pdfFileName ? `Local PDF (${pdfPages.length}p)` : t('wb.loadPdf')}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-md border border-garnet/30 bg-garnet-soft p-4 text-sm text-garnet">
          {error}
        </div>
      )}

      {/* Optional Client-Side BYO-PDF Workspace Banner */}
      {byoPdfOpen && (
        <section className="mt-5 rounded-md border border-hairline bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-base font-medium text-ink">
                {t('wb.byoTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {t('wb.byoDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setByoPdfOpen(false)}
              aria-label="Close BYO-PDF loader"
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePdfFile(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={pdfLoading}
              className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-lapis cursor-pointer disabled:opacity-60"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {pdfLoading
                ? locale === 'id'
                  ? 'Memproses PDF lokal...'
                  : 'Parsing PDF locally...'
                : t('wb.choosePdf')}
            </button>

            {hksManifest && (
              <a
                href={hksManifest.source_url}
                target="_blank"
                rel="noopener noreferrer"
                title={hksManifest.link_note}
                className="text-xs text-lapis-ink hover:underline inline-flex items-center gap-1"
              >
                {hksManifest.link_status === 'VERIFIED_HANDLE'
                  ? `Open ${hksManifest.shelfmark} at ANU Handle`
                  : 'Open ANU Open Research Portal'}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}

            {pdfFileName && (
              <button
                type="button"
                onClick={() => {
                  setPdfFileName(null);
                  setPdfPages([]);
                  setActivePdfPage(0);
                }}
                className="text-xs text-garnet hover:underline cursor-pointer"
              >
                Unload {pdfFileName}
              </button>
            )}
          </div>

          {pdfError && <p className="mt-3 text-xs text-garnet">{pdfError}</p>}

          {pdfPages.length > 0 && (
            <div className="mt-4 rounded border border-hairline bg-paper p-4">
              <div className="flex items-center justify-between border-b border-hairline pb-2 text-xs">
                <span className="font-mono text-ink">
                  {pdfFileName} · Page {pdfPages[activePdfPage]?.pageNum} of {pdfPages.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activePdfPage === 0}
                    onClick={() => setActivePdfPage((p) => Math.max(0, p - 1))}
                    className="rounded border border-hairline-strong px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={activePdfPage >= pdfPages.length - 1}
                    onClick={() =>
                      setActivePdfPage((p) => Math.min(pdfPages.length - 1, p + 1))
                    }
                    className="rounded border border-hairline-strong px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
              <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-secondary">
                {pdfPages[activePdfPage]?.text}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Contextualized Advisory Banner */}
      {work?.sensitivity_flag === 'Contextualized' && (
        <div className="mt-5 rounded-md border border-ochre/30 bg-ochre-soft px-4 py-3 text-xs text-ochre">
          <span className="font-medium">Cultural Context Note:</span> {work.custodian_note}{' '}
          <span className="text-ink-muted">({work.vetted_by})</span>
        </div>
      )}

      {/* Sakral / Tenget Cultural Gate */}
      {isRestrictedAndLocked && work ? (
        <section className="mt-8 rounded-md border border-hairline bg-surface p-10 text-center max-w-2xl mx-auto">
          <ShieldAlert className="mx-auto h-7 w-7 text-garnet" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-medium text-ink">
            {t('wb.sacredTitle')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {work.canonical_title} is flagged as a{' '}
            <span className="font-medium text-ink">Restricted Ritual Text</span> (<em>Sakral /
            Tenget</em>). {work.custodian_note}
          </p>
          <p className="mt-3 text-xs text-ink-muted">Vetted by {work.vetted_by}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                setAcknowledgedSacred((prev) => ({ ...prev, [work.work_id]: true }))
              }
              className="rounded-md bg-ink px-5 py-2.5 text-xs font-medium text-paper hover:bg-lapis hover:text-white transition-colors cursor-pointer"
            >
              {t('wb.sacredAck')}
            </button>
          </div>
        </section>
      ) : (
        /* Main Split-Screen Leaf-to-Latin Workbench */
        activeFolio &&
        work && (
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.08fr_0.92fr] items-stretch">
            {/* LEFT PANE: IIIF Deep-Zoom Palm-Leaf Canvas */}
            <div className="flex flex-col min-w-0">
              <PalmLeafViewer
                folioLabel={activeFolio.folio_label}
                shelfmark={primaryScanManifest?.shelfmark ?? 'Or.'}
                institution={primaryScanManifest?.institution ?? 'UBL'}
                iiifManifestUrl={primaryScanManifest?.iiif_manifest_url ?? null}
                iiifCanvasId={activeFolio.iiif_canvas_id}
                rawLatinText={activeFolio.raw_latin_text}
                activeLineIndex={activeLineIndex}
                onSelectLine={(idx) => setActiveLineIndex(idx)}
              />

              {/* Provenance Footer Strip beneath canvas */}
              {primaryScanManifest && (
                <div className="mt-3 rounded-md border border-hairline bg-surface px-4 py-3 text-xs text-ink-secondary">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong className="font-medium text-ink">{t('wb.origin')}</strong>{' '}
                      {primaryScanManifest.origin_griya}
                    </span>
                    <span>
                      <strong className="font-medium text-ink">{t('wb.custodian')}</strong>{' '}
                      {primaryScanManifest.typist_checker}
                    </span>
                  </div>
                  <p className="mt-1 text-ink-muted">{primaryScanManifest.acquisition_history}</p>
                </div>
              )}
            </div>

            {/* RIGHT PANE: Synchronized Transcription, Script Toggle & Glossary */}
            <div className="flex flex-col rounded-md border border-hairline bg-surface min-w-0">
              {/* Script Toggle Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3">
                <div
                  role="tablist"
                  aria-label="Transcription script mode"
                  className="inline-flex items-center rounded-md border border-hairline bg-linen p-0.5 text-xs"
                >
                  {(
                    [
                      ['diplomatic', t('wb.tabDiplomatic')],
                      ['ascii', t('wb.tabAscii')],
                      ['aksara', t('wb.tabAksara')],
                      ['parallel', t('wb.tabParallel')],
                    ] as Array<[ScriptMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={scriptMode === mode}
                      onClick={() => setScriptMode(mode)}
                      className={`rounded px-2.5 py-1 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        scriptMode === mode
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleExtractFromFolio()}
                    disabled={extracting}
                    className="inline-flex items-center gap-1.5 rounded-md border border-lapis/30 bg-lapis-soft px-2.5 py-1.5 text-xs font-medium text-lapis-ink hover:bg-lapis hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                    title="Extract Usada/Babad knowledge triplets via server-side Gemini API"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {extracting
                      ? locale === 'id'
                        ? 'Mengekstrak...'
                        : 'Extracting...'
                      : t('wb.extract')}
                  </button>
                  <button
                    type="button"
                    onClick={startOcrEdit}
                    className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-linen transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('wb.edit')}
                  </button>
                </div>
              </div>

              {/* Verification Status Line */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-paper px-4 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  {activeFolio.verification_status === 'SCHOLAR_VERIFIED' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-sage-ink" aria-hidden="true" />
                      <span className="font-medium text-sage-ink">Scholar Verified</span>
                    </>
                  ) : activeFolio.verification_status === 'DISPUTED' ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-garnet" aria-hidden="true" />
                      <span className="font-medium text-garnet">Disputed Reading</span>
                    </>
                  ) : (
                    <span className="font-medium text-ochre">Unverified Draft</span>
                  )}
                  {activeFolio.verified_by && (
                    <span className="text-ink-muted">· {activeFolio.verified_by}</span>
                  )}
                </span>
                <span className="text-ink-muted">
                  {t('wb.glossaryHint')}
                </span>
              </div>

              {/* Extraction / Save Notices */}
              {extractNotice && (
                <div
                  className={`mx-4 mt-3 rounded border px-3 py-2 text-xs ${
                    extractNotice.type === 'success'
                      ? 'border-sage/30 bg-sage-soft text-sage-ink'
                      : 'border-garnet/30 bg-garnet-soft text-garnet'
                  }`}
                >
                  {extractNotice.message}
                </div>
              )}
              {saveMessage && (
                <div className="mx-4 mt-3 rounded border border-sage/30 bg-sage-soft px-3 py-2 text-xs text-sage-ink">
                  {saveMessage}
                </div>
              )}

              {/* Body: Either Inline OCR Editor or Rendered Transcription */}
              <div className="flex-1 p-4 space-y-2 overflow-y-auto">
                {editingOcr ? (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="ocr-textarea" className="block text-xs font-medium text-ink">
                        Diplomatic Transcription (Folio {activeFolio.folio_label})
                      </label>
                      <textarea
                        id="ocr-textarea"
                        rows={7}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-hairline-strong bg-paper p-3 font-mono text-xs leading-relaxed text-ink focus:border-lapis focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium text-ink">
                        Verification Status
                        <select
                          value={draftStatus}
                          onChange={(e) =>
                            setDraftStatus(e.target.value as FolioVerificationStatus)
                          }
                          className="mt-1 w-full rounded-md border border-hairline-strong bg-paper px-2.5 py-2 text-xs text-ink"
                        >
                          <option value="UNVERIFIED">Unverified Draft</option>
                          <option value="SCHOLAR_VERIFIED">Scholar Verified</option>
                          <option value="DISPUTED">Disputed Reading</option>
                        </select>
                      </label>
                      <label className="text-xs font-medium text-ink">
                        Contributor Attribution
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          className="mt-1 w-full rounded-md border border-hairline-strong bg-paper px-2.5 py-2 text-xs text-ink"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingOcr(false)}
                        className="rounded-md border border-hairline-strong px-3.5 py-2 text-xs font-medium text-ink hover:bg-linen cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingFolio}
                        onClick={() => void handleSaveFolio()}
                        className="inline-flex items-center gap-1.5 rounded-md bg-lapis px-3.5 py-2 text-xs font-medium text-white hover:bg-lapis-hover cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        {savingFolio
                          ? locale === 'id'
                            ? 'Menyimpan...'
                            : 'Saving...'
                          : t('wb.saveRevision')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {scriptMode === 'diplomatic' &&
                      activeFolio.raw_latin_text
                        .split('\n')
                        .filter((l) => l.trim())
                        .map((line, idx) => renderInteractiveTextLine(line, idx))}

                    {scriptMode === 'ascii' &&
                      activeFolio.raw_latin_text
                        .split('\n')
                        .filter((l) => l.trim())
                        .map((line, idx) => (
                          <div
                            key={idx}
                            onClick={() => setActiveLineIndex(idx)}
                            className={`flex gap-3 rounded px-2.5 py-2 font-mono text-xs leading-relaxed cursor-pointer ${
                              activeLineIndex === idx ? 'bg-lapis-soft' : 'hover:bg-linen/70'
                            }`}
                          >
                            <span className="text-ink-muted tabular-nums w-5 shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-ink">
                              {foldDiacriticsAndSpelling(line).folded}
                            </span>
                          </div>
                        ))}

                    {scriptMode === 'aksara' &&
                      activeFolio.raw_latin_text
                        .split('\n')
                        .filter((l) => l.trim())
                        .map((line, idx) => (
                          <div
                            key={idx}
                            onClick={() => setActiveLineIndex(idx)}
                            className={`flex gap-3 rounded px-2.5 py-2 cursor-pointer ${
                              activeLineIndex === idx ? 'bg-lapis-soft' : 'hover:bg-linen/70'
                            }`}
                          >
                            <span className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums w-5 shrink-0">
                              {idx + 1}
                            </span>
                            <p className="font-balinese text-xl text-ink">
                              {latinToAksaraBali(line)}
                            </p>
                          </div>
                        ))}

                    {scriptMode === 'parallel' &&
                      activeFolio.raw_latin_text
                        .split('\n')
                        .filter((l) => l.trim())
                        .map((line, idx) => (
                          <div
                            key={idx}
                            onClick={() => setActiveLineIndex(idx)}
                            className={`rounded border-b border-hairline/70 px-2.5 py-3 cursor-pointer ${
                              activeLineIndex === idx ? 'bg-lapis-soft' : 'hover:bg-linen/60'
                            }`}
                          >
                            <p className="font-balinese text-lg text-ink">
                              {latinToAksaraBali(line)}
                            </p>
                            <p className="mt-1 text-sm text-ink-secondary">{line}</p>
                          </div>
                        ))}
                  </>
                )}

                {/* Active Glossary Popover Card */}
                {activeGlossary && (
                  <div className="mt-4 rounded-md border border-lapis/25 bg-lapis-soft/60 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-display text-sm font-medium text-ink">
                          {activeGlossary.term}
                        </span>{' '}
                        <span className="font-balinese text-base text-lapis-ink ml-1">
                          {activeGlossary.script}
                        </span>
                        <span className="ml-2 text-ink-muted">
                          {activeGlossary.language} · {activeGlossary.partOfSpeech}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveGlossary(null)}
                        aria-label="Close glossary note"
                        className="text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-ink">{activeGlossary.definition}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      Lexical reference: {activeGlossary.source}
                    </p>
                  </div>
                )}
              </div>

              {/* Linked Assertions on this Folio */}
              <div className="border-t border-hairline bg-paper px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  {t('wb.assertionsHeading')} {activeFolio.folio_label} ({folioAssertions.length})
                </p>
                {folioAssertions.length === 0 ? (
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {t('wb.noAssertions')}
                  </p>
                ) : (
                  <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                    {folioAssertions.map((a) => (
                      <div
                        key={a.assertion_id}
                        className="flex flex-col gap-0.5 border-b border-hairline/60 pb-2 text-xs last:border-b-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-ink font-medium truncate">
                            {a.subject_entity}{' '}
                            <span className="font-normal text-ink-muted">→ {a.predicate} →</span>{' '}
                            {a.object_entity}
                          </span>
                          <span
                            className={`shrink-0 font-medium ${
                              a.verification_status === 'Scholar Verified'
                                ? 'text-sage-ink'
                                : a.verification_status === 'Disputed'
                                ? 'text-garnet'
                                : 'text-ochre'
                            }`}
                          >
                            {a.verification_status}
                          </span>
                        </div>
                        {a.botanical_or_geo_id && (
                          a.reference_url ? (
                            <a
                              href={a.reference_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[11px] text-lapis-ink hover:underline"
                            >
                              {a.botanical_or_geo_id}
                            </a>
                          ) : (
                            <span className="font-mono text-[11px] text-ink-muted">
                              {a.botanical_or_geo_id}
                            </span>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
