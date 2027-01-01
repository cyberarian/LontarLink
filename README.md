# LontarLink

**Lontar–Latin Crosswalk & Knowledge Platform**  
*Padanan Lontar–Latin & Platform Pengetahuan Naskah Daun Lontar*

[English](#english) · [Bahasa Indonesia](#bahasa-indonesia)

---

<a id="english"></a>

## English

### Overview

**LontarLink** is a provenance-first digital humanities platform that unifies Dutch and Australian holdings of Balinese and Old Javanese (*Kawi*) palm-leaf manuscripts (*lontar*) through a **non-redistributive metadata and IIIF crosswalk**.

Digital heritage records for *lontar* manuscripts have long been fragmented across continents, scripts, and licensing regimes:

- **Leiden University Libraries (UBL)**, the **University of Sydney (USYD)**, and **Wereldmuseum** steward public-domain high-resolution scans of physical palm leaves written in Balinese script (*Aksara Bali*).
- **Australian National University (ANU)** hosts romanized Latin typescripts from the **Hooykaas–Ketut Sangka (HKS)** collection under *research purposes only / no redistribution* terms.

LontarLink bridges these collections without mirroring or redistributing restricted PDF files. It pairs live institutional metadata and IIIF endpoints with diacritic-tolerant search, a synchronized **Leaf-to-Latin Workbench**, client-side **BYO-PDF** loading, structured knowledge extraction (*Usada* ethnobotany and *Babad* historical geography), and human-in-the-loop scholar verification.

---

### Core Features

#### 1. Lontar–Latin Crosswalk & Discovery Index (`Crosswalk`)
- Unifies repository records (`Or.` Leiden shelfmarks, `Add.Ms.` Sydney shelfmarks, Wereldmuseum records, and ANU `HKS` identifiers) under canonical manuscript works.
- Displays live benchmark indicators: cross-repository coverage, diacritic-folded recall gain, provenance handle integrity, and scholar-verified assertion counts.
- Faceted filtering by **Genre** (*Babad*, *Usada*, *Kakawin*, *Kidung*, *Gaguritan*, *Tutur*, *Wariga*), **Language** (`kaw`, `ban`, `sas`, `jav`), **Repository**, **Asset Availability**, and **Cultural Sensitivity**.
- **Manual Crosswalk Curation** dialog to adjust match confidence scores and record curatorial notes.
- **ANU DSpace OAI-PMH Harvester** dialog that queries Dublin Core bibliographic metadata only (no PDF binaries stored).

#### 2. Dual-Layer Diacritic & Historical Spelling Search
Indexes every passage in both **Diplomatic/Raw Form** (preserving original typescript diacritics) and **Canonical ASCII Folded Form**, allowing instant side-by-side comparison of raw vs. folded recall gains.

| Source Pattern | Folded Form | Rule |
| --- | --- | --- |
| `ṅ`, `ŋ` | `ng` | Velar nasal normalization |
| `ñ` | `ny` | Palatal nasal normalization |
| `ś`, `ç`, `ṣ` | `s` | Palatal / retroflex sibilant folding |
| `ṭ`, `ḍ`, `ṇ` | `t`, `d`, `n` | Retroflex consonant folding |
| `ā`, `ī`, `ū`, `ṛ` | `a`, `i`, `u`, `r` | Long vowel & vocalic *r* folding |
| `ĕ`, `ě`, `é`, `è`, `ê` | `e` | Schwa / accented *e* folding |
| `ó`, `ò`, `ô` | `o` | Accented *o* folding |
| `tj` | `c` | Historical Dutch spelling |
| `dj` | `j` | Historical Dutch spelling |
| `oe` | `u` | Historical Dutch spelling |
| `sj` | `sy` | Historical Dutch spelling |

#### 3. Split-Screen Leaf-to-Latin Workbench (`Workbench`)
- **DPR-aware palm-leaf canvas viewer** with deep zoom, pan, brightness, contrast, raking sepia enhancement, invert mode (for reading low-contrast incised grooves), line-sync highlight bands, and live IIIF manifest probing.
- **Script & reading modes**: *Latin Diplomatic*, *Canonical ASCII*, *Aksara Bali* (Unicode transliteration reading aid), and *Parallel* view.
- **Interactive Kawi–Balinese glossary**: dotted terms open lexical entries inspired by Zoetmulder and Van der Tuuk dictionaries.
- **Inline OCR editing & verification**: update transcriptions, assign verification status (`UNVERIFIED`, `SCHOLAR_VERIFIED`, `DISPUTED`), and log contributor attribution.
- **Server-side structured extraction**: trigger grounded triplet extraction via the server-side Gemini Interactions API (`POST /api/extract`), always tagged `Automated Extraction` until reviewed by a scholar.
- **Client-side BYO-PDF Workspace**: researchers who download HKS PDFs directly from ANU Open Research can load them locally via `pdfjs-dist` in browser memory—zero bytes are uploaded to or stored on the server.
- **Customary sensitivity gate**: manuscripts marked `Restricted Ritual Text` (*Sakral / Tenget*) require acknowledgement of custodial guidance before viewing.

#### 4. Usada Ethnobotany Explorer (`Usada`)
- Interactive tripartite SVG relationship graph connecting **Condition / Symptom → Medicinal Plant / Material → Preparation & Application**.
- Taxon pointers (e.g., GBIF references), verbatim folio excerpts, and human-in-the-loop controls (**Verify**, **Dispute**, **Reset**) with reviewer attribution.
- Search and verification-status filtering paired with a structured remedy ledger linking directly back to the Workbench folio.
- *Disclaimer*: Historical cultural heritage documentation only; not medical or clinical advice.

#### 5. Babad Prosopography & Historical Map (`Babad`)
- Projected **WGS-84 SVG historical map** of Bali, Nusa Penida, and Lombok (`114.4°E–116.8°E`) with major volcanic landmarks (*Mt. Batur*, *Mt. Agung*, *Mt. Rinjani*), dynastic migration arcs, and clickable manuscript toponyms.
- **Genealogical Graph** view listing royal and priestly figures (*Dalem*, *I Gusti*, *Ida*, *Mpu*), relationships, shelfmark citations, and verification actions.
- Georeferenced site ledger synchronized with the citation inspector and Workbench.

#### 6. Governance, Exports & Accessibility (`Governance` & `About`)
- Full chain-of-custody ledger covering originating *griya*/village, typist/checker attribution, acquisition history, license status, and institutional handles.
- Open metadata exports in **CSV**, **W3C JSON-LD**, and **IIIF Presentation v2 Annotation List** formats (non-redistributive; no restricted PDF text included).
- **Bilingual interface (`EN` / `ID`)** persisted in `localStorage` and synchronized with `<html lang>`.
- **Light & Dark themes** with zero-flash initial paint, CSS custom properties for surfaces/contrast, dark-safe logo framing, and adaptive SVG palettes for the Usada graph and Bali–Lombok map.
- Accessible native HTML `<dialog>` modals, keyboard skip link, `aria-current="page"` navigation, balanced headings, and `prefers-reduced-motion` support.

---

### Bundled Corpus Seed Summary

When the app boots, `src/server/store.ts` initializes a local JSON store (`data/lontarlink_store.json`) with:

- **14** canonical manuscript works
- **27** cross-repository manifestations (**5** verified item handles, **1** live-verified collection guide handle, and **21** verified repository portal links pending item-level confirmation)
- **20** line-aligned folio leaves and metadata pointers
- **29** structured knowledge assertions (**10** *Usada* remedies linked to live-verified GBIF species keys, **7** *Babad* genealogies, **12** historical toponyms linked to live-verified OpenStreetMap / GeoNames coordinates)

---

### Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react` |
| Client PDF Parsing | `pdfjs-dist` (local browser parsing for BYO-PDF mode) |
| Backend | Node.js, Express 4, `tsx`, `dotenv` |
| Storage | Local JSON file store (`data/lontarlink_store.json`) |
| AI Extraction | `@google/genai` (server-side Interactions API, structured JSON schema output) |
| Styling & Typography | CSS custom properties, `@custom-variant dark`, Fraunces, DM Sans, IBM Plex Mono, Noto Sans Balinese |

---

### Getting Started (Local Development)

#### Prerequisites
- **Node.js** 20+ (22+ recommended)
- **npm** (or compatible package manager)
- Optional: a **Gemini API key** to enable automated triplet extraction (`POST /api/extract`). All other features (Crosswalk, Search, Workbench, BYO-PDF, Usada, Babad, Governance, Exports) work without an API key.

#### 1. Install dependencies
```bash
npm install
```

#### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in values as needed:

```bash
cp .env.example .env
```

```env
# Optional: required only for server-side Gemini structured extraction (POST /api/extract)
GEMINI_API_KEY="your_gemini_api_key"

# Optional: server port (defaults to 3000)
PORT=3000

# Optional: canonical base URL if deployed behind a reverse proxy
APP_URL="http://localhost:3000"
```

> **Security note**: Never commit `.env` or expose `GEMINI_API_KEY` in client-side code. All Gemini calls run strictly through the Express server route `/api/extract`.

#### 3. Run in development mode
```bash
npm run dev
```
The Express server mounts Vite middleware and serves both the API and SPA at `http://localhost:3000`.

#### 4. Available npm scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite development server on port 3000 |
| `npm run build` | Build production client bundle into `dist/` |
| `npm start` | Start Express server (`tsx server.ts`) |
| `npm run preview` | Preview built Vite bundle |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` and `server.js` artifacts |

For production serving from `dist/`, set `NODE_ENV=production`:
```bash
npm run build
NODE_ENV=production npm start
```

#### 5. Deploying to Vercel
This repository includes `vercel.json` and `api/index.ts`, which expose the shared Express API (`src/server/app.ts`) as a Vercel Node.js serverless function while serving the static Vite build from `dist/`.
- Set `GEMINI_API_KEY` in your Vercel project's **Environment Variables** if you want `/api/extract` enabled.
- On Vercel's read-only serverless filesystem, the database seeds from the bundled corpus on cold start and writes runtime edits to ephemeral `/tmp/lontarlink_data` (edits will reset across cold starts). For durable multi-user edits in production, connect an external database.

---

### REST API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/overview` | Platform KPI statistics and recent harvest logs |
| `GET` | `/api/search` | Dual-layer faceted search (`q`, `genre`, `language`, `institution`, `assetType`, `sensitivity`, `matchMode=folded\|raw`) |
| `GET` | `/api/works/:workId` | Single canonical work with manifestations, sorted folios, and assertions |
| `GET` | `/api/assertions` | List knowledge assertions (optional `?domain=USADA_REMEDY\|BABAD_GENEALOGY\|TOPONYM`) |
| `POST` | `/api/assertions` | Create a manually curated knowledge assertion |
| `PATCH` | `/api/assertions/:id` | Update verification status, reviewer attribution, or confidence |
| `DELETE` | `/api/assertions/:id` | Delete an assertion |
| `GET` | `/api/manifestations` | Full chain-of-custody list of repository manifestations |
| `PATCH` | `/api/manifestations/:id` | Override match confidence, method, or curation notes |
| `PATCH` | `/api/folios/:folioId` | Edit diplomatic transcription, verification status, or reviewer |
| `POST` | `/api/extract` | Server-side Gemini structured triplet extraction for a folio |
| `POST` | `/api/harvest/anu` | SSRF-allowlisted ANU DSpace OAI-PMH metadata query |
| `GET` | `/api/iiif/proxy` | SSRF-allowlisted HTTPS proxy for approved IIIF manifest hosts |
| `GET` | `/api/export/crosswalk.csv` | Export open crosswalk metadata as CSV |
| `GET` | `/api/export/crosswalk.jsonld` | Export open crosswalk catalog as W3C JSON-LD |
| `GET` | `/api/export/iiif-annotations/:workId` | Export folio line index as an IIIF Presentation v2 Annotation List |

#### Outbound Proxy Allowlists
To prevent SSRF, server-side metadata proxies only accept HTTPS requests targeting approved institutional domains:
- **OAI-PMH**: `openresearch-repository.anu.edu.au`
- **IIIF Manifests**: `digitalcollections.universiteitleiden.nl`, `digital.library.sydney.edu.au`, `collectie.wereldmuseum.nl`, `iiif.bodleian.ox.ac.uk`, `gallica.bnf.fr`, `api.dc.library.northwestern.edu`, `iiif.io`

---

### Project Structure

```text
.
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── server.ts                       # Local/Node Express entry point (Vite middleware & static dist/)
├── vercel.json                     # Vercel SPA + /api/* serverless routing configuration
├── api/
│   └── index.ts                    # Vercel serverless function exporting the Express API app
├── vite.config.ts
├── tsconfig.json
├── data/
│   └── lontarlink_store.json       # Persistent local JSON database (auto-seeded)
└── src/
    ├── main.tsx                    # Root entry wrapped in LanguageProvider
    ├── index.css                   # Tailwind v4, semantic light/dark CSS tokens & SVG palette
    ├── App.tsx                     # App shell, navigation state, theme toggle & footer
    ├── assets/images/              # Generated LontarLink brand logo
    ├── types/
    │   └── lontar.ts               # Core relational TypeScript interfaces
    ├── lib/
    │   ├── i18n.tsx                # EN / ID translation dictionary & LanguageProvider
    │   ├── seedData.ts             # Initial curated manuscript works, folios & assertions
    │   └── transliterate.ts        # Diacritic folding, Latin->Aksara Bali & Kawi glossary
    ├── server/
    │   ├── app.ts                  # Shared Express API routes (used by server.ts & Vercel)
    │   └── store.ts                # JSON store I/O, search engine, KPIs & CSV escaping
    └── components/
        ├── TopBar.tsx              # Header, route tabs, EN/ID switcher & dark theme toggle
        ├── CrosswalkView.tsx       # Search, faceted filters, crosswalk table & dialogs
        ├── WorkbenchView.tsx       # Split-screen reading pane, OCR editor, BYO-PDF & extraction
        ├── PalmLeafViewer.tsx      # DPR-aware palm-leaf canvas viewer with enhancement filters
        ├── UsadaExplorerView.tsx   # Tripartite SVG ethnobotany graph & citation inspector
        ├── BabadExplorerView.tsx   # WGS-84 Bali–Lombok SVG map & genealogical lineages
        ├── GovernanceView.tsx      # Licensing firewall, exports & chain-of-custody ledger
        └── AboutView.tsx           # Attribution, motivation & open standards overview
```

---

### Legal, Ethical & Cultural Governance

1. **Copyright & Licensing Firewall**: Public-domain IIIF imagery is referenced directly from Leiden, Sydney, and Wereldmuseum. ANU HKS items marked *research purposes only* expose only bibliographic metadata, crosswalk IDs, structured assertions, and deep handles; full-text reading relies on client-side BYO-PDF loading.
2. **Cultural Sensitivity (*Sakral / Tenget*)**: Manuscripts carry explicit sensitivity tiers (`Open`, `Contextualized`, `Restricted Ritual Text`). Restricted ritual manuscripts display a customary custodianship acknowledgement gate before consultation.
3. **Provenance & Attribution**: Every record and extracted triplet preserves originating *griya*/village, archival acquisition notes, typist/checker credit, and repository handles. Automated extractions always carry an explicit verification badge until reviewed.
4. **Open Crosswalk Metadata License**: Exported crosswalk metadata catalog documents are licensed under **CC BY 4.0** (source images and restricted third-party transcriptions remain subject to their respective institutions' terms).

---

### Credits & Maintainer

- **Conceived By & Maintainer**: **Adnuri Mohamidi** (`adnuri.mohamidi@gmail.com`)
- Built with the help of **Google AI Studio**

---
---

<a id="bahasa-indonesia"></a>

## Bahasa Indonesia

### Ringkasan

**LontarLink** adalah platform humaniora digital berbasis asal-usul (*provenance-first*) yang menyatukan koleksi naskah daun lontar Bali dan Jawa Kuna (*Kawi*) milik institusi Belanda dan Australia melalui **arsitektur metadata dan padanan IIIF non-redistributif**.

Selama ini aset warisan digital naskah lontar terpisah lintas benua, aksara, dan rezim lisensi:

- **Perpustakaan Universitas Leiden (UBL)**, **Universitas Sydney (USYD)**, dan **Wereldmuseum** menyimpan pindaian beresolusi tinggi domain publik beraksara Bali (*Aksara Bali*).
- **Australian National University (ANU)** menyimpan ribuan transkripsi Latin proyek **Hooykaas–Ketut Sangka (HKS)** dengan ketentuan akses *khusus riset / tanpa redistribusi*.

LontarLink menjembatani koleksi tersebut tanpa menghosting ulang atau mendistribusikan berkas PDF terbatas. Platform ini memadukan metadata institusional dan titik akhir IIIF dengan pencarian toleran diakritik, **Meja Baca Lontar-ke-Latin** tersinkronisasi, fitur **BYO-PDF** lokal di peramban, ekstraksi pengetahuan terstruktur (etnobotani *Usada* dan geografi historis *Babad*), serta verifikasi pakar (*human-in-the-loop*).

---

### Fitur Utama

#### 1. Indeks Padanan & Penemuan Lontar–Latin (`Padanan` / `Crosswalk`)
- Menyatukan rekod lintas repositori (nomor kode Leiden `Or.`, Sydney `Add.Ms.`, Wereldmuseum, dan pengenal ANU `HKS`) di bawah karya naskah kanonik.
- Menampilkan indikator tolok ukur langsung: cakupan padanan lintas repositori, peningkatan temuan ejaan diakritik, integritas tautan handle asal-usul, serta jumlah asertasi terverifikasi pakar.
- Penyaringan berfaset menurut **Genre** (*Babad*, *Usada*, *Kakawin*, *Kidung*, *Gaguritan*, *Tutur*, *Wariga*), **Bahasa** (`kaw`, `ban`, `sas`, `jav`), **Repositori**, **Ketersediaan Aset**, dan **Sensitivitas Budaya**.
- Dialog **Kurasi Manual Padanan Naskah** untuk menyesuaikan skor keyakinan kecocokan dan catatan kuratorial.
- Dialog **Pemanen OAI-PMH DSpace ANU** yang hanya mengambil metadata bibliografi Dublin Core (tidak ada berkas PDF yang disimpan).

#### 2. Pencarian Lapisan Ganda Toleran Diakritik & Ejaan Historis
Mengindeks setiap bagian teks dalam dua bentuk sekaligus: **Bentuk Diplomatik/Mentah** (mempertahankan diakritik asli mesin tik) dan **Bentuk ASCII Kanonik Terlipat**, sehingga pengguna dapat membandingkan peningkatan hasil temuan (*recall gain*) secara langsung.

| Pola Asal | Bentuk Terlipat | Aturan |
| --- | --- | --- |
| `ṅ`, `ŋ` | `ng` | Normalisasi nasal velar |
| `ñ` | `ny` | Normalisasi nasal palatal |
| `ś`, `ç`, `ṣ` | `s` | Pelipatan sibilan palatal / retrofleks |
| `ṭ`, `ḍ`, `ṇ` | `t`, `d`, `n` | Pelipatan konsonan retrofleks |
| `ā`, `ī`, `ū`, `ṛ` | `a`, `i`, `u`, `r` | Pelipatan vokal panjang & *r* vokalis |
| `ĕ`, `ě`, `é`, `è`, `ê` | `e` | Pelipatan pepet / *e* beraksen |
| `ó`, `ò`, `ô` | `o` | Pelipatan *o* beraksen |
| `tj` | `c` | Ejaan lama Belanda |
| `dj` | `j` | Ejaan lama Belanda |
| `oe` | `u` | Ejaan lama Belanda |
| `sj` | `sy` | Ejaan lama Belanda |

#### 3. Meja Baca Lontar-ke-Latin (`Meja Baca` / `Workbench`)
- **Kanvas lontar sadar-DPR** dengan zoom tinggi, geser (*pan*), kecerahan, kontras, efek sepia miring (*raking sepia*), mode inversi (untuk membaca goresan kontras rendah), sorotan sinkronisasi baris, serta pengujian manifest IIIF langsung.
- **Mode aksara & bacaan**: *Latin Diplomatik*, *ASCII Kanonik*, *Aksara Bali* (bantuan baca transliterasi Unicode), dan tampilan *Paralel*.
- **Glosarium Kawi–Bali interaktif**: klik kata bergaris titik untuk melihat definisi leksikal yang terinspirasi dari kamus Zoetmulder dan Van der Tuuk.
- **Penyuntingan & verifikasi OCR sebaris**: perbarui transkripsi, tetapkan status verifikasi (`UNVERIFIED`, `SCHOLAR_VERIFIED`, `DISPUTED`), dan catat atribusi kontributor.
- **Ekstraksi terstruktur sisi server**: jalankan ekstraksi triplet berbasis bukti melalui server Gemini Interactions API (`POST /api/extract`), selalu ditandai `Automated Extraction` sampai ditinjau pakar.
- **Ruang Kerja BYO-PDF Lokal**: peneliti yang mengunduh PDF HKS langsung dari ANU Open Research dapat memuatnya secara lokal melalui `pdfjs-dist` di memori peramban—tidak ada data berkas yang diunggah atau disimpan di server.
- **Gerbang sensitivitas adat**: naskah bertanda `Restricted Ritual Text` (*Sakral / Tenget*) menampilkan pemberitahuan penjagaan adat sebelum diakses.

#### 4. Penjelajah Etnobotani Usada (`Usada`)
- Grafik hubungan SVG tripartit interaktif yang menghubungkan **Kondisi / Gejala → Tanaman / Bahan Obat → Peracikan & Penggunaan**.
- Tautan takson (mis. rujukan GBIF), kutipan verbatim lembar, serta kontrol verifikasi manusia (**Verifikasi**, **Sanggah**, **Atur Ulang**) lengkap dengan atribusi peninjau.
- Pencarian dan penyaringan status verifikasi yang terhubung ke buku besar ramuan dan tautan langsung menuju lembar di Meja Baca.
- *Sangkalan*: Dokumentasi warisan budaya historis semata; bukan saran medis atau klinis.

#### 5. Prosopografi Babad & Peta Historis (`Babad`)
- **Peta historis SVG proyeksi WGS-84** untuk Bali, Nusa Penida, dan Lombok (`114.4°E–116.8°E`) lengkap dengan penanda gunung berapi utama (*Mt. Batur*, *Mt. Agung*, *Mt. Rinjani*), busur migrasi dinasti, dan titik toponim naskah yang dapat diklik.
- Tampilan **Grafik Silsilah** berisi tokoh kerajaan dan kependetaan (*Dalem*, *I Gusti*, *Ida*, *Mpu*), relasi silsilah, sitasi nomor kode, dan aksi verifikasi.
- Buku besar situs georeferensi yang tersinkronisasi dengan pemeriksa sitasi dan Meja Baca.

#### 6. Tata Kelola, Ekspor & Aksesibilitas (`Tata Kelola` & `Tentang`)
- Buku besar rantai kepemilikan mencakup *griya*/desa asal, atribusi juru ketik/pemeriksa, riwayat akuisisi, status lisensi, dan tautan handle institusional.
- Ekspor metadata terbuka dalam format **CSV**, **W3C JSON-LD**, dan **IIIF Presentation v2 Annotation List** (non-redistributif; tanpa menyertakan teks PDF terbatas).
- **Antarmuka dwibahasa (`EN` / `ID`)** yang tersimpan di `localStorage` dan tersinkronisasi dengan `<html lang>`.
- **Tema Terang & Gelap** tanpa kedipan saat dimuat, memakai variabel CSS semantik untuk kontras warna, bingkai logo adaptif untuk mode gelap, serta palet SVG adaptif pada grafik Usada dan peta Bali–Lombok.
- Modal `<dialog>` HTML asli yang aksesibel, tautan lewati ke konten utama (*skip link*), indikator navigasi `aria-current="page"`, tipografi seimbang, dan dukungan `prefers-reduced-motion`.

---

### Ringkasan Korpus Bawaan

Saat aplikasi dijalankan, `src/server/store.ts` menginisialisasi basis data JSON lokal (`data/lontarlink_store.json`) dengan:

- **14** karya naskah kanonik
- **27** manifestasi lintas repositori (**5** handle item terverifikasi, **1** panduan koleksi terverifikasi langsung, dan **21** tautan portal repositori terverifikasi yang menunggu konfirmasi nomor kode item)
- **20** lembar folio selaras baris dan penunjuk metadata
- **29** asertasi pengetahuan terstruktur (**10** ramuan *Usada* bertautan takson GBIF terverifikasi, **7** silsilah *Babad*, **12** toponim historis bertautan koordinat OpenStreetMap / GeoNames terverifikasi)

---

### Tumpukan Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react` |
| Parsing PDF Lokal | `pdfjs-dist` (pemrosesan di peramban untuk mode BYO-PDF) |
| Backend | Node.js, Express 4, `tsx`, `dotenv` |
| Penyimpanan | Berkas JSON lokal (`data/lontarlink_store.json`) |
| Ekstraksi AI | `@google/genai` (Interactions API sisi server, keluaran skema JSON terstruktur) |
| Gaya & Tipografi | Variabel CSS kustom, `@custom-variant dark`, Fraunces, DM Sans, IBM Plex Mono, Noto Sans Balinese |

---

### Memulai Pengembangan Lokal

#### Prasyarat
- **Node.js** 20+ (disarankan 22+)
- **npm** (atau pengelola paket yang kompatibel)
- Opsional: **Gemini API key** untuk mengaktifkan ekstraksi triplet otomatis (`POST /api/extract`). Seluruh fitur lainnya (Padanan, Pencarian, Meja Baca, BYO-PDF, Usada, Babad, Tata Kelola, Ekspor) berjalan tanpa API key.

#### 1. Instal dependensi
```bash
npm install
```

#### 2. Atur variabel lingkungan
Salin `.env.example` menjadi `.env` dan isi sesuai kebutuhan:

```bash
cp .env.example .env
```

```env
# Opsional: hanya diperlukan untuk ekstraksi terstruktur Gemini di server (POST /api/extract)
GEMINI_API_KEY="kunci_api_gemini_anda"

# Opsional: port server (bawaan 3000)
PORT=3000

# Opsional: URL dasar jika dijalankan di balik reverse proxy
APP_URL="http://localhost:3000"
```

> **Catatan keamanan**: Jangan pernah melakukan commit berkas `.env` atau mengekspos `GEMINI_API_KEY` di kode sisi klien. Seluruh panggilan Gemini dijalankan sepenuhnya melalui rute server Express `/api/extract`.

#### 3. Jalankan mode pengembangan
```bash
npm run dev
```
Server Express memasang middleware Vite dan melayani API sekaligus SPA di `http://localhost:3000`.

#### 4. Skrip npm yang tersedia

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Express + Vite di port 3000 |
| `npm run build` | Membangun bundel produksi klien ke direktori `dist/` |
| `npm start` | Menjalankan server Express (`tsx server.ts`) |
| `npm run preview` | Pratinjau hasil build Vite |
| `npm run lint` | Menjalankan pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `npm run clean` | Menghapus artefak `dist/` dan `server.js` |

Untuk menjalankan hasil build produksi dari `dist/`, atur `NODE_ENV=production`:
```bash
npm run build
NODE_ENV=production npm start
```

#### 5. Deployment ke Vercel
Repositori ini menyertakan `vercel.json` dan `api/index.ts`, yang menjalankan API Express bersama (`src/server/app.ts`) sebagai Vercel Node.js serverless function sembari menyajikan hasil build statis Vite dari `dist/`.
- Atur `GEMINI_API_KEY` di **Environment Variables** proyek Vercel Anda bila ingin mengaktifkan `/api/extract`.
- Pada sistem berkas serverless Vercel yang *read-only*, basis data otomatis terisi dari korpus bawaan saat *cold start* dan menyimpan suntingan ke `/tmp/lontarlink_data` yang bersifat sementara (*ephemeral*). Untuk penyimpanan persisten lintas pengguna di produksi, hubungkan basis data eksternal.

---

### Referensi REST API

| Metode | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/overview` | Statistik KPI platform dan riwayat panen terbaru |
| `GET` | `/api/search` | Pencarian berfaset lapisan ganda (`q`, `genre`, `language`, `institution`, `assetType`, `sensitivity`, `matchMode=folded\|raw`) |
| `GET` | `/api/works/:workId` | Detail satu karya kanonik beserta manifestasi, folio terurut, dan asertasi |
| `GET` | `/api/assertions` | Daftar asertasi pengetahuan (opsional `?domain=USADA_REMEDY\|BABAD_GENEALOGY\|TOPONYM`) |
| `POST` | `/api/assertions` | Menambah asertasi pengetahuan hasil kurasi manual |
| `PATCH` | `/api/assertions/:id` | Memperbarui status verifikasi, atribusi peninjau, atau skor keyakinan |
| `DELETE` | `/api/assertions/:id` | Menghapus asertasi |
| `GET` | `/api/manifestations` | Daftar lengkap rantai kepemilikan manifestasi repositori |
| `PATCH` | `/api/manifestations/:id` | Mengubah skor keyakinan kecocokan, metode, atau catatan kurasi |
| `PATCH` | `/api/folios/:folioId` | Menyunting transkripsi diplomatik, status verifikasi, atau peninjau |
| `POST` | `/api/extract` | Ekstraksi triplet terstruktur sisi server dengan Gemini untuk satu folio |
| `POST` | `/api/harvest/anu` | Kueri metadata OAI-PMH DSpace ANU dengan daftar izin anti-SSRF |
| `GET` | `/api/iiif/proxy` | Proxy HTTPS anti-SSRF untuk host manifest IIIF yang disetujui |
| `GET` | `/api/export/crosswalk.csv` | Ekspor metadata padanan terbuka dalam format CSV |
| `GET` | `/api/export/crosswalk.jsonld` | Ekspor katalog padanan terbuka dalam format W3C JSON-LD |
| `GET` | `/api/export/iiif-annotations/:workId` | Ekspor indeks baris folio sebagai IIIF Presentation v2 Annotation List |

#### Daftar Izin Proxy Keluar
Untuk mencegah SSRF, proxy metadata sisi server hanya menerima permintaan HTTPS ke domain institusional yang disetujui:
- **OAI-PMH**: `openresearch-repository.anu.edu.au`
- **Manifest IIIF**: `digitalcollections.universiteitleiden.nl`, `digital.library.sydney.edu.au`, `collectie.wereldmuseum.nl`, `iiif.bodleian.ox.ac.uk`, `gallica.bnf.fr`, `api.dc.library.northwestern.edu`, `iiif.io`

---

### Struktur Proyek

```text
.
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── server.ts                       # Titik masuk Express lokal/Node (middleware Vite & dist/ statis)
├── vercel.json                     # Konfigurasi routing SPA + serverless /api/* untuk Vercel
├── api/
│   └── index.ts                    # Serverless function Vercel yang mengekspor aplikasi Express
├── vite.config.ts
├── tsconfig.json
├── data/
│   └── lontarlink_store.json       # Basis data JSON lokal persisten (terisi otomatis)
└── src/
    ├── main.tsx                    # Titik masuk utama yang dibungkus LanguageProvider
    ├── index.css                   # Tailwind v4, token CSS terang/gelap & palet SVG
    ├── App.tsx                     # Kerangka aplikasi, navigasi, toggle tema & footer
    ├── assets/images/              # Logo merek LontarLink
    ├── types/
    │   └── lontar.ts               # Antarmuka TypeScript relasional inti
    ├── lib/
    │   ├── i18n.tsx                # Kamus terjemahan EN / ID & LanguageProvider
    │   ├── seedData.ts             # Data awal karya naskah, folio & asertasi
    │   └── transliterate.ts        # Pelipatan diakritik, Latin->Aksara Bali & glosarium Kawi
    ├── server/
    │   ├── app.ts                  # Rute API Express bersama (dipakai server.ts & Vercel)
    │   └── store.ts                # Baca/tulis JSON, mesin pencari, KPI & escaping CSV
    └── components/
        ├── TopBar.tsx              # Header, tab navigasi, tombol EN/ID & toggle tema gelap
        ├── CrosswalkView.tsx       # Pencarian, filter faset, tabel padanan & dialog
        ├── WorkbenchView.tsx       # Panel baca layar terbelah, editor OCR, BYO-PDF & ekstraksi
        ├── PalmLeafViewer.tsx      # Penampil kanvas lontar sadar-DPR dengan filter kontras
        ├── UsadaExplorerView.tsx   # Grafik SVG etnobotani tripartit & pemeriksa sitasi
        ├── BabadExplorerView.tsx   # Peta SVG WGS-84 Bali–Lombok & silsilah dinasti
        ├── GovernanceView.tsx      # Dinding api lisensi, ekspor & buku besar asal-usul
        └── AboutView.tsx           # Atribusi, latar belakang & standar terbuka
```

---

### Tata Kelola Hukum, Etis & Budaya

1. **Dinding Api Hak Cipta & Lisensi**: Citra IIIF domain publik dirujuk langsung dari Leiden, Sydney, dan Wereldmuseum. Rekod ANU HKS yang bertanda *khusus riset* hanya menampilkan metadata bibliografi, ID padanan, asertasi terstruktur, dan tautan handle langsung; pembacaan teks penuh didukung melalui pemuatan BYO-PDF lokal di sisi klien.
2. **Sensitivitas Budaya (*Sakral / Tenget*)**: Setiap naskah memiliki tingkat sensitivitas eksplisit (`Open`, `Contextualized`, `Restricted Ritual Text`). Naskah ritual terbatas menampilkan gerbang persetujuan penjagaan adat sebelum dapat ditelaah.
3. **Asal-Usul & Atribusi**: Setiap rekod dan triplet yang diekstraksi menyimpan *griya*/desa asal, catatan akuisisi arsip, kredit juru ketik/pemeriksa, dan handle repositori. Hasil ekstraksi otomatis selalu diberi label verifikasi hingga ditinjau manusia.
4. **Lisensi Metadata Padanan Terbuka**: Dokumen katalog metadata padanan yang diekspor berlisensi **CC BY 4.0** (citra sumber dan transkripsi pihak ketiga terbatas tetap tunduk pada ketentuan masing-masing institusi).

---

### Kredit & Pengelola

- **Digagas & Dikelola Oleh**: **Adnuri Mohamidi** (`adnuri.mohamidi@gmail.com`)
- Dibangun dengan bantuan **Google AI Studio**
