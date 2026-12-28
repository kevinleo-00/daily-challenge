import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** A screen with nothing to show yet: an icon in a tinted disc, a title, what to do about it, and at most one action. */
export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={34} />
      </span>
      <h2 className="empty-title">{title}</h2>
      <p className="empty-body">{body}</p>
      {action}
    </div>
  );
}
