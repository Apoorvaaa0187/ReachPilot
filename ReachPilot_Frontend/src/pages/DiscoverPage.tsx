
import { useEffect, useMemo, useState } from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import type { Founder } from '../types';
import FounderCard from '../components/founders/FounderCard';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type Match = {
  founder: Founder;
  score: number;
  reasons: string[];
};

export default function DiscoverPage({
  onSelect,
  profileSaved,
  notify
}: {
  onSelect: (f: Founder) => void;
  profileSaved: boolean;
  notify: (s: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('All sectors');
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [ranked, setRanked] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState('');

  const handleFounderImport = async () => {
    if (!csvFile) {
      notify('Please select a CSV file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', csvFile);

    setImporting(true);
    setImportResult('');

    try {
      const result = await apiRequest('/founders/import', {
        method: 'POST',
        body: formData
      });

      const summary = result.summary;

      setImportResult(
        `Imported: ${summary.imported} | Duplicates: ${summary.duplicates} | Invalid: ${summary.invalid}`
      );

      notify('Founder CSV import completed.');
      setCsvFile(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'CSV import failed.');
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    const loadMatches = async () => {
      try {
        const data = await apiRequest('/founders/matches');

        const list = data.matches || data.founders || data.data || [];

        const mapped: Match[] = list.map((item: any) => {
          const f = item.founder || item;

          const name = f.founderName || f.name || 'Unknown Founder';

          const founder: Founder = {
            name,
            initials: name.split(' ').map((part: string) => part[0]).join('').slice(0, 2).toUpperCase(),
            role: f.designation || f.role || 'Founder',
            company: f.startupName || f.company || 'Startup',
            sector: f.industry || f.sector || 'Technology',
            city: f.location || f.city || 'India',
            bio: f.description || f.bio || 'Building an innovative startup.',
            tags: [...(f.skills || []), ...(f.interests || [])],
            email: f.email || '',
            emailStatus: f.emailStatus || 'unknown',
            linkedinUrl: f.linkedinUrl || '',
            website: f.website || '',
            source: f.source || '',
            sourceUrl: f.sourceUrl || '',
            sourceType: f.sourceType || 'demo',
            id: f._id
          } as Founder;

          return {
            founder,
            score: item.score ?? item.matchScore ?? 0,
            reasons: item.reasons || []
          };
        });

        setMatches(mapped);
        setRanked(true);
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not load founder matches');
      } finally {
        setLoading(false);
      }
    };

    if (profileSaved) loadMatches();
    else setLoading(false);
  }, [profileSaved]);

  const sectors = useMemo(
    () => ['All sectors', ...new Set(matches.map(m => m.founder.sector))],
    [matches]
  );

  const filtered = useMemo(
    () => matches.filter(({ founder }) =>
      (sector === 'All sectors' || founder.sector === sector) &&
      `${founder.name} ${founder.company} ${founder.city} ${founder.bio} ${founder.sector} ${founder.tags.join(' ')}`
        .toLowerCase()
        .includes(query.toLowerCase())
    ),
    [matches, query, sector]
  );

  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <small>02 / YOUR NEXT CONNECTION</small>
          <h1>Discover founders</h1>
          <p>Find the people building in your direction.</p>
        </div>

        <Button
          kind="outline"
          onClick={async () => {
            setLoading(true);
            try {
              const data = await apiRequest('/founders/matches');
              const list = data.matches || data.founders || data.data || [];
              const mapped: Match[] = list.map((item: any) => {
                const f = item.founder || item;
                const name = f.founderName || f.name || 'Unknown Founder';

                return {
                  founder: {
                    name,
                    initials: name.split(' ').map((p: string) => p[0]).join('').slice(0, 2).toUpperCase(),
                    role: f.designation || f.role || 'Founder',
                    company: f.startupName || f.company || 'Startup',
                    sector: f.industry || f.sector || 'Technology',
                    city: f.location || f.city || 'India',
                    bio: f.description || f.bio || 'Building an innovative startup.',
                    tags: [...(f.skills || []), ...(f.interests || [])],
                    email: f.email || '',
                    emailStatus: f.emailStatus || 'unknown',
                    linkedinUrl: f.linkedinUrl || '',
                    website: f.website || '',
                    source: f.source || '',
                    sourceUrl: f.sourceUrl || '',
                    sourceType: f.sourceType || 'demo',
                    id: f._id
                  } as Founder,
                  score: item.score ?? item.matchScore ?? 0,
                  reasons: item.reasons || []
                };
              });
              setMatches(mapped);
              setRanked(true);
              notify('Founder matches refreshed!');
            } catch (error) {
              notify(error instanceof Error ? error.message : 'Could not refresh matches');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading || !profileSaved}
        >
          <Sparkles size={15} /> Refresh my matches
        </Button>
      </div>

      <div className="inline-alert">
        <div>
          <strong>Import founder database</strong>
          <p>Upload sourced founder profiles using the ReachPilot CSV format.</p>
        </div>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={e => setCsvFile(e.target.files?.[0] || null)}
        />

        <Button
          onClick={handleFounderImport}
          disabled={!csvFile || importing}
        >
          {importing ? 'Importing...' : 'Import CSV'}
        </Button>

        {importResult && <p>{importResult}</p>}
      </div>

      <div className="search-row">
        <div className="search-input">
          ⌕
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search people, startups, skills or cities..."
          />
        </div>

        <select value={sector} onChange={e => setSector(e.target.value)}>
          {sectors.map(s => <option key={s}>{s}</option>)}
        </select>

        <span className="result-count">
          {filtered.length} founders · Indian startup network
        </span>
      </div>

      {!profileSaved && (
        <div className="inline-alert">
          Save your profile first to unlock founder matching.
        </div>
      )}

      {loading && <div className="empty-state">Finding relevant founders...</div>}

      {ranked && !loading && (
        <div className="inline-alert ranked">
          <Sparkles size={14} />
          Founders are ranked using your profile's skills, interests and education.
        </div>
      )}

      <div className="founder-grid">
        {filtered.map(({ founder, score, reasons }) => (
          <div key={(founder as any).id || founder.name}>
            <FounderCard
              founder={founder}
              onClick={() => onSelect(founder)}
            />
            <div style={{ padding: '8px 4px' }}>
              <strong>{score}% match</strong>
              {reasons.length > 0 && (
                <p style={{ fontSize: '12px', marginTop: '4px' }}>
                  {reasons.join(' · ')}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          No founders found. Try another search or check that your profile is saved.
        </div>
      )}
    </>
  );
}
