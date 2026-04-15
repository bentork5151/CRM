import { useState } from 'react';
import { NavLink }  from 'react-router-dom';
import { Menu, X, LayoutDashboard, Upload, Users, Megaphone, Building2 } from 'lucide-react';

const links = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/upload',    icon: Upload,          label: 'Upload Contacts' },
  { to: '/leads',     icon: Users,           label: 'All Leads'       },
  { to: '/campaigns', icon: Megaphone,       label: 'Campaigns'       },
];

export default function Topbar({ title }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile bar */}
      <header className="lg:hidden bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <p className="font-bold text-gray-900 text-sm">{title || 'Bentork CRM'}</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-icon">
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="font-bold text-gray-900">Menu</p>
              <button onClick={() => setOpen(false)} className="btn-icon"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {links.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Icon className="w-5 h-5" />{label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop page header */}
      <div className="hidden lg:flex items-center px-8 py-5 bg-white border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      </div>
    </>
  );
}
