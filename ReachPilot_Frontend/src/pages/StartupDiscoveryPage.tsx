
import { useEffect, useState } from "react";
import {
  Search, Building2, ExternalLink,
  ChevronLeft, ChevronRight, Users
} from "lucide-react";
import { apiRequest } from "../api";

type Startup = {
  _id: string;
  startupName: string;
  website?: string;
  detailUrl?: string;
  state?: string;
  city?: string;
  industries?: string[];
  sectors?: string[];
  stages?: string[];
  ideaBrief?: string;
  source?: string;
};

type FounderResult = {
  _id: string;
  founderName: string;
  designation?: string;
  linkedinUrl?: string;
  email?: string;
  emailStatus?: string;
  source?: string;
  sourceUrl?: string;
};

type FounderLookup = {
  loading: boolean;
  founders: FounderResult[];
  searched: boolean;
  error?: string;
};

type Filters = {
  states: string[];
  industries: string[];
  sectors: string[];
  stages: string[];
};

const emptyFilters: Filters = {
  states: [],
  industries: [],
  sectors: [],
  stages: []
};

export default function StartupDiscoveryPage({
  notify
}: {
  notify: (message: string) => void;
}) {
  const [startups, setStartups] = useState<Startup[]>([]);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [industry, setIndustry] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [founderLookups, setFounderLookups] =
    useState<Record<string, FounderLookup>>({});

  useEffect(() => {
    apiRequest("/startups/filters")
      .then(data => setFilters(data.data || emptyFilters))
      .catch(error => {
        notify(error instanceof Error ? error.message : "Could not load filters");
      });
  }, []);

  useEffect(() => {
    let active = true;

    const loadStartups = async () => {
      setLoading(true);

      try {
        const params = new URLSearchParams({
          q: query,
          state,
          industry,
          sector,
          stage,
          page: String(page),
          limit: "12"
        });

        const data = await apiRequest(`/startups?${params.toString()}`);

        if (!active) return;

        setStartups(data.data || []);
        setTotal(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 0);
      } catch (error) {
        if (active) {
          notify(error instanceof Error ? error.message : "Could not load startups");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStartups();
    return () => {
      active = false;
    };
  }, [query, state, industry, sector, stage, page]);

  const findFounders = async (startupId: string) => {
    setFounderLookups(previous => ({
      ...previous,
      [startupId]: {
        loading: true,
        founders: [],
        searched: false
      }
    }));

    try {
      const result = await apiRequest(`/startups/${startupId}/founders`);

      setFounderLookups(previous => ({
        ...previous,
        [startupId]: {
          loading: false,
          founders: result.founders || [],
          searched: true
        }
      }));
    } catch (error) {
      setFounderLookups(previous => ({
        ...previous,
        [startupId]: {
          loading: false,
          founders: [],
          searched: false,
          error: error instanceof Error ? error.message : "Founder lookup failed"
        }
      }));
    }
  };

  const resetFilters = () => {
    setQuery("");
    setState("");
    setIndustry("");
    setSector("");
    setStage("");
    setPage(1);
  };

  const updateFilter = (
    setter: (value: string) => void,
    value: string
  ) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <div className="page-heading">
        <small>03 / THE STARTUP LANDSCAPE</small>
        <h1>Discover startups</h1>
        <p>Explore India's startup ecosystem and find companies worth connecting with.</p>
      </div>

      <div className="startup-stats">
        <div>
          <span>DATABASE SIZE</span>
          <strong>25,492</strong>
          <small>Startup records imported</small>
        </div>
        <div>
          <span>RESULTS FOUND</span>
          <strong>{total.toLocaleString("en-IN")}</strong>
          <small>Matching your filters</small>
        </div>
      </div>

      <div className="startup-search-panel">
        <div className="startup-search">
          <Search size={17} />
          <input
            value={query}
            onChange={e => updateFilter(setQuery, e.target.value)}
            placeholder="Search startup name, industry or description..."
          />
        </div>

        <div className="startup-filters">
          <select value={state} onChange={e => updateFilter(setState, e.target.value)}>
            <option value="">All states</option>
            {filters.states.map(item => <option key={item} value={item}>{item}</option>)}
          </select>

          <select value={industry} onChange={e => updateFilter(setIndustry, e.target.value)}>
            <option value="">All industries</option>
            {filters.industries.map(item => <option key={item} value={item}>{item}</option>)}
          </select>

          <select value={sector} onChange={e => updateFilter(setSector, e.target.value)}>
            <option value="">All sectors</option>
            {filters.sectors.map(item => <option key={item} value={item}>{item}</option>)}
          </select>

          <select value={stage} onChange={e => updateFilter(setStage, e.target.value)}>
            <option value="">All stages</option>
            {filters.stages.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>

        <button className="startup-reset" onClick={resetFilters}>
          Clear all filters
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Searching the startup database...</div>
      ) : startups.length === 0 ? (
        <div className="empty-state">
          No startups found. Try changing your search or filters.
        </div>
      ) : (
        <>
          <div className="startup-grid">
            {startups.map(startup => {
              const lookup = founderLookups[startup._id];

              return (
                <article className="startup-card" key={startup._id}>
                  <div className="startup-card-top">
                    <div className="startup-icon"><Building2 size={20} /></div>
                    <span className="startup-stage">
                      {startup.stages?.[0] || "Stage not listed"}
                    </span>
                  </div>

                  <h3>{startup.startupName}</h3>

                  <p className="startup-location">
                    {startup.city || "India"}{startup.state ? `, ${startup.state}` : ""}
                  </p>

                  <p className="startup-description">
                    {startup.ideaBrief || "No company description available in the dataset."}
                  </p>

                  <div className="startup-tags">
                    {[...(startup.industries || []), ...(startup.sectors || [])]
                      .slice(0, 3)
                      .map(tag => <span key={tag}>{tag}</span>)}
                  </div>

                  <div className="startup-card-footer">
                    {startup.website ? (
                      <a href={startup.website} target="_blank" rel="noreferrer">
                        Website <ExternalLink size={13} />
                      </a>
                    ) : <span className="startup-no-link">Website unavailable</span>}

                    {startup.detailUrl && (
                      <a href={startup.detailUrl} target="_blank" rel="noreferrer">
                        Source <ExternalLink size={13} />
                      </a>
                    )}
                  </div>

                  <button
                    className="startup-reset"
                    onClick={() => findFounders(startup._id)}
                    disabled={lookup?.loading}
                  >
                    <Users size={15} />
                    {lookup?.loading ? "Finding founders..." : "Find Founders"}
                  </button>

                  {lookup?.error && (
                    <p className="empty-state">{lookup.error}</p>
                  )}

                  {lookup?.searched && (
                    <div className="startup-founder-results">
                      {lookup.founders.length === 0 ? (
                        <p className="empty-state">
                          No founder profiles found for this startup yet.
                        </p>
                      ) : (
                        lookup.founders.map(founder => (
                          <div key={founder._id} className="startup-founder">
                            <strong>{founder.founderName}</strong>
                            <p>{founder.designation || "Founder"}</p>

                            {founder.linkedinUrl && (
                              <a href={founder.linkedinUrl} target="_blank" rel="noreferrer">
                                LinkedIn <ExternalLink size={13} />
                              </a>
                            )}

                            {founder.email && founder.emailStatus === "verified" && (
                              <p>{founder.email} · Verified</p>
                            )}

                            {founder.sourceUrl && (
                              <a href={founder.sourceUrl} target="_blank" rel="noreferrer">
                                Profile source <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="startup-pagination">
            <span>
              Showing {((page - 1) * 12) + 1}–{Math.min(page * 12, total)} of {total.toLocaleString("en-IN")}
            </span>

            <div>
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft size={16} /> Previous
              </button>

              <strong>{page} / {totalPages || 1}</strong>

              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
