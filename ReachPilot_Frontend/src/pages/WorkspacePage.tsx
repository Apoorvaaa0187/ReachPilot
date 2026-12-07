
import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  MapPin,
  X,
  ArrowRight
} from 'lucide-react';

import type { Founder, Page } from '../types';
import { apiRequest } from '../api';

import Sidebar from '../components/layout/Sidebar';
import Button from '../components/ui/Button';
import ProfilePage from './ProfilePage';
import DiscoverPage from './DiscoverPage';
import StudioPage from './StudioPage';
import TrackerPage from './TrackerPage';
import StartupDiscoveryPage from './StartupDiscoveryPage';
export default function WorkspacePage({
  page,
  go,
  onLogout
}: {
  page: Page;
  go: (p: Page) => void;
  onLogout: () => void;
}) {
  const [profileSaved, setProfileSaved] = useState(false);
  const [selected, setSelected] = useState<Founder | null>(null);
  const [discoveryStartup, setDiscoveryStartup] = useState('');
  const [studioDraftId, setStudioDraftId] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await apiRequest('/profile');

        if (active) {
          setProfileSaved(!!data.profile);
        }
      } catch (error) {
        if (active) {
          setProfileSaved(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  }, []);

  let user = { name: 'Your account' };
  try {
    const storedUser = localStorage.getItem('rp-user');
    if (storedUser) user = { ...user, ...JSON.parse(storedUser) };
  } catch {
    localStorage.removeItem('rp-user');
  }

  return (
    <div className="workspace">
      <Sidebar page={page} go={go} onLogout={onLogout} />

      <main className="work-main">
        <div className="work-top">
          <span>Your next chapter, in progress.</span>
          <button>
            {user.name || 'Your account'} <ChevronDown size={13} />
          </button>
        </div>

        <div className="work-content">
            {page === 'startups' && (
  <StartupDiscoveryPage
    notify={notify}
    onViewFounders={startupName => {
      setDiscoveryStartup(startupName);
      go('discover');
    }}
  />
)}
          <div className="verify-banner">
            Email verification and email sending are not connected. Profile editing, discovery and saved drafts are available.
          </div>

          {page === 'profile' && (
            <ProfilePage
              notify={notify}
              onSaved={() => setProfileSaved(true)}
            />
          )}

          {page === 'discover' && (
            <DiscoverPage
              onSelect={founder => { setSelected(founder); setStudioDraftId(''); go('studio'); }}
              profileSaved={profileSaved}
              notify={notify}
              startupFilter={discoveryStartup}
              onClearStartupFilter={() => setDiscoveryStartup('')}
            />
          )}

          {page === 'studio' && (
            <StudioPage
              founder={selected}
              onChangeFounder={() => go('discover')}
              notify={notify}
              userName={user.name || ''}
              draftId={studioDraftId}
            />
          )}

          {page === 'tracker' && (
            <TrackerPage
              go={go}
              onOpenDraft={id => { setStudioDraftId(id); go('studio'); }}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}

      {selected && page === 'discover' && (
        <div
          className="modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <div
            className="founder-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelected(null)}
            >
              <X />
            </button>

            <div className="avatar large">{selected.initials}</div>
            <span className="sector-tag">{selected.sector}</span>
            <h2>{selected.name}</h2>
            <p>{selected.role} · {selected.company}</p>
            <p>{selected.bio}</p>

            <div className="modal-tags">
              {selected.tags.map(tag => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            <p className="modal-location">
              <MapPin size={15} />
              {selected.city}, India
            </p>

            <Button onClick={() => { setStudioDraftId(''); go('studio'); }}>
              Review a draft <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
