import { useEffect, useState, useCallback } from 'react';
import { Search, Filter, Trash2, RefreshCw, ChevronLeft, ChevronRight, UserCheck, PhoneOff } from 'lucide-react';
import { leadsAPI } from '../services/api';
import toast from 'react-hot-toast';

const STATUS_META = {
  new:        { label: 'New',        cls: 'badge-blue'   },
  contacted:  { label: 'Contacted',  cls: 'badge-yellow' },
  replied:    { label: 'Replied',    cls: 'badge-green'  },
  opted_out:  { label: 'Opted Out',  cls: 'badge-red'    },
};

export default function LeadsTable({ batchId, compact = false }) {
  const [leads,      setLeads]      = useState([]);
  const [total,      setTotal]      = useState(0);
  const [pages,      setPages]      = useState(1);
  const [page,       setPage]       = useState(1);
  const [search,     setSearch]     = useState('');
  const [status,     setStatus]     = useState('');
  const [loading,    setLoading]    = useState(true);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 50, search, ...(status && { status }), ...(batchId && { batchId }) };
      const res = await leadsAPI.list(params);
      setLeads(res.data.leads);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  }, [page, search, status, batchId]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  async function updateStatus(id, newStatus) {
    try {
      await leadsAPI.updateStatus(id, newStatus);
      setLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
    } catch (err) { toast.error(err.message); }
  }

  async function deleteLead(id) {
    if (!confirm('Delete this lead?')) return;
    try {
      await leadsAPI.delete(id);
      toast.success('Lead removed');
      fetchLeads();
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Toolbar */}
      {!compact && (
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search name, phone, email…" className="input pl-10 text-sm" />
          </div>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
            className="select text-sm w-auto min-w-36">
            <option value="">All Statuses</option>
            {Object.entries(STATUS_META).map(([v,m]) => (
              <option key={v} value={v}>{m.label}</option>
            ))}
          </select>
          <button onClick={fetchLeads} className="btn-ghost">
            <RefreshCw className="w-4 h-4" />
          </button>
          <p className="text-sm text-gray-500 ml-auto">{total.toLocaleString()} contacts</p>
        </div>
      )}

      {/* Table */}
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              {!compact && <th>Status</th>}
              {!compact && <th>Batch</th>}
              <th className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {[80,100,160,80,100,60].map((w, j) => (
                      <td key={j}><div className={`h-3.5 bg-gray-100 rounded animate-pulse`} style={{ width: w }} /></td>
                    ))}
                  </tr>
                ))
              : leads.length === 0
                ? <tr><td colSpan={6} className="py-12 text-center text-gray-400">No leads found</td></tr>
                : leads.map(lead => (
                    <tr key={lead.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {lead.name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <span className="font-medium text-gray-900 text-sm">{lead.name}</span>
                        </div>
                      </td>
                      <td><span className="font-mono text-xs text-gray-600">{lead.phone}</span></td>
                      <td className="text-xs text-gray-500">{lead.email || <span className="text-gray-300">—</span>}</td>
                      {!compact && (
                        <td>
                          <select
                            value={lead.status}
                            onChange={e => updateStatus(lead.id, e.target.value)}
                            className={`text-xs border rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer font-semibold
                              ${lead.status === 'new' ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : lead.status === 'contacted' ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : lead.status === 'replied' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'}`}
                          >
                            {Object.entries(STATUS_META).map(([v, m]) => (
                              <option key={v} value={v}>{m.label}</option>
                            ))}
                          </select>
                        </td>
                      )}
                      {!compact && (
                        <td className="text-xs text-gray-400 max-w-[120px] truncate" title={lead.batch?.fileName}>
                          {lead.batch?.fileName || '—'}
                        </td>
                      )}
                      <td className="text-center">
                        <button onClick={() => deleteLead(lead.id)}
                          className="btn-icon text-red-400 hover:text-red-600 hover:bg-red-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">Page {page} of {pages}</p>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-ghost px-3 py-2 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-2 disabled:opacity-40">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
