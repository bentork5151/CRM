import Topbar    from '../components/Topbar';
import LeadsTable from '../components/LeadsTable';

export default function LeadsPage() {
  return (
    <>
      <Topbar title="All Leads" />
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <LeadsTable />
      </div>
    </>
  );
}
