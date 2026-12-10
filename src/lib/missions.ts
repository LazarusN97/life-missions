import { colors } from '@/theme';
import type { Mission, MissionStatus } from '@/types/database';

export const ACTIVE: MissionStatus[] = ['offered', 'accepted', 'submitted'];

/** Who confirms: the giver, or for a self-mission, the partner. Mirrors can_confirm() in SQL. */
export function canConfirm(m: Mission, me: string) {
  return m.giver_id !== m.assignee_id ? me === m.giver_id : me !== m.assignee_id;
}

export const statusLabel: Record<MissionStatus, string> = {
  offered: 'New offer',
  accepted: 'In progress',
  declined: 'Declined',
  submitted: 'Needs confirming',
  completed: 'Passed',
  failed: 'Failed',
  cancelled: 'Called off',
};

export const statusColor: Record<MissionStatus, string> = {
  offered: colors.gold,
  accepted: colors.cyan,
  submitted: colors.pink,
  completed: colors.green,
  failed: colors.danger,
  declined: colors.muted,
  cancelled: colors.muted,
};

export function deadlineText(deadline: string | null) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms < 0) return 'Overdue';
  const hours = Math.round(ms / 36e5);
  if (hours < 24) return `${hours}h left`;
  return `${Math.round(hours / 24)}d left`;
}
