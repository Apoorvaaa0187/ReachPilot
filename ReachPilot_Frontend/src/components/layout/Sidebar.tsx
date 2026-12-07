
import { ChartNoAxesColumnIncreasing, LogOut, Mail, Search, UserRound, Building2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Page } from '../../types';
import Brand from './Brand';

const links: [Page, string, ReactNode][] = [
  ['profile', 'My profile', <UserRound />],
  ['discover', 'Discover founders', <Search />],
  ['startups', 'Discover startups', <Building2 />],
  ['studio', 'Outreach studio', <Mail />],
  ['tracker', 'Outreach tracker', <ChartNoAxesColumnIncreasing />]
];

export default function Sidebar({ page, go, onLogout }: { page: Page; go: (p: Page) => void; onLogout: () => void }) {
  return (
    <aside className="sidebar">
      <Brand onClick={() => go('home')} />
      <small className="side-label">YOUR WORKSPACE</small>
      <div className="side-links">
        {links.map(([p, label, icon]) => (
          <button key={p} className={page === p ? 'active' : ''} onClick={() => go(p)}>
            {icon}{label}
          </button>
        ))}
      </div>
      <div className="nudge">
        <small>A LITTLE NUDGE</small>
        <b>Better connections start with your story.</b>
        <button onClick={() => go('profile')}>Complete your profile ↗</button>
      </div>
      <button className="logout" onClick={onLogout}>
        <LogOut size={15} /> Log out
      </button>
    </aside>
  );
}
