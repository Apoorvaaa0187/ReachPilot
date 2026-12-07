import { useEffect, useMemo, useState } from 'react';
import { Trash2, Mail, RefreshCw, Pencil } from 'lucide-react';
import type { Page } from '../types';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type OutreachStatus = 'draft' | 'sent' | 'replied' | 'follow-up' | 'closed' | 'no-response';
type Outreach = {
  _id: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  createdAt?: string;
  updatedAt?: string;
  sentAt?: string;
  founder?: {
    founderName?: string;
    startupName?: string;
    name?: string;
    company?: string;
  } | null;
};

const statusOptions: { value: Exclude<OutreachStatus, 'no-response'>; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'replied', label: 'Replied' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 'closed', label: 'Closed' }
];
const isFollowUp = (status: OutreachStatus) => status === 'follow-up' || status === 'no-response';
const displayStatus = (status: OutreachStatus) => isFollowUp(status) ? 'Follow-up' : statusOptions.find(item => item.value === status)?.label || 'Draft';
const sortNewest = (records: Outreach[]) => [...records].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());

export default function TrackerPage({ go, onOpenDraft }: { go: (p: Page) => void; onOpenDraft: (id: string) => void }) {
  const [records, setRecords] = useState<Outreach[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState('');
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startupFilter, setStartupFilter] = useState('all');

  const loadOutreach = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/outreach');
      setRecords(sortNewest(data.outreach || data.data || []));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load outreach records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadOutreach(); }, []);

  const updateStatus = async (id: string, status: OutreachStatus) => {
    setUpdating(id);
    setError('');
    try {
      const data = await apiRequest(`/outreach/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      const updated = data.outreach || data.data || {};
      const { founder: _founderReference, ...updatedFields } = updated;
      setRecords(old => sortNewest(old.map(record => record._id === id ? { ...record, ...updatedFields, status } : record)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update the outreach status.');
    } finally {
      setUpdating('');
    }
  };

  const deleteOutreach = async (record: Outreach) => {
    if (!window.confirm(`Delete this outreach record for ${founderName(record)}? This cannot be undone.`)) return;
    setUpdating(record._id);
    setError('');
    try {
      await apiRequest(`/outreach/${record._id}`, { method: 'DELETE' });
      setRecords(old => old.filter(item => item._id !== record._id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete outreach.');
    } finally {
      setUpdating('');
    }
  };

  const founderName = (record: Outreach) => record.founder?.founderName || record.founder?.name || 'Unknown founder';
  const companyName = (record: Outreach) => record.founder?.startupName || record.founder?.company || 'Startup not listed';
  const formatDate = (date?: string) => date ? new Date(date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Date unavailable';

  const startups = useMemo(() => [...new Set(records.map(companyName).filter(name => name !== 'Startup not listed'))].sort((a, b) => a.localeCompare(b)), [records]);
  const filtered = useMemo(() => records.filter(record => {
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'follow-up' ? isFollowUp(record.status) : record.status === statusFilter);
    const matchesStartup = startupFilter === 'all' || companyName(record) === startupFilter;
    return matchesStatus && matchesStartup;
  }), [records, statusFilter, startupFilter]);
  const counts = useMemo(() => ({
    all: records.length,
    draft: records.filter(record => record.status === 'draft').length,
    sent: records.filter(record => record.status === 'sent').length,
    replied: records.filter(record => record.status === 'replied').length,
    'follow-up': records.filter(record => isFollowUp(record.status)).length,
    closed: records.filter(record => record.status === 'closed').length
  }), [records]);

  return <>
    <div className="page-heading heading-row">
      <div><small>04 / KEEP THE CONVERSATION GOING</small><h1>Outreach tracker</h1><p>Review your saved drafts and update their progress.</p></div>
      <Button kind="outline" onClick={() => void loadOutreach()} disabled={loading}><RefreshCw size={15} />{loading ? 'Refreshing…' : 'Refresh'}</Button>
    </div>

    {error && <div className="profile-message error" role="alert">{error} <button type="button" onClick={() => void loadOutreach()}>Try again</button></div>}

    {!loading && !error && <>
      <section className="tracker-counts" aria-label="Outreach status counts">
        {statusOptions.map(item => <div key={item.value}><span>{item.label}</span><strong>{counts[item.value]}</strong></div>)}
        <div><span>Total records</span><strong>{counts.all}</strong></div>
      </section>
      <div className="tracker-filters">
        <label>Status<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses ({counts.all})</option>{statusOptions.map(item => <option key={item.value} value={item.value}>{item.label} ({counts[item.value]})</option>)}</select></label>
        <label>Startup<select value={startupFilter} onChange={event => setStartupFilter(event.target.value)}><option value="all">All startups</option>{startups.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <span>{filtered.length} of {records.length} records</span>
      </div>
    </>}

    {loading ? <div className="empty-state" role="status">Loading your outreach records…</div> : records.length === 0 && !error ? <div className="empty-panel tracker-empty"><div className="empty-icon"><Mail /></div><h2>Your first hello is waiting.</h2><p>Choose a founder in Discover and create a draft to track it here.</p><Button onClick={() => go('discover')}>Discover founders</Button></div> : filtered.length === 0 && !error ? <div className="empty-state">No records match these filters. Change the status or startup filters to see more.</div> : filtered.length > 0 && <div className="panel tracker-panel">
      <h3>Saved outreach ({filtered.length})</h3>
      {filtered.map(record => <article className="tracker-row" key={record._id}>
        <div className="avatar">{founderName(record).split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</div>
        <div className="tracker-record-copy"><b>{founderName(record)}</b><span>{companyName(record)}</span><span className="tracker-subject">{record.subject || 'No subject'}</span><small>Last updated {formatDate(record.updatedAt || record.createdAt)}</small></div>
        <select className="tracker-status-select" value={record.status === 'no-response' ? 'follow-up' : record.status} disabled={updating === record._id} onChange={event => void updateStatus(record._id, event.target.value as OutreachStatus)} aria-label={`Status for ${founderName(record)} at ${companyName(record)}`}>
          {statusOptions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <span className={`tracker-status-badge tracker-status-${record.status}`} aria-label={`Current status: ${displayStatus(record.status)}`}>{displayStatus(record.status)}</span>
        <button type="button" className="tracker-action" aria-label={`Open and edit draft for ${founderName(record)}`} title="Open and edit draft" onClick={() => onOpenDraft(record._id)}><Pencil size={16} /></button>
        <button type="button" className="tracker-action tracker-delete" aria-label={`Delete outreach for ${founderName(record)}`} title="Delete outreach" disabled={updating === record._id} onClick={() => void deleteOutreach(record)}><Trash2 size={16} /></button>
      </article>)}
    </div>}

    {!loading && !error && <p className="tracker-summary">{counts.all} total records · {counts.draft} drafts · {counts.sent} sent by user · {counts.replied} replies · {counts['follow-up']} follow-ups · {counts.closed} closed.</p>}
  </>;
}
