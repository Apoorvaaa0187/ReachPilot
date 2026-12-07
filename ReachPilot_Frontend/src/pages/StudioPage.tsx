import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Mail, RefreshCw, Save, Sparkles } from 'lucide-react';
import type { Founder } from '../types';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type SavedDraft = {
  _id: string;
  subject: string;
  body: string;
  status?: string;
  recipientEmail?: string;
  founder?: Record<string, any> | null;
  updatedAt?: string;
  createdAt?: string;
};

const asFounder = (record?: SavedDraft | null): Founder | null => {
  const value = record?.founder;
  if (!value) return null;
  const name = value.founderName || value.name || 'Name not listed';
  return {
    id: value._id || value.id,
    name,
    initials: name.split(/\s+/).map((part: string) => part[0]).join('').slice(0, 2).toUpperCase(),
    role: value.designation || 'Designation not listed',
    company: value.startupName || value.company || 'Startup not listed',
    sector: value.industry || '',
    city: value.location || '',
    bio: value.description || '',
    tags: [...(value.skills || []), ...(value.interests || [])],
    email: value.email || '',
    emailStatus: value.emailStatus || 'unknown',
    linkedinUrl: value.linkedinUrl || '',
    website: value.website || '',
    source: value.source || '',
    sourceUrl: value.sourceUrl || '',
    sourceType: value.sourceType
  };
};

export default function StudioPage({
  founder,
  onChangeFounder,
  notify,
  draftId
}: {
  founder: Founder | null;
  onChangeFounder: () => void;
  notify: (s: string) => void;
  userName: string;
  draftId?: string;
}) {
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savedError, setSavedError] = useState('');
  const [draftFounder, setDraftFounder] = useState<Founder | null>(founder);
  const [draft, setDraft] = useState('');
  const [subject, setSubject] = useState('');
  const [outreachId, setOutreachId] = useState('');
  const [draftStatus, setDraftStatus] = useState('draft');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const activeFounder = draftFounder || founder;

  const loadSavedDrafts = async (openId?: string) => {
    setSavedLoading(true);
    setSavedError('');
    try {
      const data = await apiRequest('/outreach');
      const records: SavedDraft[] = data.outreach || data.data || [];
      setSavedDrafts(records);
      if (openId) {
        const record = records.find(item => item._id === openId);
        if (record) openDraft(record);
        else setSavedError('That saved draft could not be found. Refresh your drafts or choose another one.');
      }
    } catch (cause) {
      setSavedError(cause instanceof Error ? cause.message : 'Could not load saved drafts.');
    } finally {
      setSavedLoading(false);
    }
  };

  useEffect(() => { void loadSavedDrafts(draftId); }, [draftId]);

  const openDraft = (record: SavedDraft) => {
    setOutreachId(record._id);
    setDraftStatus(record.status || 'draft');
    setSubject(record.subject || '');
    setDraft(record.body || '');
    setDraftFounder(asFounder(record));
    setError('');
    setSuccess('Saved draft reopened. You can edit and save your changes.');
  };

  const generateDraft = async () => {
    const founderId = activeFounder?.id;
    if (!founderId) {
      setError('Choose a founder with a saved record before generating a draft.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest('/outreach/generate', {
        method: 'POST',
        body: JSON.stringify({ founderId, ...(outreachId ? { outreachId } : {}) })
      });
      const outreach = data.outreach || data.data || data;
      setOutreachId(outreach._id || outreach.id || '');
      setDraftStatus(outreach.status || 'draft');
      setSubject(outreach.subject || '');
      setDraft(outreach.body || '');
      setDraftFounder(activeFounder);
      const linkedFounder = {
        _id: activeFounder.id,
        founderName: activeFounder.name,
        designation: activeFounder.role,
        startupName: activeFounder.company,
        industry: activeFounder.sector,
        description: activeFounder.bio,
        email: activeFounder.email,
        emailStatus: activeFounder.emailStatus,
        skills: activeFounder.tags,
        linkedinUrl: activeFounder.linkedinUrl,
        website: activeFounder.website,
        source: activeFounder.source,
        sourceUrl: activeFounder.sourceUrl,
        sourceType: activeFounder.sourceType
      };
      const listedDraft = { ...outreach, founder: linkedFounder };
      setSavedDrafts(old => [listedDraft, ...old.filter(item => item._id !== outreach._id)]);
      setSuccess('Draft generated and saved. Review and edit it before use.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not generate the draft.');
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    if (!subject.trim() || !draft.trim()) {
      setError('Add both a subject and an email body before saving.');
      return;
    }
    if (!outreachId) {
      setError('Generate a draft or reopen a saved draft before saving edits.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/outreach/${outreachId}`, {
        method: 'PUT',
        body: JSON.stringify({ subject: subject.trim(), body: draft.trim() })
      });
      const updated = data.outreach || data.data;
      setSavedDrafts(old => old.map(item => item._id === outreachId ? { ...item, ...(updated || {}), founder: item.founder || updated?.founder, subject: subject.trim(), body: draft.trim() } : item));
      setSuccess('Draft changes saved to your account.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this draft.');
    } finally {
      setSaving(false);
    }
  };

  const email = activeFounder?.email?.trim();
  const emailStatusLabel = activeFounder?.emailStatus === 'provider_reported'
    ? 'external verification result reported; review before use'
    : activeFounder?.emailStatus === 'verified'
      ? 'verified record'
      : activeFounder?.emailStatus;
  const selectedSavedDraft = useMemo(() => savedDrafts.some(item => item._id === outreachId) ? outreachId : '', [savedDrafts, outreachId]);

  return (
    <>
      <div className="page-heading">
        <small>03 / MAKE IT PERSONAL</small>
        <h1>Outreach studio</h1>
        <p>Generate a grounded draft, review it, and save your edits. Sending is disabled.</p>
      </div>

      <div className="studio-grid">
        <section className="panel compose-panel">
          <div className="draft-library">
            <label htmlFor="saved-draft">Reopen a saved draft</label>
            <select id="saved-draft" value={selectedSavedDraft} disabled={savedLoading || savedDrafts.length === 0} onChange={event => {
              const record = savedDrafts.find(item => item._id === event.target.value);
              if (record) openDraft(record);
            }}>
              <option value="">{savedLoading ? 'Loading saved drafts…' : savedDrafts.length ? 'Choose a draft' : 'No saved drafts yet'}</option>
              {savedDrafts.map(item => <option key={item._id} value={item._id}>{item.subject || 'Untitled draft'} · {item.founder?.founderName || 'Founder'} at {item.founder?.startupName || 'startup'}</option>)}
            </select>
            <button type="button" className="icon-button" aria-label="Refresh saved drafts" disabled={savedLoading} onClick={() => void loadSavedDrafts()}><RefreshCw size={15} /></button>
          </div>
          {savedError && <p className="profile-message error" role="alert">{savedError}</p>}

          {activeFounder ? <>
            <div className="selected-founder">
              <div className="avatar">{activeFounder.initials}</div>
              <div>
                <b>{activeFounder.name}</b>
                <span>{activeFounder.role} · {activeFounder.company}</span>
              </div>
              <button type="button" onClick={onChangeFounder}>Change founder</button>
            </div>
            <p className="founder-contact">{email ? `Available email: ${email}${emailStatusLabel ? ` · ${emailStatusLabel}` : ''}` : 'No founder email address is listed. The draft can still be reviewed and saved.'}</p>

            <label>Email subject<input value={subject} onChange={event => { setSubject(event.target.value); setSuccess(''); }} placeholder="Concise subject" maxLength={120} /></label>
            <label>Your message<textarea rows={12} value={draft} onChange={event => { setDraft(event.target.value); setSuccess(''); }} placeholder={`Hi ${activeFounder.name.split(' ')[0]},`} /></label>
            <div className="form-actions">
              <Button kind="outline" onClick={() => void generateDraft()} disabled={loading || saving || (Boolean(outreachId) && draftStatus !== 'draft')}><Sparkles size={15} />{loading ? 'Generating…' : outreachId ? 'Regenerate this draft' : 'Generate a draft'}</Button>
              <Button onClick={() => void saveDraft()} disabled={loading || saving || !outreachId}><Save size={15} />{saving ? 'Saving…' : 'Save changes'}</Button>
            </div>
            {error && <p className="profile-message error" role="alert">{error}</p>}
            {success && <p className="profile-message success" role="status">{success}</p>}
            <p className="hint">Drafts stay in your account. ReachPilot does not send emails.</p>
          </> : <div className="empty-panel">
            <div className="empty-icon"><Mail /></div>
            <h2>Start with the right person.</h2>
            <p>Select a founder to generate a draft, or reopen one of your saved drafts above.</p>
            <Button onClick={onChangeFounder}>Discover founders <ArrowRight size={15} /></Button>
          </div>}
        </section>

        <aside className="story-card">
          <Sparkles />
          <h3>Keep it grounded.</h3>
          <p>{activeFounder?.bio || 'Founder descriptions are shown here when supplied in the founder record.'}</p>
          {activeFounder?.source && <p className="studio-source">Founder record source: {activeFounder.source}</p>}
          <hr />
          <span>Drafts use only the saved profile and founder details available in ReachPilot. Check every sentence before using it.</span>
        </aside>
      </div>
    </>
  );
}
