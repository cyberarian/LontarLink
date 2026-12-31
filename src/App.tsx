import { useCallback, useEffect, useState } from 'react';
import { BRAND_LOGO_URL, TopBar, type AppView } from './components/TopBar';
import { CrosswalkView } from './components/CrosswalkView';
import { WorkbenchView } from './components/WorkbenchView';
import { UsadaExplorerView } from './components/UsadaExplorerView';
import { BabadExplorerView } from './components/BabadExplorerView';
import { GovernanceView } from './components/GovernanceView';
import { AboutView } from './components/AboutView';
import { useI18n } from './lib/i18n';
import type { HarvestLogEntry, OverviewStats } from './types/lontar';

export default function App() {
  const { t } = useI18n();
  const [activeView, setActiveView] = useState<AppView>('crosswalk');
  const [selectedWorkId, setSelectedWorkId] = useState<string>('w-usada-taru-pramana');
  const [targetFolioLabel, setTargetFolioLabel] = useState<string | undefined>(undefined);
  const [openByoPdfOnMount, setOpenByoPdfOnMount] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#12110F' : '#FAF9F6');
    }
    try {
      localStorage.setItem('lontarlink_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [harvestLogs, setHarvestLogs] = useState<HarvestLogEntry[]>([]);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/overview');
      if (!res.ok) return;
      const data = await res.json();
      setStats(data.stats ?? null);
      setHarvestLogs(data.harvest_logs ?? []);
    } catch {
      // Keep prior stats on transient network error
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleOpenWorkbench = (workId: string, folioLabel?: string) => {
    setSelectedWorkId(workId);
    setTargetFolioLabel(folioLabel);
    setActiveView('workbench');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenByoPdf = () => {
    setActiveView('workbench');
    setOpenByoPdfOnMount(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink transition-colors duration-150">
      {/* Keyboard accessibility skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-lapis focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        {t('nav.skip')}
      </a>

      <TopBar
        activeView={activeView}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenByoPdf={handleOpenByoPdf}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {activeView === 'crosswalk' && (
          <CrosswalkView
            stats={stats}
            harvestLogs={harvestLogs}
            onOpenWorkbench={handleOpenWorkbench}
            onDataChanged={() => void loadOverview()}
          />
        )}

        {activeView === 'workbench' && (
          <WorkbenchView
            selectedWorkId={selectedWorkId}
            initialFolioLabel={targetFolioLabel}
            openByoPdfOnMount={openByoPdfOnMount}
            onByoPdfHandled={() => setOpenByoPdfOnMount(false)}
            onSelectWork={(workId) => {
              setSelectedWorkId(workId);
              setTargetFolioLabel(undefined);
            }}
            onDataChanged={() => void loadOverview()}
          />
        )}

        {activeView === 'usada' && (
          <UsadaExplorerView
            onOpenWorkbench={handleOpenWorkbench}
            onDataChanged={() => void loadOverview()}
          />
        )}

        {activeView === 'babad' && (
          <BabadExplorerView
            onOpenWorkbench={handleOpenWorkbench}
            onDataChanged={() => void loadOverview()}
          />
        )}

        {activeView === 'governance' && <GovernanceView stats={stats} />}

        {activeView === 'about' && (
          <AboutView
            stats={stats}
            onNavigateCrosswalk={() => {
              setActiveView('crosswalk');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onNavigateGovernance={() => {
              setActiveView('governance');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}
      </main>

      <footer className="mt-16 border-t border-hairline bg-paper">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-6 py-7 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={BRAND_LOGO_URL}
              alt="LontarLink emblem"
              width={22}
              height={22}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-[22px] w-[22px] rounded-sm object-cover shrink-0 mix-blend-multiply dark:mix-blend-normal dark:bg-[#FAF9F6] dark:p-[2px]"
            />
            <p className="max-w-[68ch]">{t('footer.tagline')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <a href="/api/export/crosswalk.csv" className="hover:text-ink transition-colors">
              {t('footer.csv')}
            </a>
            <a href="/api/export/crosswalk.jsonld" className="hover:text-ink transition-colors">
              {t('footer.jsonld')}
            </a>
            <button
              type="button"
              onClick={() => {
                setActiveView('governance');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              {t('footer.provenance')}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('about');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              {t('nav.about')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
