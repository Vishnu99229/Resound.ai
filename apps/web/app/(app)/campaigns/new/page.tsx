import { CampaignWizard } from '@/components/campaigns/campaign-wizard';

export default function NewCampaignPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Create campaign</h1>
        <p className="text-muted-foreground">
          Set up your campaign, validate contacts, and launch through your ESP.
        </p>
      </div>
      <CampaignWizard />
    </div>
  );
}
