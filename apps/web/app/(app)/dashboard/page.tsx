import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { createCaller } from '@/lib/trpc/server';

const stats = [
  { label: 'Contacts', value: '0' },
  { label: 'Active campaigns', value: '0' },
  { label: 'Meetings booked', value: '0' },
];

export default async function DashboardPage() {
  const caller = await createCaller();
  const org = await caller.org.current();

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to Resound, {org.name}</CardTitle>
            <CardDescription>
              Connect your CRM and email sender to get started.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button disabled>Connect CRM</Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Available in Phase 1</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button disabled variant="outline">
                    Connect email sender
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Available in Phase 1</TooltipContent>
            </Tooltip>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardHeader>
                <CardDescription>{stat.label}</CardDescription>
                <CardTitle className="text-3xl">{stat.value}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}
