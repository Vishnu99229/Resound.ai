import { ConnectionsPanel } from '@/components/connections/connections-panel';

export default function ConnectionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Connections</h1>
        <p className="text-muted-foreground">
          Manage integrations for your organization.
        </p>
      </div>
      <ConnectionsPanel />
    </div>
  );
}
