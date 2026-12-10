import React, { useEffect, useState } from 'react';
import { manager } from './services/store';
import { THEMES, LAYOUTS } from './data/libraries';
import type { Page } from './types';
import { CharactersPage, WorldsPage, StylesPage } from './pages/studios';
import { FramesPage, ScenePage, StoriesPage, ProjectsPage } from './pages/create';
import { DashboardPage, AIHubPage, GalleryPage, SettingsPage, AuthPage } from './pages/hub';
import { useI18n } from './i18n';
import { LanguageSwitcher } from './components/ui';

const NAV: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'characters', label: 'Character Studio', icon: '◈' },
  { id: 'worlds', label: 'World Studio', icon: '⌂' },
  { id: 'styles', label: 'Style Lab', icon: '✦' },
  { id: 'frames', label: 'Frame Studio', icon: '▣' },
  { id: 'scene', label: 'Scene Builder', icon: '▤' },
  { id: 'stories', label: 'Story Studio', icon: '✎' },
  { id: 'aihub', label: 'AI Hub', icon: '⌘' },
  { id: 'gallery', label: 'My Universe', icon: '▦' },
  { id: 'projects', label: 'Projects', icon: '▥' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function App() {
  const { t } = useI18n();
  const [, force] = useState(0);
  const [page, setPage] = useState<Page>('dashboard');
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => manager.subscribe(() => force(x => x + 1)), []);
  useEffect(() => { manager.restore(); force(x => x + 1); }, []);
  useEffect(() => {
    document.title = t('MY AI UNIVERSE — Character & Cinematic Creation Studio');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('Personal AI Character, World & Cinematic Creation Studio'));
  }, [t]);

  const user = manager.user;
  const prefs = manager.data.preferences;
  const theme = THEMES.find(t => t.id === prefs.theme) || THEMES[0];
  const layout = LAYOUTS.find(l => l.id === prefs.layout) || LAYOUTS[0];

  if (!user) {
    return (
      <div className={`app theme-${theme.id} layout-${layout.id}`}>
        <AuthPage />
      </div>
    );
  }

  const go = (p: Page) => { setPage(p); setMobileNav(false); window.scrollTo({ top: 0 }); };

  return (
    <div className={`app theme-${theme.id} layout-${layout.id}`}>
      <div className="shell">
        <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
          <div className="brand">✦ MY AI UNIVERSE</div>
          <nav>
            {NAV.map(n => (
              <button key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => go(n.id)}>
                <span className="nav-icon">{n.icon}</span>{t(n.label)}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="user-chip">
              <span className="avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </div>
            </div>
            <button className="btn btn-sm btn-block" onClick={() => manager.logout()}>{t('Log out')}</button>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <button className="icon-btn burger" onClick={() => setMobileNav(!mobileNav)} aria-label={t('Menu')}>☰</button>
            <div className="topbar-title">{t(NAV.find(n => n.id === page)?.label || 'Dashboard')}</div>
            <div className="topbar-controls">
              <LanguageSwitcher />
              <select className="input input-sm" value={prefs.theme} onChange={e => manager.setPreferences({ theme: e.target.value })} title={t('Color theme')}>
                {THEMES.map(theme => <option key={theme.id} value={theme.id}>{t(theme.name)}</option>)}
              </select>
              <select className="input input-sm" value={prefs.layout} onChange={e => manager.setPreferences({ layout: e.target.value })} title={t('Layout')}>
                {LAYOUTS.map(layout => <option key={layout.id} value={layout.id}>{t(layout.name)}</option>)}
              </select>
            </div>
          </header>
          <main className="content">
            {page === 'dashboard' && <DashboardPage go={go} />}
            {page === 'characters' && <CharactersPage />}
            {page === 'worlds' && <WorldsPage />}
            {page === 'styles' && <StylesPage />}
            {page === 'frames' && <FramesPage />}
            {page === 'scene' && <ScenePage />}
            {page === 'stories' && <StoriesPage />}
            {page === 'aihub' && <AIHubPage />}
            {page === 'gallery' && <GalleryPage />}
            {page === 'projects' && <ProjectsPage />}
            {page === 'settings' && <SettingsPage />}
          </main>
        </div>
      </div>
    </div>
  );
}
