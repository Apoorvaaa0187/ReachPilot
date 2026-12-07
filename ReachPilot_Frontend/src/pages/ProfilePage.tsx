import { useEffect, useState } from 'react';
import { Check, FileText, Sparkles, UploadCloud } from 'lucide-react';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';
import {
  formatEducationEntry,
  formatExperienceEntry,
  mergeEducationText,
  mergeExperienceText,
  parseExperienceLine,
  profileFieldsToPayload,
  splitListText,
  uniqueTextValues
} from '../profileUtils';

type ProfileFields = {
  summary: string;
  education: string;
  skills: string;
  experience: string;
  interests: string;
};

type ResumeReview = ProfileFields & {
  companies: string[];
};

type Notice = { kind: 'success' | 'warning'; message: string } | null;

const emptyProfile: ProfileFields = {
  summary: '',
  education: '',
  skills: '',
  experience: '',
  interests: ''
};

const formatStoredEntry = (entry: unknown, formatter: (value: never) => string) => {
  if (typeof entry === 'string') return entry;
  if (!entry || typeof entry !== 'object') return '';
  return formatter(entry as never);
};

export default function ProfilePage({
  notify,
  onSaved
}: {
  notify: (message: string) => void;
  onSaved: () => void;
}) {
  const [profile, setProfile] = useState<ProfileFields>(emptyProfile);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [resumeError, setResumeError] = useState('');
  const [resumeNotice, setResumeNotice] = useState<Notice>(null);
  const [resumeReview, setResumeReview] = useState<ResumeReview | null>(null);

  const update = (key: keyof ProfileFields, value: string) => {
    setProfile(old => ({ ...old, [key]: value }));
    setSaved(false);
    setSaveError('');
  };

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const data = await apiRequest('/profile');
        const savedProfile = data.profile || data;
        if (!active) return;
        setProfile({
          summary: savedProfile.headline || '',
          education: Array.isArray(savedProfile.education)
            ? savedProfile.education.map((entry: unknown) => formatStoredEntry(entry, formatEducationEntry)).filter(Boolean).join('\n')
            : '',
          skills: Array.isArray(savedProfile.skills) ? uniqueTextValues(savedProfile.skills).join(', ') : '',
          experience: Array.isArray(savedProfile.experience)
            ? savedProfile.experience.map((entry: unknown) => formatStoredEntry(entry, formatExperienceEntry)).filter(Boolean).join('\n')
            : '',
          interests: Array.isArray(savedProfile.interests) ? uniqueTextValues(savedProfile.interests).join(', ') : ''
        });
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : 'Could not load profile.';
          if (message !== 'Profile not found.') {
            setProfileError(message);
            notify(message);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => { active = false; };
  }, [notify]);

  const saveProfile = async (includeResumeReview = false) => {
    setSaving(true);
    setSaveError('');

    const reviewed = includeResumeReview && resumeReview;
    const nextProfile: ProfileFields = reviewed ? {
      summary: profile.summary.trim() || resumeReview.summary,
      skills: uniqueTextValues([...splitListText(profile.skills), ...splitListText(resumeReview.skills)]).join(', '),
      interests: uniqueTextValues([...splitListText(profile.interests), ...splitListText(resumeReview.interests)]).join(', '),
      education: mergeEducationText(profile.education, resumeReview.education.split('\n')),
      experience: mergeExperienceText(profile.experience, resumeReview.experience.split('\n'))
    } : profile;

    try {
      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify(profileFieldsToPayload(nextProfile))
      });
      setProfile(nextProfile);
      setSaved(true);
      setProfileError('');
      onSaved();
      if (reviewed) {
        setResumeReview(null);
        setResumeNotice({ kind: 'success', message: 'Reviewed resume details were added to your profile. Your existing profile entries were preserved.' });
        notify('Reviewed resume details saved to your profile.');
      } else {
        notify('Profile saved to your account.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save profile.';
      setSaveError(message);
      notify(message);
    } finally {
      setSaving(false);
    }
  };

  const uploadResume = async (file?: File) => {
    if (!file) return;
    setResumeError('');
    setResumeNotice(null);
    setResumeReview(null);

    if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) {
      setResumeError('Choose a PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('The PDF must be 5 MB or smaller.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const data = await apiRequest('/profile/resume', { method: 'POST', body: formData });
      const extracted = data.extractedData || {};
      if (!extracted.textAvailable || !extracted.suggestions) {
        setResumeNotice({ kind: 'warning', message: extracted.message || data.message || 'This PDF has no selectable text. It may be scanned; use OCR or upload a text-based PDF.' });
        return;
      }

      const suggestions = extracted.suggestions;
      const reviewExperience = Array.isArray(suggestions.experience)
        ? suggestions.experience.map((entry: never) => formatExperienceEntry(entry)).filter(Boolean).join('\n')
        : '';
      const listedCompanies = Array.isArray(suggestions.companies) ? suggestions.companies : [];
      const companies = uniqueTextValues([
        ...listedCompanies,
        ...reviewExperience.split('\n').map((line: string) => parseExperienceLine(line).company || '')
      ]);

      setResumeReview({
        summary: suggestions.headline || '',
        skills: uniqueTextValues(Array.isArray(suggestions.skills) ? suggestions.skills : []).join(', '),
        interests: uniqueTextValues(Array.isArray(suggestions.interests) ? suggestions.interests : []).join(', '),
        education: Array.isArray(suggestions.education)
          ? suggestions.education.map((entry: never) => formatEducationEntry(entry)).filter(Boolean).join('\n')
          : '',
        experience: reviewExperience,
        companies
      });
      setResumeNotice({ kind: 'success', message: 'Resume text extracted. Review and edit these suggestions before saving them to your profile.' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Resume upload failed.';
      setResumeError(message);
      notify(message);
    } finally {
      setUploading(false);
    }
  };

  const updateReview = (key: keyof ProfileFields, value: string) => {
    setResumeReview(old => old ? { ...old, [key]: value, companies: key === 'experience'
      ? uniqueTextValues(value.split('\n').map(line => parseExperienceLine(line).company || ''))
      : old.companies
    } : old);
  };

  return (
    <>
      <div className="page-heading">
        <small>01 / YOUR POTENTIAL</small>
        <h1>Build your profile</h1>
        <p>Review resume suggestions, then choose what to save to your profile.</p>
      </div>

      {profileError && <div className="profile-message error" role="alert">{profileError}</div>}

      <div className="profile-grid">
        <section className="panel profile-form">
          <div className="upload-box">
            <FileText size={23} />
            <b>Bring your résumé</b>
            <span>PDF · Up to 5 MB · Extracted details stay suggestions until you save them</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              disabled={uploading || loading}
              onChange={event => {
                const file = event.target.files?.[0];
                event.currentTarget.value = '';
                void uploadResume(file);
              }}
            />
            {uploading && <span role="status">Uploading and extracting text…</span>}
          </div>

          {resumeError && <p className="profile-message error" role="alert">{resumeError}</p>}
          {resumeNotice && <p className={`profile-message ${resumeNotice.kind}`} role={resumeNotice.kind === 'warning' ? 'status' : 'status'}>{resumeNotice.message}</p>}

          {resumeReview && (
            <section className="resume-review" aria-labelledby="resume-review-title">
              <div>
                <h2 id="resume-review-title">Review extracted resume details</h2>
                <p>Nothing below has been added to your profile yet. Edit any field before saving.</p>
              </div>

              <label>
                Extracted summary
                <textarea rows={3} value={resumeReview.summary} onChange={event => updateReview('summary', event.target.value)} placeholder="No summary section was found." />
              </label>
              <label>
                Skills
                <textarea rows={3} value={resumeReview.skills} onChange={event => updateReview('skills', event.target.value)} placeholder="No supported skills were found." />
              </label>
              <label>
                Education
                <textarea rows={4} value={resumeReview.education} onChange={event => updateReview('education', event.target.value)} placeholder="No education section was found." />
              </label>
              <label>
                Experience and previous companies
                <textarea rows={6} value={resumeReview.experience} onChange={event => updateReview('experience', event.target.value)} placeholder="No experience section was found." />
              </label>
              <p className="resume-companies">Companies identified from explicit experience entries: {resumeReview.companies.length ? resumeReview.companies.join(', ') : 'None'}</p>
              <label>
                Interests
                <textarea rows={3} value={resumeReview.interests} onChange={event => updateReview('interests', event.target.value)} placeholder="No interests section was found." />
              </label>
              <Button onClick={() => void saveProfile(true)} disabled={saving || loading}>
                <Check size={15} /> {saving ? 'Saving reviewed profile…' : 'Save reviewed details to profile'}
              </Button>
              <button type="button" className="resume-discard" disabled={saving} onClick={() => setResumeReview(null)}>Discard suggestions</button>
            </section>
          )}

          <label>
            Professional summary
            <textarea rows={5} value={profile.summary} onChange={event => update('summary', event.target.value)} placeholder="Your professional summary..." />
          </label>

          <div className="two-fields">
            {(['education', 'skills', 'experience', 'interests'] as const).map(key => (
              <label key={key}>
                {key[0].toUpperCase() + key.slice(1)}
                <textarea
                  value={profile[key]}
                  onChange={event => update(key, event.target.value)}
                  placeholder={key === 'skills' || key === 'interests' ? 'Separate entries with commas or new lines...' : key === 'experience' ? 'One role per line. Resume fields use labels such as Role: … | Company: …' : 'One education entry per line.'}
                />
              </label>
            ))}
          </div>

          <div className="form-actions">
            <Button onClick={() => void saveProfile()} disabled={loading || saving}>
              <FileText size={15} /> {saving ? 'Saving…' : 'Save profile'}
            </Button>
            <Button kind="outline" onClick={() => notify('AI profile analysis is not connected yet.')}>
              <Sparkles size={15} /> Analyze with AI
            </Button>
          </div>

          {saveError && <p className="profile-message error" role="alert">{saveError}</p>}
          {saved && <p className="success-note"><Check size={15} /> Profile saved to your account.</p>}
        </section>

        <aside className="story-card">
          <UploadCloud />
          <h3>Review before you add.</h3>
          <p>Resume text is used to suggest profile details. Your current skills, education, experience and interests remain in place until you save reviewed changes.</p>
          <hr />
          <span>Image-only scanned PDFs cannot be read without OCR. ReachPilot will tell you when a PDF has no selectable text.</span>
        </aside>
      </div>
    </>
  );
}
