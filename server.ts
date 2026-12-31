import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  appendHarvestLog,
  computeOverviewStats,
  createAssertion,
  deleteAssertion,
  escapeCsvCell,
  loadDatabase,
  searchWorks,
  updateAssertion,
  updateFolio,
  updateManifestation,
} from './src/server/store.ts';
import type { AssertionDomain } from './src/types/lontar.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

// Host allowlists for safe outbound metadata proxies
const ALLOWED_IIIF_HOSTS = new Set([
  'digitalcollections.universiteitleiden.nl',
  'digital.library.sydney.edu.au',
  'collectie.wereldmuseum.nl',
  'iiif.bodleian.ox.ac.uk',
  'gallica.bnf.fr',
  'api.dc.library.northwestern.edu',
  'iiif.io',
]);

const ALLOWED_OAI_HOSTS = new Set([
  'openresearch-repository.anu.edu.au',
]);

function isAllowedHttpsUrl(raw: string, allowlist: Set<string>): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!allowlist.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// 1. Overview & KPIs
app.get('/api/overview', (_req, res) => {
  const db = loadDatabase();
  res.json({
    stats: computeOverviewStats(db),
    harvest_logs: db.harvest_logs,
  });
});

// 2. Faceted dual-layer search
app.get('/api/search', (req, res) => {
  const db = loadDatabase();
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const genre = typeof req.query.genre === 'string' && req.query.genre !== 'ALL' ? req.query.genre : undefined;
  const language =
    typeof req.query.language === 'string' && req.query.language !== 'ALL' ? req.query.language : undefined;
  const institution =
    typeof req.query.institution === 'string' && req.query.institution !== 'ALL'
      ? req.query.institution
      : undefined;
  const assetType =
    typeof req.query.assetType === 'string' && req.query.assetType !== 'ALL'
      ? req.query.assetType
      : undefined;
  const sensitivity =
    typeof req.query.sensitivity === 'string' && req.query.sensitivity !== 'ALL'
      ? req.query.sensitivity
      : undefined;
  const matchMode = req.query.matchMode === 'raw' ? 'raw' : 'folded';

  const result = searchWorks(db, { q, genre, language, institution, assetType, sensitivity, matchMode });
  res.json(result);
});

// 3. Single work with manifestations, folios, and assertions
app.get('/api/works/:workId', (req, res) => {
  const db = loadDatabase();
  const work = db.works.find((w) => w.work_id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Work not found' });
    return;
  }
  const manifestations = db.manifestations.filter((m) => m.work_id === work.work_id);
  const folios = db.folios
    .filter((f) => f.work_id === work.work_id)
    .sort((a, b) => a.leaf_number - b.leaf_number || (a.side === 'recto' ? -1 : 1));
  const assertions = db.knowledge_assertions.filter((a) => a.work_id === work.work_id);
  res.json({ work, manifestations, folios, assertions });
});

// 4. All assertions (for Usada & Babad explorers)
app.get('/api/assertions', (req, res) => {
  const db = loadDatabase();
  const domain = typeof req.query.domain === 'string' ? req.query.domain : undefined;
  const assertions = db.knowledge_assertions
    .filter((a) => !domain || a.domain === domain)
    .map((a) => {
      const work = db.works.find((w) => w.work_id === a.work_id);
      const folio = db.folios.find((f) => f.folio_id === a.folio_id);
      const manifests = db.manifestations.filter((m) => m.work_id === a.work_id);
      const primary = manifests.find((m) => m.institution !== 'ANU') ?? manifests[0];
      const hks = manifests.find((m) => m.institution === 'ANU');
      return {
        ...a,
        work_title: work?.canonical_title ?? a.work_id,
        work_sensitivity: work?.sensitivity_flag ?? 'Open',
        folio_label: folio?.folio_label ?? '—',
        shelfmark: primary?.shelfmark ?? '—',
        hks_shelfmark: hks?.shelfmark ?? null,
        source_url: primary?.source_url ?? '',
        hks_url: hks?.source_url ?? null,
      };
    });
  res.json({ assertions });
});

// 5. All manifestations for governance ledger
app.get('/api/manifestations', (_req, res) => {
  const db = loadDatabase();
  const list = db.manifestations.map((m) => {
    const work = db.works.find((w) => w.work_id === m.work_id);
    return {
      ...m,
      work_title: work?.canonical_title ?? m.work_id,
      genre: work?.genre ?? '—',
      sensitivity_flag: work?.sensitivity_flag ?? 'Open',
    };
  });
  res.json({ manifestations: list });
});

// 6. Manual crosswalk curation override
app.patch('/api/manifestations/:id', (req, res) => {
  const { match_confidence, curation_notes, match_method } = req.body ?? {};
  const updated = updateManifestation(req.params.id, {
    match_confidence: typeof match_confidence === 'number' ? match_confidence : undefined,
    curation_notes: typeof curation_notes === 'string' ? curation_notes : undefined,
    match_method: typeof match_method === 'string' ? match_method : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Manifestation not found' });
    return;
  }
  res.json({ manifestation: updated });
});

// 7. Folio inline OCR edit & verification
app.patch('/api/folios/:folioId', (req, res) => {
  const { raw_latin_text, verification_status, verified_by } = req.body ?? {};
  const updated = updateFolio(req.params.folioId, {
    raw_latin_text: typeof raw_latin_text === 'string' ? raw_latin_text : undefined,
    verification_status,
    verified_by,
  });
  if (!updated) {
    res.status(404).json({ error: 'Folio not found' });
    return;
  }
  res.json({ folio: updated });
});

// 8. Knowledge assertion CRUD & human-in-the-loop verification
app.post('/api/assertions', (req, res) => {
  const body = req.body ?? {};
  const allowedDomains: AssertionDomain[] = ['USADA_REMEDY', 'BABAD_GENEALOGY', 'TOPONYM'];
  if (
    typeof body.work_id !== 'string' ||
    typeof body.folio_id !== 'string' ||
    !allowedDomains.includes(body.domain) ||
    typeof body.subject_entity !== 'string' ||
    typeof body.predicate !== 'string' ||
    typeof body.object_entity !== 'string'
  ) {
    res.status(400).json({ error: 'Missing required assertion fields' });
    return;
  }

  const db = loadDatabase();
  if (!db.works.some((w) => w.work_id === body.work_id)) {
    res.status(404).json({ error: 'Referenced work does not exist' });
    return;
  }

  const created = createAssertion({
    work_id: body.work_id,
    folio_id: body.folio_id,
    domain: body.domain,
    subject_entity: body.subject_entity.trim().slice(0, 180),
    predicate: body.predicate.trim().slice(0, 80),
    object_entity: body.object_entity.trim().slice(0, 220),
    botanical_or_geo_id:
      typeof body.botanical_or_geo_id === 'string'
        ? body.botanical_or_geo_id.trim().slice(0, 180)
        : null,
    confidence: typeof body.confidence === 'number' ? Math.max(0, Math.min(1, body.confidence)) : 0.9,
    verification_status: 'Scholar Verified',
    verified_by:
      typeof body.verified_by === 'string' && body.verified_by.trim()
        ? body.verified_by.trim().slice(0, 120)
        : 'Curator',
    excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 500) : '',
    source_method: 'Manual Curation',
    honorific_title: typeof body.honorific_title === 'string' ? body.honorific_title.slice(0, 40) : undefined,
    lat: typeof body.lat === 'number' ? body.lat : undefined,
    lng: typeof body.lng === 'number' ? body.lng : undefined,
    region: typeof body.region === 'string' ? body.region.slice(0, 60) : undefined,
  });
  res.status(201).json({ assertion: created });
});

app.patch('/api/assertions/:id', (req, res) => {
  const { verification_status, verified_by, confidence } = req.body ?? {};
  const updated = updateAssertion(req.params.id, {
    verification_status,
    verified_by,
    confidence: typeof confidence === 'number' ? confidence : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Assertion not found' });
    return;
  }
  res.json({ assertion: updated });
});

app.delete('/api/assertions/:id', (req, res) => {
  const ok = deleteAssertion(req.params.id);
  if (!ok) {
    res.status(404).json({ error: 'Assertion not found' });
    return;
  }
  res.json({ deleted: true });
});

// 9. Server-side Gemini structured knowledge extraction (FR-4.1 / FR-4.2 / FR-4.3)
app.post('/api/extract', async (req, res) => {
  const { folio_id, domain } = req.body ?? {};
  if (typeof folio_id !== 'string') {
    res.status(400).json({ error: 'folio_id is required' });
    return;
  }

  const db = loadDatabase();
  const folio = db.folios.find((f) => f.folio_id === folio_id);
  if (!folio) {
    res.status(404).json({ error: 'Folio not found' });
    return;
  }
  const work = db.works.find((w) => w.work_id === folio.work_id);
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to run automated extraction.',
    });
    return;
  }

  const targetDomain =
    domain === 'USADA_REMEDY' || domain === 'BABAD_GENEALOGY' || domain === 'TOPONYM'
      ? domain
      : work?.genre === 'Usada'
      ? 'USADA_REMEDY'
      : 'BABAD_GENEALOGY';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a scholarly Balinese and Old Javanese (Kawi) philological entity extractor. Extract strictly grounded knowledge triplets directly from the provided folio transcription text. Never fabricate citations or facts not supported by the passage. Always include a short verbatim excerpt from the folio.',
      input: `Extract up to 4 structured ${targetDomain} assertions from this manuscript folio.\nWork: ${work?.canonical_title ?? folio.work_id} (Genre: ${work?.genre ?? 'Unknown'}, Folio ${folio.folio_label})\nText:\n${folio.raw_latin_text}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            assertions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  domain: {
                    type: 'string',
                    enum: ['USADA_REMEDY', 'BABAD_GENEALOGY', 'TOPONYM'],
                  },
                  subject_entity: { type: 'string' },
                  predicate: { type: 'string' },
                  object_entity: { type: 'string' },
                  botanical_or_geo_id: { type: 'string' },
                  honorific_title: { type: 'string' },
                  excerpt: { type: 'string' },
                  confidence: { type: 'number' },
                },
                required: [
                  'domain',
                  'subject_entity',
                  'predicate',
                  'object_entity',
                  'excerpt',
                  'confidence',
                ],
              },
            },
          },
          required: ['assertions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{"assertions":[]}';
    const parsed = JSON.parse(rawText) as {
      assertions: Array<{
        domain: AssertionDomain;
        subject_entity: string;
        predicate: string;
        object_entity: string;
        botanical_or_geo_id?: string;
        honorific_title?: string;
        excerpt: string;
        confidence: number;
      }>;
    };

    const created = (parsed.assertions ?? []).slice(0, 5).map((item) =>
      createAssertion({
        work_id: folio.work_id,
        folio_id: folio.folio_id,
        domain: item.domain || targetDomain,
        subject_entity: String(item.subject_entity).slice(0, 180),
        predicate: String(item.predicate).slice(0, 80),
        object_entity: String(item.object_entity).slice(0, 220),
        botanical_or_geo_id: item.botanical_or_geo_id
          ? String(item.botanical_or_geo_id).slice(0, 180)
          : null,
        honorific_title: item.honorific_title ? String(item.honorific_title).slice(0, 40) : undefined,
        confidence: Math.max(0.1, Math.min(0.99, Number(item.confidence) || 0.78)),
        verification_status: 'Automated Extraction',
        verified_by: null,
        excerpt: String(item.excerpt || folio.raw_latin_text.slice(0, 120)).slice(0, 400),
        source_method: 'Gemini Extraction',
      })
    );

    res.json({ extracted: created, count: created.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Structured extraction failed';
    res.status(502).json({ error: message });
  }
});

// 10. ANU OAI-PMH Harvester endpoint (FR-1.1)
app.post('/api/harvest/anu', async (req, res) => {
  const endpointRaw =
    typeof req.body?.endpoint === 'string' && req.body.endpoint.trim()
      ? req.body.endpoint.trim()
      : 'https://openresearch-repository.anu.edu.au/server/oai/request';
  const setSpec =
    typeof req.body?.setSpec === 'string' && req.body.setSpec.trim()
      ? req.body.setSpec.trim().replace(/[^a-zA-Z0-9._:-]/g, '')
      : 'com_1885_11805';

  const validated = isAllowedHttpsUrl(endpointRaw, ALLOWED_OAI_HOSTS);
  if (!validated) {
    res.status(400).json({
      error: 'Endpoint must be the official ANU Open Research DSpace OAI-PMH HTTPS host.',
    });
    return;
  }

  const queryUrl = new URL(validated.origin + validated.pathname);
  queryUrl.searchParams.set('verb', 'ListRecords');
  queryUrl.searchParams.set('metadataPrefix', 'oai_dc');
  if (setSpec) queryUrl.searchParams.set('set', setSpec);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  try {
    const response = await fetch(queryUrl.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/xml, text/xml;q=0.9' },
    });
    clearTimeout(timer);

    if (!response.ok) {
      const log = appendHarvestLog({
        endpoint: queryUrl.toString(),
        set_spec: setSpec,
        status: 'sandbox_notice',
        records_fetched: 0,
        message: `ANU OAI-PMH returned HTTP ${response.status}. Local crosswalk remains intact.`,
      });
      res.json({ log, sample_records: [], live: false });
      return;
    }

    const xml = await response.text();
    const titles = Array.from(xml.matchAll(/<dc:title[^>]*>([^<]+)<\/dc:title>/gi))
      .slice(0, 8)
      .map((m) => m[1].trim());
    const handles = Array.from(
      xml.matchAll(/<dc:identifier[^>]*>(https?:\/\/hdl\.handle\.net\/[^<]+)<\/dc:identifier>/gi)
    )
      .slice(0, 8)
      .map((m) => m[1].trim());

    const sample_records = titles.map((title, idx) => ({
      title,
      identifier: handles[idx] ?? 'Pending handle parse',
    }));

    const log = appendHarvestLog({
      endpoint: queryUrl.toString(),
      set_spec: setSpec,
      status: 'reachable',
      records_fetched: titles.length,
      message:
        titles.length > 0
          ? `Harvested ${titles.length} live Dublin Core records from ANU Open Research.`
          : 'Connected to ANU OAI-PMH endpoint; set returned 0 matching records for this preview query.',
    });

    res.json({ log, sample_records, live: true });
  } catch {
    clearTimeout(timer);
    const log = appendHarvestLog({
      endpoint: queryUrl.toString(),
      set_spec: setSpec,
      status: 'sandbox_notice',
      records_fetched: 0,
      message:
        'Live outbound connection to ANU Open Research timed out or is restricted in this environment. Existing crosswalk index stays available.',
    });
    res.json({ log, sample_records: [], live: false });
  }
});

// 11. Safe IIIF Manifest proxy (FR-1.2)
app.get('/api/iiif/proxy', async (req, res) => {
  const urlRaw = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  const validated = isAllowedHttpsUrl(urlRaw, ALLOWED_IIIF_HOSTS);
  if (!validated) {
    res.status(400).json({
      error:
        'Only HTTPS IIIF manifests from approved repository hosts (Leiden UBL, USYD, Wereldmuseum, Bodleian, Gallica, IIIF.io) may be fetched.',
    });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(validated.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!response.ok) {
      res.status(502).json({ error: `Repository returned HTTP ${response.status}` });
      return;
    }
    const json = await response.json();
    res.json(json);
  } catch {
    clearTimeout(timer);
    res.status(502).json({
      error:
        'Unable to reach the external IIIF endpoint from this server right now. The local palm-leaf canvas remains active.',
    });
  }
});

// 12. Open Data Exports (Phase 4)
app.get('/api/export/crosswalk.csv', (_req, res) => {
  const db = loadDatabase();
  const headers = [
    'work_id',
    'canonical_title',
    'genre',
    'language',
    'saka_year',
    'sensitivity_flag',
    'manifestation_id',
    'institution',
    'shelfmark',
    'asset_type',
    'license_status',
    'match_confidence',
    'origin_griya',
    'typist_checker',
    'link_status',
    'link_note',
    'last_checked_at',
    'source_url',
    'iiif_manifest_url',
  ];
  const rows = [headers.join(',')];
  for (const m of db.manifestations) {
    const w = db.works.find((work) => work.work_id === m.work_id);
    rows.push(
      [
        w?.work_id,
        w?.canonical_title,
        w?.genre,
        w?.language,
        w?.saka_year,
        w?.sensitivity_flag,
        m.manifestation_id,
        m.institution,
        m.shelfmark,
        m.asset_type,
        m.license_status,
        m.match_confidence,
        m.origin_griya,
        m.typist_checker,
        m.link_status,
        m.link_note,
        m.last_checked_at,
        m.source_url,
        m.iiif_manifest_url ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="lontarlink_crosswalk.csv"');
  res.send(rows.join('\n'));
});

app.get('/api/export/crosswalk.jsonld', (_req, res) => {
  const db = loadDatabase();
  const jsonld = {
    '@context': {
      '@vocab': 'https://schema.org/',
      dcterms: 'http://purl.org/dc/terms/',
      iiif: 'http://iiif.io/api/presentation/2#',
      lontar: 'https://lontarlink.org/vocab#',
    },
    '@type': 'DataCatalog',
    name: 'LontarLink Open Crosswalk Index',
    description:
      'Non-redistributive metadata crosswalk uniting Dutch and Australian Balinese/Kawi palm-leaf manuscript holdings.',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    dataset: db.works.map((w) => ({
      '@id': `https://lontarlink.org/work/${w.work_id}`,
      '@type': 'Manuscript',
      name: w.canonical_title,
      alternateName: w.alternate_titles,
      genre: w.genre,
      inLanguage: w.language,
      'lontar:sakaYear': w.saka_year,
      'lontar:culturalSensitivity': w.sensitivity_flag,
      'dcterms:provenance': w.origin_location,
      workExample: db.manifestations
        .filter((m) => m.work_id === w.work_id)
        .map((m) => ({
          '@type': 'CreativeWork',
          identifier: m.shelfmark,
          provider: m.institution,
          url: m.source_url,
          license: m.license_status,
          'iiif:manifest': m.iiif_manifest_url,
          'lontar:linkStatus': m.link_status,
          'lontar:linkNote': m.link_note,
          'lontar:lastCheckedAt': m.last_checked_at,
          'lontar:matchConfidence': m.match_confidence,
        })),
    })),
  };
  res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="lontarlink_crosswalk.jsonld"');
  res.send(JSON.stringify(jsonld, null, 2));
});

app.get('/api/export/iiif-annotations/:workId', (req, res) => {
  const db = loadDatabase();
  const work = db.works.find((w) => w.work_id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Work not found' });
    return;
  }
  const folios = db.folios.filter((f) => f.work_id === work.work_id);
  const annotationList = {
    '@context': 'http://iiif.io/api/presentation/2/context.json',
    '@id': `https://lontarlink.org/iiif/${work.work_id}/annotations`,
    '@type': 'sc:AnnotationList',
    label: `${work.canonical_title} — Line-Aligned Assertions & Transcription Index`,
    resources: folios.map((f) => ({
      '@id': `https://lontarlink.org/annotation/${f.folio_id}`,
      '@type': 'oa:Annotation',
      motivation: 'sc:painting',
      on: f.iiif_canvas_id,
      resource: {
        '@type': 'cnt:ContentAsText',
        format: 'text/plain',
        chars: f.raw_latin_text,
        language: work.language,
      },
      metadata: [
        { label: 'Folio', value: f.folio_label },
        { label: 'Verification', value: f.verification_status },
      ],
    })),
  };
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${work.work_id}_iiif_annotations.json"`
  );
  res.send(JSON.stringify(annotationList, null, 2));
});

async function start() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LontarLink server running on http://localhost:${PORT}`);
  });
}

start();
