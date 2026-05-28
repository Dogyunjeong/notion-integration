/**
 * Read-only visual guide that mirrors Notion's "Select the events to listen to"
 * panel, with the events the product requires pre-checked. Reusable across
 * products — pass the event keys that must be subscribed.
 */
interface WebhookEventsGuideProps {
  requiredEvents: string[];
}

const PAGE_EVENTS: { key: string; label: string }[] = [
  { key: 'page.content_updated', label: 'Page content updated' },
  { key: 'page.created', label: 'Page created' },
  { key: 'page.deleted', label: 'Page deleted' },
  { key: 'page.locked', label: 'Page locked' },
  { key: 'page.moved', label: 'Page moved' },
  { key: 'page.properties_updated', label: 'Page properties updated' },
  { key: 'page.undeleted', label: 'Page undeleted' },
  { key: 'page.unlocked', label: 'Page unlocked' },
];

export function WebhookEventsGuide({ requiredEvents }: WebhookEventsGuideProps) {
  const required = new Set(requiredEvents);
  const checkedCount = PAGE_EVENTS.filter((event) => required.has(event.key)).length;
  // A dash means "some, not all" (indeterminate); a check means "all selected".
  const groupMark = checkedCount === PAGE_EVENTS.length ? '✓' : '–';

  return (
    <div className="evt-box">
      <div className="evt-head">
        <span className="evt-check on">{groupMark}</span>
        Events ({checkedCount})
      </div>

      <div className="evt-group">
        <span className="evt-group-left">
          <span className="evt-check on">{groupMark}</span>
          Page
        </span>
        <span className="evt-group-right">{PAGE_EVENTS.length} events</span>
      </div>

      <div>
        {PAGE_EVENTS.map((event) => {
          const on = required.has(event.key);
          return (
            <div key={event.key} className="evt-row">
              <span className={on ? 'evt-check on' : 'evt-check'}>{on ? '✓' : ''}</span>
              <span className={on ? 'evt-label' : 'evt-label off'}>{event.label}</span>
              <span className="evt-help" title="Notion event">
                ?
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
