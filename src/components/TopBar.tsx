import { Moon, Sun, Upload } from 'lucide-react';
import { useI18n, type TranslationKey } from '../lib/i18n';

export type AppView = 'crosswalk' | 'workbench' | 'usada' | 'babad' | 'governance' | 'about';

interface TopBarProps {
  activeView: AppView;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onOpenByoPdf: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; labelKey: TranslationKey }> = [
  { id: 'crosswalk', labelKey: 'nav.crosswalk' },
  { id: 'workbench', labelKey: 'nav.workbench' },
  { id: 'usada', labelKey: 'nav.usada' },
  { id: 'babad', labelKey: 'nav.babad' },
  { id: 'governance', labelKey: 'nav.governance' },
  { id: 'about', labelKey: 'nav.about' },
];

export const BRAND_LOGO_URL = '/src/assets/images/lontarlink_brand_logo_1798735219993.jpg';

export function TopBar({
  activeView,
  isDark,
  onToggleTheme,
  onNavigate,
  onOpenByoPdf,
}: TopBarProps) {
  const { locale, setLocale, t } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand mark + single-line wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('crosswalk')}
          className="inline-flex min-h-[44px] items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-lapis-ink transition-colors cursor-pointer"
        >
          <img
            src={BRAND_LOGO_URL}
            alt="LontarLink emblem"
            width={30}
            height={30}
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-[30px] w-[30px] rounded-sm object-cover shrink-0 mix-blend-multiply dark:mix-blend-normal dark:bg-[#FAF9F6] dark:p-[2px]"
          />
          <span>LontarLink</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-ink-secondary"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`relative inline-flex min-h-[44px] items-center px-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-ink' : 'hover:text-ink'
                }`}
              >
                {t(item.labelKey)}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[1px] h-[2px] bg-lapis-ink"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language switch, Theme toggle, Primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Bilingual EN / ID segmented control */}
          <div
            role="group"
            aria-label={t('nav.toggleLang')}
            className="inline-flex items-center rounded-md border border-hairline bg-linen p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              onClick={() => setLocale('en')}
              aria-pressed={locale === 'en'}
              className={`min-h-[30px] rounded px-2 py-1 whitespace-nowrap transition-colors cursor-pointer ${
                locale === 'en'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('id')}
              aria-pressed={locale === 'id'}
              className={`min-h-[30px] rounded px-2 py-1 whitespace-nowrap transition-colors cursor-pointer ${
                locale === 'id'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              ID
            </button>
          </div>

          {/* Light / Dark theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t('nav.toggleThemeLight') : t('nav.toggleThemeDark')}
            title={isDark ? t('nav.toggleThemeLight') : t('nav.toggleThemeDark')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors shrink-0 cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Primary action */}
          <button
            type="button"
            onClick={onOpenByoPdf}
            className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-paper hover:bg-lapis hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {t('nav.byopdf')}
          </button>
        </div>
      </div>

      {/* Mobile secondary nav strip keeping sticky header compact */}
      <nav
        aria-label="Mobile sections"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-hairline px-4 text-xs font-medium text-ink-secondary"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              className={`inline-flex min-h-[44px] items-center whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive ? 'border-lapis-ink text-ink' : 'border-transparent text-ink-secondary'
              }`}
            >
              {t(item.labelKey)}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
