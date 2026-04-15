import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Upload, Users, Megaphone, BarChart2, Building2 } from 'lucide-react';

const links = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/upload',    icon: Upload,          label: 'Upload Contacts' },
  { to: '/leads',     icon: Users,           label: 'All Leads'       },
  { to: '/campaigns', icon: Megaphone,       label: 'Campaigns'       },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 h-screen sticky top-0 flex-shrink-0">
      {/* Brand */}
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl flex items-center justify-center shadow-md">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm leading-tight">Bentork Industries</p>
            <p className="text-xs text-gray-400">SMS & Email Platform</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Navigation</p>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon className="w-4.5 h-4.5 w-5 h-5 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-100">
        <p className="text-xs text-gray-400">© 2024 Bentork Industries</p>
        <p className="text-xs text-gray-300 mt-0.5">Cold Outreach Platform v1.0</p>
      </div>
    </aside>
  );
}
