import { useEffect, useState } from 'react';
import { Users, Send, Mail, AlertCircle, FolderOpen, Megaphone, BarChart2 } from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { dashboardAPI } from '../services/api';
import StatCard from '../components/StatCard';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler);

const STATUS_COLORS = {
  new:       '#3b82f6',
  contacted: '#f59e0b',
  replied:   '#10b981',
  opted_out: '#ef4444',
};

export default function Dashboard() {
  const [stats,    setStats]    = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([dashboardAPI.stats(), dashboardAPI.activity()])
      .then(([s, a]) => { setStats(s.data); setActivity(a.data.activity); })
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const s = stats?.stats || {};

  /* ── Chart data ─────────────────────────────────────────── */
  const channelData = {
    labels: ['SMS Sent', 'Email Sent', 'Failed'],
    datasets: [{
      data:  [s.smsSent || 0, s.emailSent || 0, s.failed || 0],
      backgroundColor: ['#3b82f6', '#8b5cf6', '#ef4444'],
      borderWidth: 0, hoverOffset: 6,
    }],
  };

  const statusLabels  = (stats?.leadsByStatus || []).map(r => r.status);
  const statusCounts  = (stats?.leadsByStatus || []).map(r => parseInt(r.count));
  const statusData = {
    labels: statusLabels.map(l => l.charAt(0).toUpperCase() + l.slice(1)),
    datasets: [{
      label: 'Contacts',
      data:  statusCounts,
      backgroundColor: statusLabels.map(l => STATUS_COLORS[l] || '#94a3b8'),
      borderRadius: 8, borderSkipped: false,
    }],
  };

  const activityData = {
    labels: activity.map(r => format(new Date(r.date), 'MMM d')),
    datasets: [
      { label: 'SMS',   data: activity.map(r => parseInt(r.sms)   || 0), backgroundColor: 'rgba(59,130,246,0.7)',  borderRadius: 4 },
      { label: 'Email', data: activity.map(r => parseInt(r.email) || 0), backgroundColor: 'rgba(139,92,246,0.7)', borderRadius: 4 },
    ],
  };

  const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 14, font: { size: 12 } } } } };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-7 animate-fade-in">
      {/* Greeting */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome back 👋</h2>
        <p className="text-gray-500 text-sm mt-0.5">{format(new Date(), 'EEEE, MMMM d, yyyy')} · Here's your outreach overview</p>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard icon={Users}    label="Total Contacts"   value={s.totalLeads}     color="blue"   />
        <StatCard icon={Users}    label="Valid Contacts"   value={s.validLeads}     color="green"  />
        <StatCard icon={FolderOpen} label="Upload Batches" value={s.totalBatches}   color="slate"  />
        <StatCard icon={Megaphone} label="Campaigns"       value={s.totalCampaigns} color="purple" />
        <StatCard icon={Send}     label="SMS Sent"         value={s.smsSent}        color="blue"   />
        <StatCard icon={Mail}     label="Emails Sent"      value={s.emailSent}      color="purple" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity bar chart */}
        <div className="card-pad lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Send Activity (Last 30 days)</h3>
            <BarChart2 className="w-4 h-4 text-gray-400" />
          </div>
          <div style={{ height: 220 }}>
            {activity.length > 0
              ? <Bar data={activityData} options={{ ...chartOpts, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, grid: { color: '#f1f5f9' } } }, plugins: { ...chartOpts.plugins, legend: { position: 'bottom' } } }} />
              : <div className="flex items-center justify-center h-full text-gray-300 text-sm">No activity yet — launch a campaign to see data here.</div>
            }
          </div>
        </div>

        {/* Doughnut */}
        <div className="card-pad">
          <h3 className="font-semibold text-gray-900 mb-4">Channel Breakdown</h3>
          <div style={{ height: 180 }}>
            <Doughnut data={channelData} options={{ ...chartOpts, cutout: '68%' }} />
          </div>
          <div className="mt-4 space-y-1.5">
            {[['SMS Sent', s.smsSent, '#3b82f6'], ['Email Sent', s.emailSent, '#8b5cf6'], ['Failed', s.failed, '#ef4444']].map(([l, v, c]) => (
              <div key={l} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-gray-600"><span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />{l}</span>
                <span className="font-semibold text-gray-900">{(v || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lead status chart + recent campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-pad">
          <h3 className="font-semibold text-gray-900 mb-4">Contacts by Status</h3>
          <div style={{ height: 200 }}>
            {statusLabels.length > 0
              ? <Bar data={statusData} options={{ ...chartOpts, plugins: { ...chartOpts.plugins, legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#f1f5f9' } } } }} />
              : <div className="flex items-center justify-center h-full text-gray-300 text-sm">No contacts yet</div>
            }
          </div>
        </div>

        <div className="card-pad lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4">Recent Campaigns</h3>
          {!stats?.recentCampaigns?.length ? (
            <div className="text-gray-400 text-sm py-8 text-center">No campaigns yet.</div>
          ) : (
            <div className="space-y-2">
              {stats.recentCampaigns.map(c => {
                const pct = c.totalTargets > 0 ? Math.round((c.sentCount / c.totalTargets) * 100) : 0;
                return (
                  <div key={c.id} className="flex items-center gap-4 px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div className={`w-2 h-8 rounded-full flex-shrink-0 ${c.status === 'completed' ? 'bg-emerald-400' : c.status === 'running' ? 'bg-blue-400' : c.status === 'failed' ? 'bg-red-400' : 'bg-gray-300'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{c.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">{pct}%</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-gray-900">{c.sentCount}/{c.totalTargets}</p>
                      <p className="text-xs text-gray-400 capitalize">{c.type}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
