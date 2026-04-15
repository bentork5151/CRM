import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar       from './components/Sidebar';
import Topbar        from './components/Topbar';
import Dashboard     from './pages/Dashboard';
import UploadPage    from './pages/UploadPage';
import LeadsPage     from './pages/LeadsPage';
import CampaignsPage from './pages/CampaignsPage';

function AppShell({ children, title }) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: { borderRadius: '12px', fontSize: '13px', fontWeight: 500 },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <AppShell>
        <Routes>
          <Route path="/"          element={<><Topbar title="Dashboard" /><Dashboard /></>} />
          <Route path="/upload"    element={<UploadPage />}    />
          <Route path="/leads"     element={<LeadsPage />}     />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="*"          element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </>
  );
}
