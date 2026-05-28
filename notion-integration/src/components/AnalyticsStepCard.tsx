'use client';

import type { ReactNode } from 'react';

interface AnalyticsStepCardProps {
  step: number;
  title: string;
  done: boolean;
  description: string;
  children: ReactNode;
}

// One numbered card in the connect/setup pipeline. The badge reflects whether the
// step is complete so the user can see at a glance what is left to do.
export function AnalyticsStepCard({ step, title, done, description, children }: AnalyticsStepCardProps) {
  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>
          {step}. {title}
        </h2>
        <span className={`badge ${done ? 'ok' : 'off'}`}>{done ? 'Done' : 'Pending'}</span>
      </div>
      <p style={{ marginTop: 8 }}>{description}</p>
      {children}
    </div>
  );
}
