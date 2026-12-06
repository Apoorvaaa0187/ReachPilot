
import { useEffect, useState } from 'react';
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
  go
}: {
  page: Page;
  go: (p: Page) => void;
}) {
  const [verified, setVerified] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [selected, setSelected] = useState<Founder | null>(null);
  const [sent, setSent] = useState<string[]>([]);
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
        console.error('Failed to load saved profile:', error);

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

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  };

  const user = JSON.parse(
    localStorage.getItem('rp-user') || '{"name":"Builder"}'
  );

  return (
    <div className="workspace">
      <Sidebar page={page} go={go} />

      <main className="work-main">
        <div className="work-top">
          <span>Your next chapter, in progress.</span>
          <button>
            {user.name || 'Your account'} <ChevronDown size={13} />
          </button>
        </div>

        <div className="work-content">
            {page === 'startups' && (
  <StartupDiscoveryPage notify={notify} />
)}
          <div className="verify-banner">
            {verified
              ? 'Your email is verified. AI matching and test sending are unlocked.'
              : 'Verify your email to unlock AI analysis, matching and test sending.'}

            <button
              onClick={() =>
                notify('Verification email is not connected in this demo.')
              }
            >
              Resend link
            </button>

            <button
              onClick={() => {
                setVerified(true);
                notify('Demo email marked as verified.');
              }}
            >
              I've verified
            </button>
          </div>

          {page === 'profile' && (
            <ProfilePage
              verified={verified}
              notify={notify}
              onSaved={() => setProfileSaved(true)}
            />
          )}

          {page === 'discover' && (
            <DiscoverPage
              onSelect={setSelected}
              profileSaved={profileSaved}
              notify={notify}
            />
          )}

          {page === 'studio' && (
            <StudioPage
              founder={selected}
              onChangeFounder={() => go('discover')}
              onSent={name => setSent(old => [...old, name])}
              notify={notify}
              userName={user.name || 'Builder'}
            />
          )}

          {page === 'tracker' && (
            <TrackerPage
              sent={sent}
              onRemove={index =>
                setSent(old => old.filter((_, i) => i !== index))
              }
              go={go}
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

            <Button onClick={() => go('studio')}>
              Create an introduction <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
