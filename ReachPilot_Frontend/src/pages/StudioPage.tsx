
import { useState } from 'react';
import { ArrowRight, Mail, Save, Sparkles } from 'lucide-react';
import type { Founder } from '../types';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

export default function StudioPage({
  founder,
  onChangeFounder,
  onSent,
  notify,
  userName
}: {
  founder: Founder | null;
  onChangeFounder: () => void;
  onSent: (name: string) => void;
  notify: (s: string) => void;
  userName: string;
}) {
  const [draft, setDraft] = useState('');
  const [subject, setSubject] = useState('A quick hello about your work');
  const [outreachId, setOutreachId] = useState('');
  const [loading, setLoading] = useState(false);

  if (!founder) {
    return (
      <div className="empty-panel">
        <div className="empty-icon"><Mail /></div>
        <h2>Start with the right person.</h2>
        <p>Select a founder to create a personalized draft.</p>
        <Button onClick={onChangeFounder}>
          Discover founders <ArrowRight size={15} />
        </Button>
      </div>
    );
  }

  const generateDraft = async () => {
    const founderId = (founder as any).id;

    if (!founderId) {
      notify('Founder ID is missing. Please select a founder again.');
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest('/outreach/generate', {
        method: 'POST',
        body: JSON.stringify({ founderId })
      });

      const outreach = data.outreach || data.data || data;

      setOutreachId(outreach._id || outreach.id || '');
      setSubject(outreach.subject || 'A quick hello about your work');
      setDraft(outreach.body || '');
      notify('Personalized draft generated!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not generate draft');
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    if (!draft.trim()) {
      notify('Generate or write an email first.');
      return;
    }

    if (!outreachId) {
      notify('Generate a draft first so it can be saved.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest(`/outreach/${outreachId}`, {
        method: 'PUT',
        body: JSON.stringify({
          subject,
          body: draft,
          status: 'draft'
        })
      });

      onSent(founder.name);
      notify('Your email draft has been saved to MongoDB!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not save draft');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <small>03 / MAKE IT PERSONAL</small>
        <h1>Outreach studio</h1>
        <p>A thoughtful first hello starts with a real reason to connect.</p>
      </div>

      <div className="studio-grid">
        <section className="panel compose-panel">
          <div className="selected-founder">
            <div className="avatar">{founder.initials}</div>
            <div>
              <b>{founder.name}</b>
              <span>{founder.role} · {founder.company}</span>
            </div>
            <button onClick={onChangeFounder}>Change founder</button>
          </div>

          <label>
            Email subject
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
            />
          </label>

          <label>
            Your message
            <textarea
              rows={11}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={`Hi ${founder.name.split(' ')[0]},\n\nI'd love to connect with you...`}
            />
          </label>

          <div className="form-actions">
            <Button kind="outline" onClick={generateDraft} disabled={loading}>
              <Sparkles size={15} />
              {loading ? 'Please wait...' : 'Generate a draft'}
            </Button>

            <Button onClick={saveDraft} disabled={loading || !outreachId}>
              <Save size={15} /> Save draft
            </Button>
          </div>

          <p className="hint">
            Drafts are saved to your account. No emails are sent.
          </p>
        </section>

        <aside className="story-card">
          <Sparkles />
          <h3>Make it meaningful.</h3>
          <p>{founder.bio}</p>
          <hr />
          <span>
            Mention something specific about their work and explain how it
            connects to your own experience.
          </span>
        </aside>
      </div>
    </>
  );
}
