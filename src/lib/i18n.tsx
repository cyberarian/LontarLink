import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Locale = 'en' | 'id';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

const EN = {
  // Navigation & shell
  'nav.crosswalk': 'Crosswalk',
  'nav.workbench': 'Workbench',
  'nav.usada': 'Usada',
  'nav.babad': 'Babad',
  'nav.governance': 'Governance',
  'nav.about': 'About',
  'nav.byopdf': 'BYO-PDF',
  'nav.skip': 'Skip to main content',
  'nav.toggleThemeDark': 'Switch to dark theme',
  'nav.toggleThemeLight': 'Switch to light theme',
  'nav.toggleLang': 'Switch language between English and Bahasa Indonesia',
  'footer.tagline':
    'LontarLink — Non-redistributive metadata & IIIF crosswalk for Balinese and Old Javanese palm-leaf manuscripts.',
  'footer.csv': 'Crosswalk CSV',
  'footer.jsonld': 'JSON-LD',
  'footer.provenance': 'Provenance & Licensing',

  // Crosswalk View
  'cw.kicker': 'Dutch–Australian Balinese & Kawi Manuscript Concordance',
  'cw.title': 'Lontar–Latin Crosswalk & Discovery Index',
  'cw.subtitle':
    'Unify public-domain IIIF palm-leaf holdings from Leiden University Libraries, the University of Sydney, and Wereldmuseum with non-redistributive ANU Hooykaas–Ketut Sangka (HKS) metadata and diacritic-tolerant search.',
  'cw.harvestBtn': 'Harvest ANU OAI-PMH',
  'cw.kpiCoverage': 'Cross-repository crosswalk coverage',
  'cw.kpiRecall': 'Diacritic-folded recall gain on Kawi/Dutch variants',
  'cw.kpiIntegrity': 'Verified item handles & guides',
  'cw.kpiVerified': 'Scholar-verified Usada & Babad assertions',
  'cw.searchPlaceholder':
    'Search titles, shelfmarks (Or. 4123, HKS 1331, TM-3798-5), or passages (pramana, kunyit, goesti, tjatur)...',
  'cw.modeFolded': 'Diacritic-Folded',
  'cw.modeRaw': 'Exact Raw',
  'cw.tryExamples': 'Try orthography queries:',
  'cw.filters': 'Filters',
  'cw.reset': 'Reset',
  'cw.genre': 'Genre',
  'cw.allGenres': 'All Genres',
  'cw.language': 'Language',
  'cw.repository': 'Repository',
  'cw.assetAvailability': 'Asset Availability',
  'cw.culturalSensitivity': 'Cultural Sensitivity',
  'cw.allAccessTiers': 'All Access Tiers',
  'cw.openWorkbench': 'Open Workbench',
  'cw.curate': 'Curate',
  'cw.handle': 'Handle',
  'cw.guideLink': 'Guide',
  'cw.portalLink': 'Portal',
  'cw.statusHandle': 'Verified Handle',
  'cw.statusGuide': 'Collection Guide',
  'cw.statusPortal': 'Repository Portal',
  'cw.statusPending': 'Pending Verification',
  'cw.publicDomain': 'Public Domain',
  'cw.researchOnly': 'Research Only (Deep Link)',
  'cw.noMatches': 'No matching manuscripts found',
  'cw.switchFolded': 'Switch to Diacritic-Folded',
  'cw.clearFilters': 'Clear All Filters',
  'cw.thRepo': 'Repository',
  'cw.thShelfmark': 'Shelfmark',
  'cw.thAsset': 'Asset & License',
  'cw.thProvenance': 'Provenance (Griya / Checker)',
  'cw.thMatch': 'Match',
  'cw.thActions': 'Actions',
  'cw.modalCurateTitle': 'Manual Crosswalk Curation',
  'cw.modalHarvestTitle': 'ANU DSpace OAI-PMH Harvester',
  'cw.modalHarvestSub':
    'Harvests Dublin Core bibliographic metadata only — no PDF binaries are stored.',
  'cw.cancel': 'Cancel',
  'cw.close': 'Close',
  'cw.saveOverride': 'Save Override',
  'cw.runHarvest': 'Run OAI-PMH Query',

  // Workbench View
  'wb.kicker': 'Leaf-to-Latin Workbench',
  'wb.loadPdf': 'Load ANU BYO-PDF',
  'wb.tabDiplomatic': 'Latin Diplomatic',
  'wb.tabAscii': 'Canonical ASCII',
  'wb.tabAksara': 'Aksara Bali',
  'wb.tabParallel': 'Parallel',
  'wb.extract': 'Extract Triplets',
  'wb.edit': 'Edit',
  'wb.glossaryHint': 'Click dotted words for Kawi–Balinese gloss',
  'wb.sacredTitle': 'Customary Custodianship Notice',
  'wb.sacredAck': 'Acknowledge & Consult for Research',
  'wb.assertionsHeading': 'Extracted Knowledge Assertions on Folio',
  'wb.noAssertions':
    'No assertions recorded for this leaf yet. Use Extract Triplets above to propose structured candidates.',
  'wb.byoTitle': 'Local BYO-PDF Workspace (Non-Redistributive Client Parsing)',
  'wb.byoDesc':
    'Drop an ANU Hooykaas–Ketut Sangka PDF downloaded directly from ANU Open Research. Text extraction runs entirely inside your browser via PDF.js—no file bytes ever leave your device or reach our server.',
  'wb.choosePdf': 'Choose Local HKS PDF',
  'wb.origin': 'Origin:',
  'wb.custodian': 'Custodian:',
  'wb.saveRevision': 'Save Revision',

  // Usada View
  'us.kicker': 'Structured Knowledge Extraction · Module 4',
  'us.title': 'Usada Ethnobotany Explorer',
  'us.subtitle':
    'Verifiable botanical triplets connecting traditional Balinese diagnostic conditions, medicinal plants (taru) linked to GBIF taxa, and preparation methods—every assertion tied directly to folio provenance and human verification.',
  'us.disclaimer':
    'Historical cultural heritage documentation only; not medical or clinical advice.',
  'us.placeholder': 'Filter by symptom, plant, Latin taxon, or manuscript...',
  'us.colCondition': 'Condition / Symptom',
  'us.colPlant': 'Medicinal Plant / Material',
  'us.colPrep': 'Preparation & Application',
  'us.inspector': 'Citation Inspector',
  'us.excerpt': 'Verbatim Folio Excerpt',
  'us.reviewer': 'Reviewer Attribution',
  'us.verify': 'Verify',
  'us.dispute': 'Dispute',
  'us.resetBtn': 'Reset',
  'us.inspectFolio': 'Inspect Folio',
  'us.ledgerTitle': 'Structured Remedy Ledger',

  // Babad View
  'bb.kicker': 'Prosopography & Historical Geography · Module 4',
  'bb.title': 'Babad Lineage & Bali–Lombok Map',
  'bb.subtitle':
    'Historical figures bearing royal and priestly titles (Dalem, I Gusti, Ida, Mpu), genealogical links, and scriptoria mapped across Bali and Lombok coordinates with verbatim folio citations.',
  'bb.tabMap': 'Historical Map',
  'bb.tabLineage': 'Genealogical Graph',
  'bb.mapTitle': 'Bali & Lombok Historical Sites (WGS-84 Projection)',
  'bb.lineageTitle': 'Royal & Priestly Lineages',
  'bb.lineageHint':
    'Click any relationship card to inspect its folio citation and verify attribution.',
  'bb.siteLedger': 'Georeferenced Site Ledger',
  'bb.openFolio': 'Open Folio',

  // Governance View
  'gv.kicker': 'Ethical, Legal & Cultural Governance · Open Release',
  'gv.title': 'Provenance Ledger & Open Crosswalk Data',
  'gv.subtitle':
    'LontarLink operates as a non-redistributive metadata and IIIF alignment layer respecting ANU’s research-only license on HKS PDFs and Balinese customary restrictions on sacred ritual manuscripts.',
  'gv.pillar1Title': 'Copyright & Licensing Firewall',
  'gv.pillar2Title': 'Sakral / Tenget Sensitivity Protocol',
  'gv.pillar3Title': 'Chain-of-Custody Attribution',
  'gv.exportsTitle': 'Open Crosswalk Exports & Endpoints',
  'gv.exportsDesc':
    'Download the open metadata concordance in CSV, W3C JSON-LD, or IIIF Presentation v2 Annotation List format. No restricted PDF content is included.',
  'gv.dlCsv': 'Download CSV',
  'gv.dlJsonld': 'Download JSON-LD',
  'gv.dlIiif': 'Sample IIIF Annotations',
  'gv.kpiHeading': 'Platform Benchmark Indicators',
  'gv.ledgerHeading': 'Chain-of-Custody Ledger',
  'gv.allHoldings': 'All Holdings',

  // About View
  'ab.kicker': 'About the Platform',
  'ab.title': 'About LontarLink',
  'ab.lead':
    'LontarLink is a provenance-first digital humanities platform that unifies Dutch and Australian holdings of Balinese and Old Javanese (Kawi) palm-leaf manuscripts (lontar) through a non-redistributive metadata and IIIF crosswalk—pairing public-domain image streams with diacritic-tolerant search and structured ethnobotanical and historical knowledge extraction.',
  'ab.statWorks': 'Canonical works',
  'ab.statRecords': 'Crosswalked records',
  'ab.statFolios': 'Aligned folio leaves',
  'ab.statAssertions': 'Knowledge assertions',
  'ab.conceptionTitle': 'Conception & Maintenance',
  'ab.conceivedByLabel': 'Conceived By & Maintainer',
  'ab.whyTitle': 'Why LontarLink Exists',
  'ab.whyP1':
    'Digital heritage assets for Balinese and Old Javanese palm-leaf manuscripts have long been separated across continents and scripts. Leiden University Libraries, the University of Sydney, and Wereldmuseum steward high-resolution public-domain scans of incised Aksara Bali leaves, while the Australian National University holds thousands of romanized Latin transcriptions from the Hooykaas–Ketut Sangka (HKS) project under research-only access terms.',
  'ab.whyP2':
    'LontarLink bridges those holdings without re-hosting restricted files: it maps shelfmark concordances, normalizes 1970s–1990s typewriter diacritics and Dutch-era spellings, enables client-side BYO-PDF alignment alongside deep-zoom palm-leaf canvases, and keeps every extracted Usada remedy and Babad lineage tied to verifiable institutional handles and human review.',
  'ab.collectionsTitle': 'Collections & Open Standards',
  'ab.reposHeading': 'Referenced Repositories',
  'ab.techHeading': 'Technical Foundations',
  'ab.ctaCrosswalk': 'Explore Crosswalk Index',
  'ab.ctaGovernance': 'View Governance & Licensing',
} as const;

export type TranslationKey = keyof typeof EN;

const ID: Record<TranslationKey, string> = {
  // Navigation & shell
  'nav.crosswalk': 'Padanan',
  'nav.workbench': 'Meja Baca',
  'nav.usada': 'Usada',
  'nav.babad': 'Babad',
  'nav.governance': 'Tata Kelola',
  'nav.about': 'Tentang',
  'nav.byopdf': 'BYO-PDF',
  'nav.skip': 'Lewati ke konten utama',
  'nav.toggleThemeDark': 'Beralih ke tema gelap',
  'nav.toggleThemeLight': 'Beralih ke tema terang',
  'nav.toggleLang': 'Ganti bahasa antara English dan Bahasa Indonesia',
  'footer.tagline':
    'LontarLink — Metadata non-redistributif dan padanan IIIF untuk naskah lontar Bali dan Jawa Kuna.',
  'footer.csv': 'CSV Padanan',
  'footer.jsonld': 'JSON-LD',
  'footer.provenance': 'Asal-Usul & Lisensi',

  // Crosswalk View
  'cw.kicker': 'Konkordansi Naskah Bali & Kawi Belanda–Australia',
  'cw.title': 'Indeks Padanan & Penemuan Lontar–Latin',
  'cw.subtitle':
    'Menyatukan koleksi lontar IIIF domain publik dari Perpustakaan Universitas Leiden, Universitas Sydney, dan Wereldmuseum dengan metadata ANU Hooykaas–Ketut Sangka (HKS) non-redistributif serta pencarian toleran diakritik.',
  'cw.harvestBtn': 'Panen OAI-PMH ANU',
  'cw.kpiCoverage': 'Cakupan padanan lintas repositori',
  'cw.kpiRecall': 'Peningkatan temuan ejaan diakritik Kawi/Belanda',
  'cw.kpiIntegrity': 'Handle item & panduan terverifikasi',
  'cw.kpiVerified': 'Asertasi Usada & Babad terverifikasi pakar',
  'cw.searchPlaceholder':
    'Cari judul, nomor kode (Or. 4123, HKS 1331, TM-3798-5), atau kutipan (pramana, kunyit, goesti, tjatur)...',
  'cw.modeFolded': 'Lipat Diakritik',
  'cw.modeRaw': 'Teks Mentah',
  'cw.tryExamples': 'Coba kueri ortografi:',
  'cw.filters': 'Saring',
  'cw.reset': 'Atur Ulang',
  'cw.genre': 'Genre',
  'cw.allGenres': 'Semua Genre',
  'cw.language': 'Bahasa',
  'cw.repository': 'Repositori',
  'cw.assetAvailability': 'Ketersediaan Aset',
  'cw.culturalSensitivity': 'Sensitivitas Budaya',
  'cw.allAccessTiers': 'Semua Tingkat Akses',
  'cw.openWorkbench': 'Buka Meja Baca',
  'cw.curate': 'Kurasi',
  'cw.handle': 'Handle',
  'cw.guideLink': 'Panduan',
  'cw.portalLink': 'Portal',
  'cw.statusHandle': 'Handle Terverifikasi',
  'cw.statusGuide': 'Panduan Koleksi',
  'cw.statusPortal': 'Portal Repositori',
  'cw.statusPending': 'Menunggu Verifikasi',
  'cw.publicDomain': 'Domain Publik',
  'cw.researchOnly': 'Khusus Riset (Tautan Langsung)',
  'cw.noMatches': 'Tidak ada naskah yang cocok',
  'cw.switchFolded': 'Beralih ke Lipat Diakritik',
  'cw.clearFilters': 'Hapus Semua Filter',
  'cw.thRepo': 'Repositori',
  'cw.thShelfmark': 'Nomor Kode',
  'cw.thAsset': 'Aset & Lisensi',
  'cw.thProvenance': 'Asal-Usul (Griya / Pemeriksa)',
  'cw.thMatch': 'Kecocokan',
  'cw.thActions': 'Tindakan',
  'cw.modalCurateTitle': 'Kurasi Manual Padanan Naskah',
  'cw.modalHarvestTitle': 'Pemanen OAI-PMH DSpace ANU',
  'cw.modalHarvestSub':
    'Hanya memanen metadata bibliografi Dublin Core — tidak ada berkas PDF yang disimpan.',
  'cw.cancel': 'Batal',
  'cw.close': 'Tutup',
  'cw.saveOverride': 'Simpan Perubahan',
  'cw.runHarvest': 'Jalankan Kueri OAI-PMH',

  // Workbench View
  'wb.kicker': 'Meja Baca Lontar-ke-Latin',
  'wb.loadPdf': 'Muat BYO-PDF ANU',
  'wb.tabDiplomatic': 'Latin Diplomatik',
  'wb.tabAscii': 'ASCII Kanonik',
  'wb.tabAksara': 'Aksara Bali',
  'wb.tabParallel': 'Paralel',
  'wb.extract': 'Ekstrak Triplet',
  'wb.edit': 'Sunting',
  'wb.glossaryHint': 'Klik kata bertitik untuk glosarium Kawi–Bali',
  'wb.sacredTitle': 'Pemberitahuan Penjagaan Adat',
  'wb.sacredAck': 'Pahami & Konsultasi untuk Riset',
  'wb.assertionsHeading': 'Asertasi Pengetahuan pada Lembar',
  'wb.noAssertions':
    'Belum ada asertasi untuk lembar ini. Gunakan Ekstrak Triplet di atas untuk mengusulkan kandidat terstruktur.',
  'wb.byoTitle': 'Ruang Kerja BYO-PDF Lokal (Pemrosesan Klien Non-Redistributif)',
  'wb.byoDesc':
    'Muat PDF ANU Hooykaas–Ketut Sangka yang diunduh langsung dari ANU Open Research. Ekstraksi teks berjalan sepenuhnya di peramban melalui PDF.js—byte berkas tidak pernah meninggalkan perangkat Anda atau dikirim ke server kami.',
  'wb.choosePdf': 'Pilih PDF HKS Lokal',
  'wb.origin': 'Asal:',
  'wb.custodian': 'Penjaga:',
  'wb.saveRevision': 'Simpan Revisi',

  // Usada View
  'us.kicker': 'Ekstraksi Pengetahuan Terstruktur · Modul 4',
  'us.title': 'Penjelajah Etnobotani Usada',
  'us.subtitle':
    'Triplet botani yang dapat diverifikasi, menghubungkan kondisi diagnostik tradisional Bali, tanaman obat (taru) yang ditautkan ke takson GBIF, dan metode penyiapan—setiap asertasi terhubung langsung ke asal-usul folio dan verifikasi manusia.',
  'us.disclaimer':
    'Dokumentasi warisan budaya historis semata; bukan saran medis atau klinis.',
  'us.placeholder': 'Saring gejala, tanaman, nama Latin, atau naskah...',
  'us.colCondition': 'Kondisi / Gejala',
  'us.colPlant': 'Tanaman / Bahan Obat',
  'us.colPrep': 'Peracikan & Penggunaan',
  'us.inspector': 'Pemeriksa Sitasi',
  'us.excerpt': 'Kutipan Verbatim Lembar',
  'us.reviewer': 'Atribusi Peninjau',
  'us.verify': 'Verifikasi',
  'us.dispute': 'Sanggah',
  'us.resetBtn': 'Atur Ulang',
  'us.inspectFolio': 'Periksa Lembar',
  'us.ledgerTitle': 'Buku Besar Ramuan Terstruktur',

  // Babad View
  'bb.kicker': 'Prosopografi & Geografi Historis · Modul 4',
  'bb.title': 'Silsilah Babad & Peta Bali–Lombok',
  'bb.subtitle':
    'Tokoh historis bergelar kerajaan dan kependetaan (Dalem, I Gusti, Ida, Mpu), tautan silsilah, serta lokasi skriptorium yang dipetakan pada koordinat Bali dan Lombok beserta sitasi lembar verbatim.',
  'bb.tabMap': 'Peta Historis',
  'bb.tabLineage': 'Grafik Silsilah',
  'bb.mapTitle': 'Situs Historis Bali & Lombok (Proyeksi WGS-84)',
  'bb.lineageTitle': 'Silsilah Kerajaan & Griya',
  'bb.lineageHint':
    'Klik kartu relasi mana pun untuk memeriksa sitasi lembar dan memverifikasi atribusi.',
  'bb.siteLedger': 'Buku Besar Situs Georeferensi',
  'bb.openFolio': 'Buka Lembar',

  // Governance View
  'gv.kicker': 'Tata Kelola Etis, Hukum & Budaya · Rilis Terbuka',
  'gv.title': 'Buku Besar Asal-Usul & Data Padanan Terbuka',
  'gv.subtitle':
    'LontarLink beroperasi sebagai lapisan metadata dan penyelarasan IIIF non-redistributif yang menghormati lisensi khusus riset ANU untuk PDF HKS serta pembatasan adat Bali atas naskah ritual sakral.',
  'gv.pillar1Title': 'Perlindungan Hak Cipta & Lisensi',
  'gv.pillar2Title': 'Protokol Sensitivitas Sakral / Tenget',
  'gv.pillar3Title': 'Atribusi Rantai Penguasaan',
  'gv.exportsTitle': 'Ekspor & Endpoint Padanan Terbuka',
  'gv.exportsDesc':
    'Unduh konkordansi metadata terbuka dalam format CSV, W3C JSON-LD, atau IIIF Presentation v2 Annotation List. Tidak ada konten PDF terbatas yang disertakan.',
  'gv.dlCsv': 'Unduh CSV',
  'gv.dlJsonld': 'Unduh JSON-LD',
  'gv.dlIiif': 'Contoh Anotasi IIIF',
  'gv.kpiHeading': 'Indikator Tolok Ukur Platform',
  'gv.ledgerHeading': 'Buku Besar Rantai Penguasaan',
  'gv.allHoldings': 'Semua Koleksi',

  // About View
  'ab.kicker': 'Tentang Platform',
  'ab.title': 'Tentang LontarLink',
  'ab.lead':
    'LontarLink adalah platform humaniora digital yang mengutamakan asal-usul. Platform ini menyatukan koleksi naskah lontar Bali dan Jawa Kuna (Kawi) di Belanda dan Australia melalui padanan metadata dan IIIF non-redistributif, dengan memadukan aliran citra domain publik, pencarian yang toleran terhadap diakritik, serta ekstraksi pengetahuan etnobotani dan sejarah yang terstruktur.',
  'ab.statWorks': 'Karya kanonik',
  'ab.statRecords': 'Rekod terpadankan',
  'ab.statFolios': 'Lembar folio selaras',
  'ab.statAssertions': 'Asertasi pengetahuan',
  'ab.conceptionTitle': 'Konsep & Pemeliharaan',
  'ab.conceivedByLabel': 'Digagas & Dikelola Oleh',
  'ab.whyTitle': 'Mengapa LontarLink Hadir',
  'ab.whyP1':
    'Aset warisan digital naskah lontar Bali dan Jawa Kuna telah lama terpisah lintas benua dan aksara. Perpustakaan Universitas Leiden, Universitas Sydney, dan Wereldmuseum mengelola pindaian domain publik beresolusi tinggi atas daun lontar beraksara Bali yang dipahat, sementara Australian National University menyimpan ribuan transkripsi Latin dari proyek Hooykaas–Ketut Sangka (HKS) dengan ketentuan akses khusus riset.',
  'ab.whyP2':
    'LontarLink menjembatani koleksi tersebut tanpa menghosting ulang berkas terbatas: memetakan padanan nomor kode, menormalkan diakritik mesin tik dari 1970-an hingga 1990-an dan ejaan era Belanda, memungkinkan penyelarasan BYO-PDF di sisi klien berdampingan dengan kanvas lontar yang dapat diperbesar, serta menautkan setiap ramuan Usada dan silsilah Babad ke handle institusional yang dapat diverifikasi dan ditinjau manusia.',
  'ab.collectionsTitle': 'Koleksi & Standar Terbuka',
  'ab.reposHeading': 'Repositori Rujukan',
  'ab.techHeading': 'Fondasi Teknis',
  'ab.ctaCrosswalk': 'Jelajahi Indeks Padanan',
  'ab.ctaGovernance': 'Lihat Tata Kelola & Lisensi',
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('lontarlink_lang');
      return saved === 'id' ? 'id' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem('lontarlink_lang', locale);
    } catch {
      // Ignore storage failures
    }
  }, [locale]);

  const setLocale = (next: Locale) => setLocaleState(next);
  const toggleLocale = () => setLocaleState((prev) => (prev === 'en' ? 'id' : 'en'));
  const t = (key: TranslationKey): string => (locale === 'id' ? ID[key] : EN[key]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within LanguageProvider');
  return ctx;
}
