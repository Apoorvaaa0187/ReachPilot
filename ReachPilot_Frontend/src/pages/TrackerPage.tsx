
import { useEffect, useState } from 'react';
import { Trash2, Mail, RefreshCw } from 'lucide-react';
import type { Page } from '../types';
import Button from '../components/ui/Button';
import { apiRequest } from '../api';

type Outreach = {
  _id: string;
  subject: string;
  body: string;
  status: 'draft' | 'sent' | 'replied' | 'no-response';
  createdAt?: string;
  sentAt?: string;
  founder?: {
    founderName?: string;
    startupName?: string;
    name?: string;
    company?: string;
  };
};

export default function TrackerPage({
  go
}: {
  sent: string[];
  onRemove: (index: number) => void;
  go: (p: Page) => void;
}) {
  const [records, setRecords] = useState<Outreach[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState('');

  const loadOutreach = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/outreach');
      setRecords(data.outreach || data.data || []);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not load outreach');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOutreach();
  }, []);

  const updateStatus = async (id: string, status: Outreach['status']) => {
    setUpdating(id);
    try {
      await apiRequest(`/outreach/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });

      setRecords(old =>
        old.map(record =>
          record._id === id ? { ...record, status } : record
        )
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not update status');
    } finally {
      setUpdating('');
    }
  };

  const deleteOutreach = async (record: Outreach) => {
    const name = founderName(record);
    if (!window.confirm(`Delete this outreach record for ${name}? This cannot be undone.`)) return;

    setUpdating(record._id);
    try {
      await apiRequest(`/outreach/${record._id}`, { method: 'DELETE' });
      setRecords(old => old.filter(item => item._id !== record._id));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not delete outreach');
    } finally {
      setUpdating('');
    }
  };

  const founderName = (record: Outreach) =>
    record.founder?.founderName ||
    record.founder?.name ||
    'Unknown founder';

  const companyName = (record: Outreach) =>
    record.founder?.startupName ||
    record.founder?.company ||
    'Startup';

  const formatDate = (date?: string) =>
    date
      ? new Date(date).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      : 'Date unavailable';

  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <small>04 / KEEP THE CONVERSATION GOING</small>
          <h1>Outreach tracker</h1>
          <p>Track your drafts and keep every connection moving.</p>
        </div>

        <Button kind="outline" onClick={loadOutreach} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="empty-state">Loading your outreach activity...</div>
      ) : records.length === 0 ? (
        <div className="empty-panel tracker-empty">
          <div className="empty-icon"><Mail /></div>
          <h2>Your first hello is waiting.</h2>
          <p>Choose a founder in Discover and create your first introduction.</p>
          <Button onClick={() => go('discover')}>Discover founders</Button>
        </div>
      ) : (
        <div className="panel tracker-panel">
          <h3>Your outreach activity ({records.length})</h3>

          {records.map(record => (
            <div className="tracker-row" key={record._id}>
              <div className="avatar">
                {founderName(record)
                  .split(' ')
                  .map(part => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{founderName(record)}</b>
                <span>{companyName(record)} · {formatDate(record.createdAt)}</span>
                <span>{record.subject || 'No subject'}</span>
              </div>

              <select
                value={record.status}
                disabled={updating === record._id}
                onChange={e =>
                  updateStatus(record._id, e.target.value as Outreach['status'])
                }
                aria-label={`Update status for ${founderName(record)}`}
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="replied">Replied</option>
                <option value="no-response">No Response</option>
              </select>

              <button
                type="button"
                className="tracker-delete"
                aria-label={`Delete outreach for ${founderName(record)}`}
                title="Delete outreach"
                disabled={updating === record._id}
                onClick={() => deleteOutreach(record)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <h3 className="subheading">Outreach summary</h3>

      <div className="panel log-panel">
        {loading
          ? 'Loading summary...'
          : `${records.length} total drafts · ${
              records.filter(r => r.status === 'sent').length
            } marked sent · ${
              records.filter(r => r.status === 'replied').length
            } replies recorded.`}
      </div>
    </>
  );
}

