
import { useEffect, useState } from 'react';
import { Check, FileText, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type Props = {
  verified: boolean;
  notify: (s: string) => void;
  onSaved: () => void;
};

export default function ProfilePage({ verified, notify, onSaved }: Props) {
  const [profile, setProfile] = useState({
    summary: '',
    education: '',
    skills: '',
    experience: '',
    interests: ''
  });

  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const update = (key: keyof typeof profile, value: string) => {
    setProfile(old => ({ ...old, [key]: value }));
  };

  // Load profile from MongoDB
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await apiRequest('/profile');
        const p = data.profile || data;

        setProfile({
          summary: p.headline || '',
          education: Array.isArray(p.education)
            ? p.education.map((e: any) =>
                [e.institution, e.degree, e.field, e.graduationYear]
                  .filter(Boolean).join(' - ')
              ).join('\n')
            : '',
          skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
          experience: Array.isArray(p.experience)
            ? p.experience.map((e: any) =>
                [e.role, e.company, e.description, e.duration]
                  .filter(Boolean).join(' - ')
              ).join('\n')
            : '',
          interests: Array.isArray(p.interests) ? p.interests.join(', ') : ''
        });
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not load profile');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Save profile to MongoDB
  const saveProfile = async () => {
    try {
      const education = profile.education.trim()
        ? [{
            institution: profile.education.trim(),
            degree: '',
            field: '',
            graduationYear: ''
          }]
        : [];

      const experience = profile.experience
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => ({
          company: '',
          role: '',
          description: line,
          duration: ''
        }));

      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          headline: profile.summary,
          education,
          skills: profile.skills.split(',').map(s => s.trim()).filter(Boolean),
          experience,
          interests: profile.interests.split(',').map(s => s.trim()).filter(Boolean)
        })
      });

      setSaved(true);
      onSaved();
      notify('Profile saved to your account!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not save profile');
    }
  };

  // Upload resume to backend
  const uploadResume = async (file?: File) => {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify('Please upload a file smaller than 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    try {
      const data = await apiRequest('/profile/resume', {
        method: 'POST',
        body: formData
      });

      const extracted = data.profile || data;
      const skills = extracted.extractedSkills || [];

      if (skills.length) {
        setProfile(old => ({
          ...old,
          skills: [...new Set([...old.skills.split(',').map(s => s.trim()).filter(Boolean), ...skills])].join(', ')
        }));
      }

      notify('Resume uploaded and processed successfully!');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Resume upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <small>01 / YOUR POTENTIAL</small>
        <h1>Build your profile</h1>
        <p>The better we know you, the more meaningful the match.</p>
      </div>

      <div className="profile-grid">
        <section className="panel profile-form">
          <div className="upload-box">
            <FileText size={23} />
            <b>Bring your résumé</b>
            <span>PDF or DOC/DOCX · Up to 5 MB · Private to your account</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              disabled={uploading}
              onChange={e => uploadResume(e.target.files?.[0])}
            />
            {uploading && <span>Uploading resume...</span>}
          </div>

          <label>
            Professional summary
            <textarea
              rows={5}
              value={profile.summary}
              onChange={e => update('summary', e.target.value)}
              placeholder="Your professional summary..."
            />
          </label>

          <div className="two-fields">
            {(['education', 'skills', 'experience', 'interests'] as const).map(key => (
              <label key={key}>
                {key[0].toUpperCase() + key.slice(1)}
                <textarea
                  value={profile[key]}
                  onChange={e => update(key, e.target.value)}
                  placeholder={
                    key === 'skills' || key === 'interests'
                      ? 'Separate entries with commas...'
                      : `Your ${key}...`
                  }
                />
              </label>
            ))}
          </div>

          <div className="form-actions">
            <Button onClick={saveProfile} disabled={loading}>
              <FileText size={15} /> Save profile
            </Button>
            <Button
              kind="outline"
              onClick={() => notify(
                verified
                  ? 'AI profile analysis is not connected yet.'
                  : 'Verify your email first to unlock AI analysis.'
              )}
            >
              <Sparkles size={15} /> Analyze with AI
            </Button>
          </div>

          {saved && (
            <p className="success-note">
              <Check size={15} /> Profile saved to your account.
            </p>
          )}
        </section>

        <aside className="story-card">
          <Sparkles />
          <h3>Your story, structured.</h3>
          <p>
            AI connects the dots across your education, skills and experience.
            You stay in control of every detail.
          </p>
          <hr />
          <span>Your professional summary will appear here after analysis.</span>
        </aside>
      </div>
    </>
  );
}
