import Topbar          from '../components/Topbar';
import CampaignManager from '../components/CampaignManager';

export default function CampaignsPage() {
  return (
    <>
      <Topbar title="Campaign Manager" />
      <div className="p-6 lg:p-8 max-w-5xl mx-auto">
        <CampaignManager />
      </div>
    </>
  );
}
