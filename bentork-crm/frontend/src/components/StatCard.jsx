export default function StatCard({ icon: Icon, label, value, sub, color = 'blue', trend }) {
  const palette = {
    blue:   { bg: 'bg-blue-100',    icon: 'text-blue-600'   },
    green:  { bg: 'bg-emerald-100', icon: 'text-emerald-600'},
    amber:  { bg: 'bg-amber-100',   icon: 'text-amber-600'  },
    red:    { bg: 'bg-red-100',     icon: 'text-red-600'    },
    purple: { bg: 'bg-purple-100',  icon: 'text-purple-600' },
    slate:  { bg: 'bg-slate-100',   icon: 'text-slate-600'  },
  };
  const c = palette[color] || palette.blue;

  return (
    <div className="stat-card group hover:shadow-md transition-shadow">
      <div className={`stat-icon ${c.bg}`}>
        <Icon className={`w-6 h-6 ${c.icon}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-2xl font-bold text-gray-900 leading-tight">
          {value?.toLocaleString() ?? '—'}
        </p>
        <p className="text-sm font-medium text-gray-500 mt-0.5 truncate">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
      {trend !== undefined && (
        <span className={`text-xs font-semibold px-2 py-1 rounded-full self-start ${trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </span>
      )}
    </div>
  );
}
