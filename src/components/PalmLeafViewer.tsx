import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  RotateCw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { latinToAksaraBali } from '../lib/transliterate';

interface PalmLeafViewerProps {
  folioLabel: string;
  shelfmark: string;
  institution: string;
  iiifManifestUrl: string | null;
  iiifCanvasId: string;
  rawLatinText: string;
  activeLineIndex: number | null;
  onSelectLine: (index: number) => void;
}

export function PalmLeafViewer({
  folioLabel,
  shelfmark,
  institution,
  iiifManifestUrl,
  iiifCanvasId,
  rawLatinText,
  activeLineIndex,
  onSelectLine,
}: PalmLeafViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Paleographic image enhancement filters (FR-3.1)
  const [showFilters, setShowFilters] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(112);
  const [invert, setInvert] = useState(false);
  const [rakingSepia, setRakingSepia] = useState(18);

  // Live IIIF manifest inspector state
  const [iiifStatus, setIiifStatus] = useState<{
    loading: boolean;
    message: string | null;
    label?: string;
    canvasCount?: number;
  }>({ loading: false, message: null });

  const lines = rawLatinText.split('\n').filter((l) => l.trim().length > 0);
  const balineseLines = lines.map((line) => latinToAksaraBali(line));

  // Reset pan/zoom when folio changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setIiifStatus({ loading: false, message: null });
  }, [folioLabel, shelfmark]);

  // Render high-resolution procedural Borassus flabellifer palm-leaf canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1280;
    const height = 420;
    canvas.width = width;
    canvas.height = height;

    // Dark archival mat background
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(0, 0, width, height);

    // Subtle mat drop shadow around leaf
    const leafX = 48;
    const leafY = 66;
    const leafW = width - 96;
    const leafH = height - 132;
    const radius = 14;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;

    // Rounded lontar leaf silhouette
    ctx.beginPath();
    ctx.roundRect(leafX, leafY, leafW, leafH, radius);
    const leafGrad = ctx.createLinearGradient(leafX, leafY, leafX, leafY + leafH);
    leafGrad.addColorStop(0, '#C7AC7B');
    leafGrad.addColorStop(0.16, '#D8BF90');
    leafGrad.addColorStop(0.52, '#DEC79A');
    leafGrad.addColorStop(0.84, '#CEB280');
    leafGrad.addColorStop(1, '#AE9263');
    ctx.fillStyle = leafGrad;
    ctx.fill();
    ctx.restore();

    // Clip to palm leaf for grain, stains, guidelines, holes, and incised script
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(leafX, leafY, leafW, leafH, radius);
    ctx.clip();

    // Horizontal vascular palm fiber striations (deterministic pseudo-random seed)
    let seed = folioLabel.charCodeAt(0) * 137 + shelfmark.length * 41;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = leafY; y < leafY + leafH; y += 2) {
      const alpha = 0.04 + rand() * 0.07;
      ctx.fillStyle = rand() > 0.5 ? `rgba(110, 79, 38, ${alpha})` : `rgba(255, 244, 214, ${alpha * 0.7})`;
      ctx.fillRect(leafX, y, leafW, 1 + (rand() > 0.75 ? 1 : 0));
    }

    // Subtle organic aging patina patches
    for (let p = 0; p < 16; p++) {
      const px = leafX + rand() * leafW;
      const py = leafY + rand() * leafH;
      const pr = 40 + rand() * 110;
      const patch = ctx.createRadialGradient(px, py, 2, px, py, pr);
      patch.addColorStop(0, `rgba(122, 86, 40, ${0.05 + rand() * 0.07})`);
      patch.addColorStop(1, 'rgba(122, 86, 40, 0)');
      ctx.fillStyle = patch;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }

    // Faint red-brown painted/lacquered margin edge bevel (traditional prada / vermilion edge wear)
    ctx.strokeStyle = 'rgba(120, 62, 32, 0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(leafX + 2, leafY + 2, leafW - 4, leafH - 4);

    // Three traditional Balinese lontar string-binding holes (left margin, center, right margin)
    const holes = [
      { cx: leafX + 190, cy: leafY + leafH / 2, r: 15 },
      { cx: leafX + leafW / 2, cy: leafY + leafH / 2, r: 19 },
      { cx: leafX + leafW - 190, cy: leafY + leafH / 2, r: 15 },
    ];

    // Inner incised double framing margin lines
    ctx.strokeStyle = 'rgba(92, 66, 36, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(leafX + 36, leafY + 24, leafW - 72, leafH - 48);

    // Faint horizontal ruling guidelines for incised script
    const lineAreaTop = leafY + 54;
    const lineSpacing = Math.min(54, Math.max(38, (leafH - 96) / Math.max(lines.length, 3)));

    // Render active line highlight band
    if (activeLineIndex !== null && activeLineIndex >= 0 && activeLineIndex < lines.length) {
      const hy = lineAreaTop + activeLineIndex * lineSpacing - 14;
      ctx.fillStyle = 'rgba(30, 58, 95, 0.14)';
      ctx.fillRect(leafX + 42, hy, leafW - 84, lineSpacing - 4);
      ctx.strokeStyle = 'rgba(30, 58, 95, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(leafX + 42, hy, leafW - 84, lineSpacing - 4);
    }

    // Incised Aksara Bali text (with faint highlight bevel below + soot-darkened groove)
    ctx.textBaseline = 'middle';
    ctx.font = '500 22px "Noto Sans Balinese", serif';

    balineseLines.forEach((bLine, idx) => {
      const ty = lineAreaTop + idx * lineSpacing + 14;

      // Subtle guide rule
      ctx.beginPath();
      ctx.moveTo(leafX + 48, ty - 14);
      ctx.lineTo(leafX + leafW - 48, ty - 14);
      ctx.strokeStyle = 'rgba(92, 66, 36, 0.12)';
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Split text around center hole cleanly so script flows around binding cord hole!
      const words = bLine.split(' ');
      const mid = Math.ceil(words.length / 2);
      const leftText = words.slice(0, mid).join(' ');
      const rightText = words.slice(mid).join(' ');

      const maxLeftW = leafW / 2 - 96;
      const maxRightW = leafW / 2 - 96;

      // Embossed groove highlight (raking light bottom ridge)
      ctx.fillStyle = 'rgba(255, 248, 226, 0.55)';
      ctx.fillText(leftText, leafX + 54, ty + 1, maxLeftW);
      ctx.fillText(rightText, leafX + leafW / 2 + 40, ty + 1, maxRightW);

      // Kemiri-soot rubbed incised groove
      ctx.fillStyle = activeLineIndex === idx ? '#101E30' : '#2C2117';
      ctx.fillText(leftText, leafX + 54, ty, maxLeftW);
      ctx.fillText(rightText, leafX + leafW / 2 + 40, ty, maxRightW);

      // Subtle line number tick in left margin
      ctx.save();
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(72, 50, 26, 0.6)';
      ctx.fillText(`${idx + 1}`, leafX + 18, ty);
      ctx.restore();
    });

    // Folio leaf number marker in far-left margin (traditional Balinese leaf label)
    ctx.save();
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(62, 42, 22, 0.78)';
    ctx.fillText(folioLabel, leafX + leafW - 58, leafY + leafH - 22);
    ctx.restore();

    // Draw binding holes on top
    for (const h of holes) {
      // Faint outer wear ring
      ctx.beginPath();
      ctx.arc(h.cx, h.cy, h.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(92, 62, 28, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Punched hole showing dark mat underneath
      ctx.beginPath();
      ctx.arc(h.cx, h.cy, h.r, 0, Math.PI * 2);
      const holeGrad = ctx.createRadialGradient(h.cx - 3, h.cy - 3, 2, h.cx, h.cy, h.r);
      holeGrad.addColorStop(0, '#0F0D0B');
      holeGrad.addColorStop(0.82, '#1F1B17');
      holeGrad.addColorStop(1, '#4C361D');
      ctx.fillStyle = holeGrad;
      ctx.fill();
    }

    ctx.restore();

    // Quiet archival caption painted into mat margin
    ctx.font = '400 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(220, 214, 204, 0.65)';
    ctx.fillText(
      `${institution} ${shelfmark}  ·  Leaf ${folioLabel}  ·  IIIF Canvas Preview (Synthetic Aksara Bali Facsimile)`,
      50,
      height - 26
    );
  }, [folioLabel, shelfmark, institution, rawLatinText, activeLineIndex, lines.length, balineseLines]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    setZoom((z) => Math.max(0.7, Math.min(3.5, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
  };

  const handleProbeManifest = async () => {
    if (!iiifManifestUrl) return;
    setIiifStatus({ loading: true, message: null });
    try {
      const res = await fetch(`/api/iiif/proxy?url=${encodeURIComponent(iiifManifestUrl)}`);
      const data = await res.json();
      if (!res.ok) {
        setIiifStatus({
          loading: false,
          message: data.error || 'Repository manifest endpoint unreachable.',
        });
        return;
      }
      const label =
        typeof data.label === 'string'
          ? data.label
          : Array.isArray(data.label?.en)
          ? data.label.en[0]
          : shelfmark;
      const canvasCount =
        data.sequences?.[0]?.canvases?.length ?? data.items?.length ?? 0;
      setIiifStatus({
        loading: false,
        label,
        canvasCount,
        message: `Live IIIF manifest resolved: "${label}" (${canvasCount} canvases).`,
      });
    } catch {
      setIiifStatus({
        loading: false,
        message: 'Could not reach external IIIF server right now. Using local facsimile canvas.',
      });
    }
  };

  const filterCss = `brightness(${brightness}%) contrast(${contrast}%) sepia(${rakingSepia}%) ${
    invert ? 'invert(1)' : ''
  }`;

  return (
    <div className="flex h-full flex-col rounded-md border border-hairline bg-[#1E1B18] overflow-hidden">
      {/* Viewer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#171513] px-3.5 py-2 text-xs text-stone-200">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono font-medium text-stone-100 whitespace-nowrap">
            {shelfmark} · {folioLabel}
          </span>
          <span className="text-stone-400 hidden sm:inline">·</span>
          <span className="font-mono text-stone-300 tabular-nums hidden sm:inline">
            {Math.round(zoom * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
            aria-label="Zoom out"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-stone-200 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
            aria-label="Zoom in"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-stone-200 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 180) % 360)}
            aria-label="Rotate 180 degrees"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-stone-200 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset zoom and position"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-stone-200 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`ml-1 inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showFilters ? 'bg-lapis text-white' : 'bg-white/10 text-stone-100 hover:bg-white/20'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            Optics
          </button>
        </div>
      </div>

      {/* Expandable Paleographic Filter Bar */}
      {showFilters && (
        <div className="grid grid-cols-2 gap-4 border-b border-white/10 bg-[#23201C] px-4 py-3 text-xs text-stone-300 sm:grid-cols-4">
          <label className="space-y-1">
            <span className="flex justify-between">
              <span>Brightness</span>
              <span className="font-mono tabular-nums">{brightness}%</span>
            </span>
            <input
              type="range"
              min={50}
              max={180}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>
          <label className="space-y-1">
            <span className="flex justify-between">
              <span>Contrast</span>
              <span className="font-mono tabular-nums">{contrast}%</span>
            </span>
            <input
              type="range"
              min={60}
              max={240}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>
          <label className="space-y-1">
            <span className="flex justify-between">
              <span>Raking Sepia</span>
              <span className="font-mono tabular-nums">{rakingSepia}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={rakingSepia}
              onChange={(e) => setRakingSepia(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>
          <div className="flex items-end justify-between gap-2">
            <button
              type="button"
              onClick={() => setInvert((v) => !v)}
              className={`flex-1 rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                invert ? 'bg-stone-100 text-stone-900' : 'border border-white/20 text-stone-200 hover:bg-white/10'
              }`}
            >
              {invert ? 'Inverted' : 'Invert Ink'}
            </button>
            <button
              type="button"
              onClick={() => {
                setBrightness(100);
                setContrast(112);
                setRakingSepia(18);
                setInvert(false);
              }}
              className="text-xs text-stone-400 hover:text-stone-100 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {/* Interactive Deep-Zoom Canvas Stage */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative flex min-h-[290px] flex-1 items-center justify-center overflow-hidden select-none p-2 ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
            transformOrigin: 'center center',
            filter: filterCss,
          }}
          className="w-full max-w-[1050px] transition-transform duration-75"
        >
          <canvas
            ref={canvasRef}
            className="block h-auto w-full rounded"
            aria-label={`Palm leaf manuscript facsimile for ${shelfmark} folio ${folioLabel}`}
          />
        </div>
      </div>

      {/* Line-Sync Strip + IIIF Manifest Pointer Footer */}
      <div className="border-t border-white/10 bg-[#171513] px-4 py-2.5 text-[11px] text-stone-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-stone-400 mr-1">Highlight line:</span>
            {lines.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectLine(idx)}
                className={`min-h-[32px] rounded px-2.5 py-1 font-mono transition-colors cursor-pointer ${
                  activeLineIndex === idx
                    ? 'bg-sky-700 text-white'
                    : 'bg-white/10 text-stone-200 hover:bg-white/20'
                }`}
              >
                L{idx + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {iiifManifestUrl && (
              <button
                type="button"
                onClick={() => void handleProbeManifest()}
                disabled={iiifStatus.loading}
                className="text-sky-300 hover:underline cursor-pointer"
              >
                {iiifStatus.loading ? 'Checking IIIF...' : 'Probe Live IIIF Manifest'}
              </button>
            )}
            <a
              href={iiifManifestUrl ?? iiifCanvasId}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-stone-300 hover:text-white"
            >
              Source Manifest
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
        {iiifStatus.message && (
          <p className="mt-1.5 text-[11px] text-stone-400">{iiifStatus.message}</p>
        )}
      </div>
    </div>
  );
}
