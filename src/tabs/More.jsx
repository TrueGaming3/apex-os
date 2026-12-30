import React from 'react';
import { ChevronLeft, ChevronRight, ChartLine, SlidersHorizontal, User, Bot, HeartPulse, Lock, Database, Info, NotebookPen, Mic, Sparkles, Smartphone, CalendarDays, Gamepad2, Activity } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { IconBtn } from '../components/ui.jsx';
import { Switchboard, PatternsCard, TrendsCard, YearCard, JournalCard } from './insights/InsightsTab.jsx';
import { ProfileCard, AICard, GeminiCard, UsdaCard, HealthCard, PrivacyCard, VaultCard, AboutCard } from './insights/Settings.jsx';
import { SiriCard } from './insights/Siri.jsx';
import { IphoneGuideCard } from './insights/IphoneGuide.jsx';
import { AutopilotSettings } from '../components/Autopilot.jsx';
import { CalendarSettings } from '../components/Calendar.jsx';
import { StravaSettings } from '../components/Strava.jsx';
import { HealthImportCard } from '../components/HealthImport.jsx';
import { HeaderCard } from './today/HeaderCard.jsx';
import { WeatherSetting } from '../components/Weather.jsx';
import { GameSettings } from '../components/Game.jsx';

export const PAGES = [
  ['insights', 'Insights', 'Trends, patterns, streak and XP', ChartLine, '#0A84FF'],
  ['game', 'Game mode', 'Levels, quests, bosses and what slacking costs', Gamepad2, '#FFD60A'],
  ['archive', 'Journal archive', 'Search everything you wrote', NotebookPen, '#FFD60A'],
  ['autopilot', 'Autopilot', 'What APEX handles for you, and its log', Sparkles, '#BF5AF2'],
  ['modules', 'Switchboard', 'Turn parts of the app on or off', SlidersHorizontal, '#30D158'],
  ['profile', 'Profile and targets', 'Stats, goals, calories', User, '#0A84FF'],
  ['ai', 'API keys', 'Claude, Gemini (recipe videos) and the USDA food database', Bot, '#BF5AF2'],
  ['calendar', 'Calendar', 'Google and iPhone Calendar on Home, without duplicates', CalendarDays, '#0A84FF'],
  ['iphone', 'iPhone setup guide', 'Siri, Health, alerts, backups and permissions explained', Smartphone, '#64D2FF'],
  ['siri', 'Siri', 'Say “Hey Siri, Tell APEX” to log anything', Mic, '#BF5AF2'],
  ['health', 'Apple Health', 'Sync shortcut and Watch workout import', HeartPulse, '#FF453A'],
  ['strava', 'Strava', 'Needs a paid Strava subscription', Activity, '#FC4C02'],
  ['privacy', 'Privacy PIN', 'Lock the app when it opens', Lock, '#30D158'],
  ['vault', 'Data vault', 'Export, back up, restore', Database, '#FF9F0A'],
  ['about', 'About', 'Version and fine print', Info, '#8E8E93'],
];

export default function More({ page }) {
  const { state } = useStore();
  const { go } = useUI();
  const m = state.settings.enabledModules;
  const p = PAGES.find((x) => x[0] === page);
  return (
    <div className="space-y-4">
      <header className="flex items-center gap-2 pt-2">
        <IconBtn icon={ChevronLeft} label={p ? 'Back to settings' : 'Back to Home'} size={22} onClick={() => (p ? go('more', 'index') : go('home'))} />
        <h1 className="text-[28px] font-bold leading-9">{p ? p[1] : 'Settings'}</h1>
      </header>
      {!p && (
        <ul className="liquid-glass divide-y divide-white/[0.07] overflow-hidden">
          {PAGES.filter((x) => x[0] !== 'archive' || m.daylioAndBearable).map(([key, title, sub, I, color]) => (
            <li key={key}>
              <button type="button" onClick={() => go('more', key)} className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left active:bg-white/5">
                <I size={20} className="shrink-0" style={{ color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-body">{title}</span>
                  <span className="block truncate text-cap text-label2">{sub}</span>
                </span>
                <ChevronRight size={18} className="text-label3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {page === 'insights' && (
        <>
          <HeaderCard />
          <TrendsCard />
          {m.existAndGamification && <PatternsCard />}
          {m.habitHeatmaps && <YearCard />}
        </>
      )}
      {page === 'game' && <GameSettings />}
      {page === 'archive' && <JournalCard />}
      {page === 'autopilot' && <AutopilotSettings />}
      {page === 'modules' && <Switchboard />}
      {page === 'profile' && (
        <>
          <ProfileCard />
          <WeatherSetting />
        </>
      )}
      {page === 'ai' && (
        <>
          <AICard />
          <GeminiCard />
          <UsdaCard />
        </>
      )}
      {page === 'calendar' && <CalendarSettings />}
      {page === 'iphone' && <IphoneGuideCard />}
      {page === 'siri' && <SiriCard />}
      {page === 'health' && (
        <>
          <HealthCard />
          <HealthImportCard />
        </>
      )}
      {page === 'strava' && <StravaSettings />}
      {page === 'privacy' && <PrivacyCard />}
      {page === 'vault' && <VaultCard />}
      {page === 'about' && <AboutCard />}
    </div>
  );
}
