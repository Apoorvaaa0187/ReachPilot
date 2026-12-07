import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, Upload } from 'lucide-react';
import type { Founder } from '../types';
import FounderCard from '../components/founders/FounderCard';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type Evidence = {
  type?: 'documented' | 'inferred';
  profileValue?: string;
  founderValue?: string;
  profileSignal?: string;
  industry?: string;
  evidence: string;
};

type ScoreDimension = {
  points: number;
  maxPoints: number;
  available: boolean;
  profileItems: number;
  founderItems: number;
  matchedItems: number;
};

type Coverage = {
  founder: { percentage: number; missingFields: string[] };
  profile: { percentage: number; missingFields: string[] };
};

type Match = {
  founder: Founder;
  startupName: string;
  designation: string;
  score: number;
  maxScore: number;
  semanticSimilarity?: number;
  matchType: 'mixed' | 'documented' | 'inferred' | 'no_match' | 'unavailable';
  matchedSkills: Evidence[];
  matchedInterests: Evidence[];
  matchedEducation: Evidence[];
  matchedExperience: Evidence[];
  industryMatches: Evidence[];
  evidence: Evidence[];
  scoreBreakdown: Record<string, ScoreDimension>;
  dataCoverage: Coverage;
};

type ApiMatch = Omit<Match, 'founder'> & {
  founder: {
    _id?: string;
    founderName?: string;
    designation?: string;
    startupName?: string;
    description?: string;
    industry?: string;
    location?: string;
    skills?: string[];
    interests?: string[];
    education?: string[];
    experience?: string[];
    email?: string;
    emailStatus?: Founder['emailStatus'];
    linkedinUrl?: string;
    website?: string;
    source?: string;
    sourceUrl?: string;
    sourceType?: Founder['sourceType'];
  };
};

const emptyCoverage: Coverage = {
  founder: { percentage: 0, missingFields: [] },
  profile: { percentage: 0, missingFields: [] }
};

const displayFounder = (item: ApiMatch): Match => {
  const raw = item.founder;
  const name = raw.founderName || 'Name not listed';
  return {
    ...item,
    founder: {
      id: raw._id,
      name,
      initials: name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase(),
      role: raw.designation || 'Designation not listed',
      company: raw.startupName || 'Company not listed',
      sector: raw.industry || 'Industry not listed',
      city: raw.location || 'Location not listed',
      bio: raw.description || 'No founder description supplied.',
      tags: [...(raw.skills || []), ...(raw.interests || [])],
      email: raw.email || '',
      emailStatus: raw.emailStatus || 'unknown',
      linkedinUrl: raw.linkedinUrl || '',
      website: raw.website || '',
      source: raw.source || '',
      sourceUrl: raw.sourceUrl || '',
      sourceType: raw.sourceType
    },
    startupName: raw.startupName || '',
    designation: raw.designation || 'Designation not listed',
    dataCoverage: item.dataCoverage || emptyCoverage
  };
};

const humanize = (value: string) => value.replace(/[_-]+/g, ' ').replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase());

const EvidenceList = ({ title, items, empty }: { title: string; items: Evidence[]; empty: string }) => (
  <section className="match-evidence-section">
    <h4>{title}</h4>
    {items.length ? (
      <ul>
        {items.map((item, index) => (
          <li key={`${item.evidence}-${index}`}>{item.profileValue && item.founderValue
            ? <><strong>{item.profileValue}</strong> ↔ {item.founderValue}</>
            : item.evidence}</li>
        ))}
      </ul>
    ) : <p className="match-muted">{empty}</p>}
  </section>
);

export default function DiscoverPage({
  onSelect,
  profileSaved,
  notify,
  startupFilter = '',
  onClearStartupFilter
}: {
  onSelect: (founder: Founder) => void;
  profileSaved: boolean;
  notify: (message: string) => void;
  startupFilter?: string;
  onClearStartupFilter?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('All industries');
  const [designation, setDesignation] = useState('All designations');
  const [sortMode, setSortMode] = useState<'score' | 'semantic'>('score');
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState('');

  const loadMatches = useCallback(async () => {
    if (!profileSaved) {
      setMatches([]);
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (startupFilter) params.set('startupName', startupFilter);
      if (sortMode === 'semantic') params.set('sort', 'semantic');
      const queryString = params.toString();
      const data = await apiRequest(`/founders/matches${queryString ? `?${queryString}` : ''}`);
      setMatches((data.matches || []).map((item: ApiMatch) => displayFounder(item)));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not load founder matches.';
      setError(message);
      notify(message);
    } finally {
      setLoading(false);
    }
  }, [profileSaved, startupFilter, sortMode, notify]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleFounderImport = async () => {
    if (!csvFile) return;
    const formData = new FormData();
    formData.append('file', csvFile);
    setImporting(true);
    setImportResult('');
    try {
      const result = await apiRequest('/founders/import', { method: 'POST', body: formData });
      const summary = result.summary || {};
      setImportResult(`Imported: ${summary.imported ?? 0} · Reported provider-verified: ${summary.reportedVerifiedEmails ?? 0} · Duplicates: ${summary.duplicates ?? 0} · Invalid: ${summary.invalid ?? 0}`);
      setCsvFile(null);
      await loadMatches();
      notify('Founder import completed. Match results refreshed.');
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'CSV import failed.');
    } finally {
      setImporting(false);
    }
  };

  const industries = useMemo(() => ['All industries', ...new Set(matches.map(match => match.founder.sector).filter(value => value !== 'Industry not listed'))], [matches]);
  const designations = useMemo(() => ['All designations', ...new Set(matches.map(match => match.designation).filter(value => value !== 'Designation not listed'))], [matches]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return matches.filter(({ founder, startupName, designation: role }) => {
      const industryMatches = industry === 'All industries' || founder.sector === industry;
      const designationMatches = designation === 'All designations' || role === designation;
      const searchable = [founder.name, startupName, role, founder.sector, founder.city, founder.bio, ...founder.tags].join(' ').toLocaleLowerCase();
      return industryMatches && designationMatches && (!needle || searchable.includes(needle));
    });
  }, [matches, query, industry, designation]);

  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <small>02 / YOUR NEXT CONNECTION</small>
          <h1>Discover founders</h1>
          <p>Compare your saved profile with founder information that is actually documented.</p>
        </div>
        <Button kind="outline" onClick={loadMatches} disabled={loading || !profileSaved}>
          <Sparkles size={15} /> Refresh matches
        </Button>
      </div>

      {!profileSaved && <div className="inline-alert">Save your profile first to calculate founder matches.</div>}

      {startupFilter && (
        <div className="startup-match-filter">
          Showing founders listed for <strong>{startupFilter}</strong> only.
          <button type="button" onClick={onClearStartupFilter}>Clear startup filter</button>
        </div>
      )}

      <div className="inline-alert founder-import-panel">
        <div>
          <strong>Import founder database</strong>
          <p>Upload sourced profiles. Imported emails stay unverified unless the CSV includes a verification result, its source URL, method and date. ReachPilot records that claim; it does not run an email verifier.</p>
        </div>
        <input type="file" accept=".csv,text/csv" onChange={event => setCsvFile(event.target.files?.[0] || null)} />
        <Button onClick={handleFounderImport} disabled={!csvFile || importing}>
          <Upload size={14} /> {importing ? 'Importing...' : 'Import CSV'}
        </Button>
        {importResult && <p role="status">{importResult}</p>}
      </div>

      <div className="discover-filters">
        <label className="search-input">
          <Search size={16} />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search founder, company, designation or industry..." />
        </label>
        <select aria-label="Filter by industry" value={industry} onChange={event => setIndustry(event.target.value)}>
          {industries.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter by designation" value={designation} onChange={event => setDesignation(event.target.value)}>
          {designations.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Sort founders by" value={sortMode} onChange={event => setSortMode(event.target.value as 'score' | 'semantic')}>
          <option value="score">Sort by evidence score</option>
          <option value="semantic">Sort by semantic similarity</option>
        </select>
        <span className="result-count">{filtered.length} of {matches.length} founders</span>
      </div>

      <div className="match-scoring-note">
        Scores use a fixed 100-point scale: skills 35, interests 20, education 15, experience 20, inferred industry relevance 10. Missing data receives no points. Industry matches are company-level inferences, not founder qualifications.
        {sortMode === 'semantic' && ' Semantic similarity is a separate relative ranking signal, not a probability or a change to the evidence score. The local model downloads on first use; no API key is needed.'}
      </div>

      {loading && <div className="empty-state" role="status">{sortMode === 'semantic' ? 'Loading the local model and ranking founders...' : 'Finding relevant founders...'}</div>}
      {!loading && error && (
        <div className="empty-panel" role="alert">
          <h2>Matches could not be loaded</h2>
          <p>{error}</p>
          <Button kind="outline" onClick={loadMatches}>Try again</Button>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="founder-match-list">
          {filtered.map(match => (
            <article className="founder-match-card" key={match.founder.id || match.founder.name}>
              <div className="founder-grid">
                <FounderCard founder={match.founder} onClick={() => onSelect(match.founder)} />
                <section className="match-detail-panel">
                  <div className="match-score-row">
                    <div>
                      <span className="match-score-label">PROFILE EVIDENCE SCORE</span>
                      <strong>{match.score}<small> / {match.maxScore}</small></strong>
                    </div>
                    <span className={`match-type match-type-${match.matchType}`}>{humanize(match.matchType)}</span>
                  </div>
                  {match.semanticSimilarity !== undefined && (
                    <p className="semantic-similarity" aria-label={`Semantic similarity ${(match.semanticSimilarity * 100).toFixed(1)} percent`}>
                      Semantic similarity <strong>{(match.semanticSimilarity * 100).toFixed(1)}%</strong> <span>relative signal · not a probability</span>
                    </p>
                  )}
                  <div className="match-score-track" aria-label={`${match.score} out of 100 points`}>
                    <span style={{ width: `${Math.min(100, Math.max(0, match.score))}%` }} />
                  </div>

                  <div className="match-breakdown">
                    <strong>Points by evidence</strong>
                    {Object.entries(match.scoreBreakdown).map(([field, dimension]) => (
                      <div key={field}>
                        <span>{field === 'industry' ? 'Inferred industry' : humanize(field)}</span>
                        <b>{dimension.points}/{dimension.maxPoints}</b>
                        <small>{dimension.available ? `${dimension.matchedItems} of ${dimension.profileItems} profile signals matched` : 'No comparable data'}</small>
                      </div>
                    ))}
                  </div>

                  <div className="match-coverage-grid">
                    <div><span>FOUNDER DATA</span><strong>{match.dataCoverage.founder.percentage}%</strong></div>
                    <div><span>YOUR PROFILE</span><strong>{match.dataCoverage.profile.percentage}%</strong></div>
                  </div>

                  <EvidenceList title="Documented founder-skill matches" items={match.matchedSkills} empty="No documented founder skills overlap with your saved skills." />
                  <EvidenceList title="Documented interest matches" items={match.matchedInterests} empty="No founder interests are documented as overlapping." />
                  <EvidenceList title="Documented education and experience" items={[...match.matchedEducation, ...match.matchedExperience]} empty="Founder education or experience details are not documented or do not overlap." />
                  <EvidenceList title="Inferred industry relevance" items={match.industryMatches} empty="No supported industry inference from the available profile signals." />

                  {(match.dataCoverage.founder.missingFields.length > 0 || match.dataCoverage.profile.missingFields.length > 0) && (
                    <div className="match-missing-info">
                      <strong>Missing information</strong>
                      {match.dataCoverage.founder.missingFields.length > 0 && <p>Founder: {match.dataCoverage.founder.missingFields.map(humanize).join(', ')}.</p>}
                      {match.dataCoverage.profile.missingFields.length > 0 && <p>Your profile: {match.dataCoverage.profile.missingFields.map(humanize).join(', ')}.</p>}
                    </div>
                  )}
                </section>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="empty-panel">
          <h2>{matches.length ? 'No founders match these filters' : startupFilter ? `No founder records for ${startupFilter}` : 'No founder matches yet'}</h2>
          <p>{matches.length ? 'Try changing your search, designation or industry filter.' : 'Founder records are ranked only when there is documented or clearly inferred evidence. Check back after founder profiles have been added.'}</p>
        </div>
      )}
    </>
  );
}
