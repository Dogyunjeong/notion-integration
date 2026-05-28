'use client';

import { useCallback, useEffect, useState } from 'react';

interface Generation {
  command: 'page-icon' | 'icon' | 'image' | 'thumbnail';
  prompt: string;
  pageId: string;
  status: 'success' | 'failed';
  error: string | null;
  completedAt: string;
}

const COMMAND_LABEL: Record<Generation['command'], string> = {
  'page-icon': '/page-icon-gen',
  icon: '/icon-gen',
  image: '/image-gen',
  thumbnail: '/thumbnail-gen',
};

function notionPageUrl(pageId: string): string {
  return `https://www.notion.so/${pageId.replace(/-/g, '')}`;
}

export function EmojiGenerationHistory() {
  const [items, setItems] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/emoji/generations');
      if (res.ok) {
        const data = (await res.json()) as { items: Generation[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Generation history</h2>
        <button className="btn ghost" onClick={() => void load()} disabled={loading}>
          {loading ? '…' : 'Refresh'}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ marginTop: 12 }}>
          {loading ? 'Loading…' : 'No generations yet.'}
        </p>
      ) : (
        <table className="metrics">
          <thead>
            <tr>
              <th>Command</th>
              <th>Prompt</th>
              <th>Status</th>
              <th>Page</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={`${item.pageId}-${item.completedAt}-${i}`}>
                <td>
                  <code className="kbd">{COMMAND_LABEL[item.command]}</code>
                </td>
                <td title={item.error ?? undefined}>{item.prompt}</td>
                <td>
                  <span className={item.status === 'success' ? 'badge ok' : 'badge off'}>
                    {item.status}
                  </span>
                </td>
                <td>
                  <a href={notionPageUrl(item.pageId)} target="_blank" rel="noreferrer">
                    Open
                  </a>
                </td>
                <td className="muted">{new Date(item.completedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
