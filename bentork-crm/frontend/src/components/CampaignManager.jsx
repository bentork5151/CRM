import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Megaphone, Plus, X, Play, Trash2, RefreshCw,
  MessageSquare, Mail, CheckCircle2, AlertCircle,
  Loader2, ChevronDown, ChevronUp, Send, Clock
} from 'lucide-react';
import { campaignsAPI, uploadAPI } from '../services/api';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { io } from 'socket.io-client';

/* ── Status badge ─────────────────────────────────────────── */
const STATUS = {
  draft:     { cls: 'badge-gray',   icon: Clock         },
  running:   { cls: 'badge-blue',   icon: Loader2       },
  completed: { cls: 'badge-green',  icon: CheckCircle2  },
  failed:    { cls: 'badge-red',    icon: AlertCircle   },
  paused:    { cls: 'badge-yellow', icon: Clock         },
};

function CampaignBadge({ status }) {
  const s = STATUS[status] || STATUS.draft;
  const Icon = s.icon;
  return (
    <span className={s.cls}>
      <Icon className={`w-3 h-3 ${status === 'running' ? 'spinner' : ''}`} />
      {status}
    </span>
  );
}

/* ── Progress bar ─────────────────────────────────────────── */
function ProgressBar({ sent, total, failed }) {
  const pct = total > 0 ? Math.round((sent / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-500">
        <span>{sent} / {total} sent</span>
        <span>{pct}%{failed > 0 ? ` · ${failed} failed` : ''}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${pct < 100 ? 'progress-shimmer' : 'bg-emerald-500'}`}
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ── Create Campaign Modal ────────────────────────────────── */
function CreateModal({ batches, onClose, onCreate }) {
  const [form, setForm] = useState({
    name: '', type: 'sms', messageBody: '', emailSubject: '', emailBody: '',
    batchIds: [], filterStatus: ''
  });
  const [creating, setCreating] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const toggleBatch = (id) => {
    setForm(p => ({
      ...p,
      batchIds: p.batchIds.includes(id) ? p.batchIds.filter(b => b !== id) : [...p.batchIds, id]
    }));
  };

  async function handleCreate() {
    if (!form.name.trim())        return toast.error('Campaign name is required');
    if (!form.messageBody.trim()) return toast.error('Message body is required');
    if (!form.batchIds.length)    return toast.error('Select at least one contact batch');
    setCreating(true);
    try {
      const res = await campaignsAPI.create(form);
      toast.success('Campaign created!');
      onCreate(res.data.campaign);
      onClose();
    } catch (err) { toast.error(err.message); }
    finally { setCreating(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 text-lg flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blue-600" /> New Campaign
          </h2>
          <button onClick={onClose} className="btn-icon"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Name + Type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Campaign Name</label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="e.g. Summer Product Launch" className="input" />
            </div>
            <div>
              <label className="label">Type</label>
              <select value={form.type} onChange={e => set('type', e.target.value)} className="select">
                <option value="sms">📱 SMS Only</option>
                <option value="email">📧 Email Only</option>
                <option value="both">🚀 SMS + Email</option>
              </select>
            </div>
            <div>
              <label className="label">Filter Contacts</label>
              <select value={form.filterStatus} onChange={e => set('filterStatus', e.target.value)} className="select">
                <option value="">All valid contacts</option>
                <option value="new">New only</option>
                <option value="contacted">Previously contacted</option>
              </select>
            </div>
          </div>

          {/* SMS Message */}
          {['sms','both'].includes(form.type) && (
            <div>
              <label className="label flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-blue-500" /> SMS Message Body
              </label>
              <textarea value={form.messageBody}
                onChange={e => set('messageBody', e.target.value)}
                placeholder="Hi {Name}, Bentork Industries is offering… (use {Name} for personalisation)"
                className="textarea" rows={4} />
              <p className="text-xs text-gray-400 mt-1">{form.messageBody.length} chars · ~{Math.ceil(form.messageBody.length/160)} SMS part(s)</p>
            </div>
          )}

          {/* Email */}
          {['email','both'].includes(form.type) && (
            <div className="space-y-3 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
              <label className="label flex items-center gap-2 mb-0">
                <Mail className="w-3.5 h-3.5 text-blue-500" /> Email Settings
              </label>
              <div>
                <label className="label">Subject Line</label>
                <input value={form.emailSubject} onChange={e => set('emailSubject', e.target.value)}
                  placeholder="Exclusive offer from Bentork Industries" className="input" />
              </div>
              <div>
                <label className="label">Email Body (HTML supported)</label>
                <textarea value={form.emailBody} onChange={e => set('emailBody', e.target.value)}
                  placeholder="<h2>Hello!</h2><p>We have an exciting offer...</p>"
                  className="textarea font-mono text-xs" rows={5} />
              </div>
            </div>
          )}

          {/* Batch selector */}
          <div>
            <label className="label">Select Contact Batches</label>
            {batches.length === 0 ? (
              <p className="text-sm text-gray-400 italic">No batches available. Upload contacts first.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {batches.map(b => (
                  <label key={b.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors
                    ${form.batchIds.includes(b.id) ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200 hover:border-blue-200'}`}>
                    <input type="checkbox" checked={form.batchIds.includes(b.id)}
                      onChange={() => toggleBatch(b.id)} className="accent-blue-600 w-4 h-4" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{b.fileName}</p>
                      <p className="text-xs text-gray-400">{b.validRows} valid contacts</p>
                    </div>
                    <span className="badge-green text-xs">{b.validRows}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="btn-ghost flex-1 justify-center">Cancel</button>
          <button onClick={handleCreate} disabled={creating} className="btn-primary flex-1 justify-center">
            {creating ? <Loader2 className="w-4 h-4 spinner" /> : <Plus className="w-4 h-4" />}
            {creating ? 'Creating…' : 'Create Campaign'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Campaign Row ─────────────────────────────────────────── */
function CampaignRow({ campaign: initC, onDelete }) {
  const [c, setC]           = useState(initC);
  const [launching, setLaunching] = useState(false);
  const [expanded,  setExpanded]  = useState(false);

  // Listen for real-time progress from socket
  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', { transports: ['websocket','polling'] });
    socket.on('campaign_progress', d => {
      if (d.campaignId === c.id) setC(p => ({ ...p, sentCount: d.sentCount, failedCount: d.failedCount }));
    });
    socket.on('campaign_done', d => {
      if (d.campaignId === c.id) setC(p => ({ ...p, status: d.status, sentCount: d.sentCount, failedCount: d.failedCount }));
    });
    return () => socket.disconnect();
  }, [c.id]);

  async function launch() {
    setLaunching(true);
    try {
      await campaignsAPI.launch(c.id);
      setC(p => ({ ...p, status: 'running' }));
      toast.success('🚀 Campaign launched!');
    } catch (err) { toast.error(err.message); }
    finally { setLaunching(false); }
  }

  async function del() {
    if (!confirm(`Delete campaign "${c.name}"?`)) return;
    try {
      await campaignsAPI.delete(c.id);
      toast.success('Campaign deleted');
      onDelete(c.id);
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 flex items-center gap-4">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white
          ${c.type === 'sms' ? 'bg-blue-500' : c.type === 'email' ? 'bg-purple-500' : 'bg-gradient-to-br from-blue-500 to-purple-600'}`}>
          {c.type === 'sms' ? <MessageSquare className="w-5 h-5" /> : c.type === 'email' ? <Mail className="w-5 h-5" /> : <Send className="w-5 h-5" />}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{c.name}</p>
          <div className="flex items-center gap-3 mt-0.5">
            <CampaignBadge status={c.status} />
            <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
            <span className="text-xs text-gray-400 capitalize">{c.type}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {c.status === 'draft' && (
            <button onClick={launch} disabled={launching} className="btn-success">
              {launching ? <Loader2 className="w-4 h-4 spinner" /> : <Play className="w-4 h-4" />}
              {launching ? 'Launching…' : 'Launch'}
            </button>
          )}
          <button onClick={() => setExpanded(p => !p)} className="btn-ghost px-3">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {c.status !== 'running' && (
            <button onClick={del} className="btn-icon text-red-400 hover:text-red-600 hover:bg-red-50">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Progress bar (always visible if started) */}
      {['running','completed','failed'].includes(c.status) && (
        <div className="px-5 pb-3">
          <ProgressBar sent={c.sentCount} total={c.totalTargets} failed={c.failedCount} />
        </div>
      )}

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 bg-slate-50/40 space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { l: 'Targets',  v: c.totalTargets },
              { l: 'Sent',     v: c.sentCount,   c: 'text-emerald-600' },
              { l: 'Failed',   v: c.failedCount, c: 'text-red-500'     },
              { l: 'Delivery', v: c.totalTargets ? `${Math.round((c.sentCount/c.totalTargets)*100)}%` : '—' },
            ].map(s => (
              <div key={s.l} className="bg-white rounded-xl px-3 py-2 border border-gray-100 text-center">
                <p className={`text-lg font-bold ${s.c || 'text-gray-900'}`}>{s.v}</p>
                <p className="text-xs text-gray-400">{s.l}</p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl p-3 border border-gray-100">
            <p className="text-xs font-semibold text-gray-500 mb-1">Message Preview</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.messageBody}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main export ──────────────────────────────────────────── */
export default function CampaignManager() {
  const [campaigns, setCampaigns] = useState([]);
  const [batches,   setBatches]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, bRes] = await Promise.all([campaignsAPI.list(), uploadAPI.batches()]);
      setCampaigns(cRes.data.campaigns);
      setBatches(bRes.data.batches);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="btn-ghost"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> New Campaign
          </button>
        </div>
      </div>

      {/* Campaign list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-500 spinner" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="card-pad text-center py-16">
          <Megaphone className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-semibold text-gray-700">No campaigns yet</p>
          <p className="text-sm text-gray-400 mt-1">Create your first Cold SMS or Email campaign</p>
          <button onClick={() => setShowModal(true)} className="btn-primary mt-4 mx-auto">
            <Plus className="w-4 h-4" /> Create Campaign
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(c => (
            <CampaignRow key={c.id} campaign={c}
              onDelete={id => setCampaigns(prev => prev.filter(x => x.id !== id))} />
          ))}
        </div>
      )}

      {showModal && (
        <CreateModal
          batches={batches}
          onClose={() => setShowModal(false)}
          onCreate={newC => setCampaigns(prev => [newC, ...prev])}
        />
      )}
    </div>
  );
}
