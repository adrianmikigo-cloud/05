import React, { useEffect, useState } from 'react';
import { manager } from './services/store';
import { THEMES, LAYOUTS } from './data/libraries';
import type { Page } from './types';
import { CharactersPage, WorldsPage, StylesPage } from './pages/studios';
import { FramesPage, ScenePage, StoriesPage, ProjectsPage } from './pages/create';
import { DashboardPage, AIHubPage, GalleryPage, SettingsPage, AuthPage } from './pages/hub';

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
  const [, force] = useState(0);
  const [page, setPage] = useState<Page>('dashboard');
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => manager.subscribe(() => force(x => x + 1)), []);
  useEffect(() => { manager.restore(); force(x => x + 1); }, []);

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
                <span className="nav-icon">{n.icon}</span>{n.label}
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
            <button className="btn btn-sm btn-block" onClick={() => manager.logout()}>Log out</button>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <button className="icon-btn burger" onClick={() => setMobileNav(!mobileNav)} aria-label="Menu">☰</button>
            <div className="topbar-title">{NAV.find(n => n.id === page)?.label}</div>
            <div className="topbar-controls">
              <select className="input input-sm" value={prefs.theme} onChange={e => manager.setPreferences({ theme: e.target.value })} title="Color theme">
                {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select className="input input-sm" value={prefs.layout} onChange={e => manager.setPreferences({ layout: e.target.value })} title="Layout">
                {LAYOUTS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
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
