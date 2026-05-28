'use client';

import { useCallback, useState } from 'react';

import { AnalyticsControlPanel } from '@/components/AnalyticsControlPanel';
import { AnalyticsGoogleForm } from '@/components/AnalyticsGoogleForm';
import { AnalyticsPropertyForm } from '@/components/AnalyticsPropertyForm';
import { AnalyticsSetupForm } from '@/components/AnalyticsSetupForm';
import { AnalyticsStepCard } from '@/components/AnalyticsStepCard';
import { NotionConnectionPanel } from '@/components/NotionConnectionPanel';
import type { AnalyticsStatus } from '@/app/api/analytics/status/route';

interface AnalyticsDashboardProps {
  initialStatus: AnalyticsStatus;
}

// Orchestrates the connect/setup pipeline. Each step component reports completion
// back up; the dashboard re-reads the canonical status from the API so the badges
// and the "Sync now" readiness reflect the real persisted state.
export function AnalyticsDashboard({ initialStatus }: AnalyticsDashboardProps) {
  const [status, setStatus] = useState<AnalyticsStatus>(initialStatus);

  const refreshStatus = useCallback(async () => {
    const res = await fetch('/api/analytics/status');
    if (!res.ok) {
      return;
    }
    setStatus((await res.json()) as AnalyticsStatus);
  }, []);

  const propertyChosen = status.ga4PropertyId !== null;
  const readyToSync = status.notionConnected && propertyChosen && status.databasesSetUp;

  return (
    <>
      <AnalyticsStepCard
        step={1}
        title="Connect Notion"
        done={status.notionConnected}
        description="Paste your Notion internal integration token so the sync can write to your metrics database."
      >
        <NotionConnectionPanel
          product="analytics"
          bare
          webhook={false}
          onChange={() => void refreshStatus()}
        />
      </AnalyticsStepCard>

      <AnalyticsStepCard
        step={2}
        title="Add Google Analytics access"
        done={status.googleConnected}
        description="Submit a Google service-account key with read access to your GA4 data."
      >
        <AnalyticsGoogleForm
          connected={status.googleConnected}
          clientEmail={status.googleClientEmail}
          onSaved={() => void refreshStatus()}
        />
      </AnalyticsStepCard>

      <AnalyticsStepCard
        step={3}
        title="Set the GA4 property"
        done={propertyChosen}
        description="Enter which Google Analytics 4 property to sync metrics from."
      >
        {status.googleConnected ? (
          <AnalyticsPropertyForm
            currentPropertyId={status.ga4PropertyId}
            onSaved={() => void refreshStatus()}
          />
        ) : (
          <p className="muted">Add the service account first, then set a property.</p>
        )}
      </AnalyticsStepCard>

      <AnalyticsStepCard
        step={4}
        title="Set up Notion databases"
        done={status.databasesSetUp}
        description="Create the Product Metrics and Control Panel databases the sync writes to."
      >
        {status.notionConnected ? (
          <AnalyticsSetupForm done={status.databasesSetUp} onComplete={() => void refreshStatus()} />
        ) : (
          <p className="muted">Connect Notion first to set up the databases.</p>
        )}
      </AnalyticsStepCard>

      <AnalyticsStepCard
        step={5}
        title="Control panel"
        done={status.lastSyncedAt !== null}
        description="Your databases, sync settings, and the manual sync trigger. The sync also runs hourly and from the Notion control panel."
      >
        {status.databasesSetUp ? (
          <AnalyticsControlPanel
            status={status}
            ready={readyToSync}
            onSynced={() => void refreshStatus()}
          />
        ) : (
          <p className="muted">Set up the databases first to use the control panel.</p>
        )}
      </AnalyticsStepCard>
    </>
  );
}
