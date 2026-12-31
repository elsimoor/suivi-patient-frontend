import type { FollowUpStatus } from '@/lib/types';

export const SYMPTOM_CHIPS = [
  'No discomfort',
  'Mild swelling',
  'Sensitivity to cold',
  'Tight sutures',
  'Bleeding',
  'Jaw stiffness',
] as const;

export const QUICK_QUESTION_CHIPS = [
  'Is mild swelling normal?',
  'When can I brush normally?',
  'Can I eat solid food?',
  'I need to reschedule',
] as const;

export interface FaqItem {
  id: string;
  title: string;
  summary: string;
  content: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'swelling',
    title: 'Swelling & Recovery Timeline',
    summary: 'What to expect during the first few days of healing.',
    content:
      'Mild swelling and tenderness usually peak around 48 to 72 hours after treatment and gradually improve over the next several days. Use a cold compress wrapped in a soft cloth for 15–20 minutes at a time during the first 24 hours, and keep your head slightly elevated when resting.',
  },
  {
    id: 'brushing',
    title: 'Brushing & Gentle Rinsing',
    summary: 'How to keep your mouth clean without irritating healing tissue.',
    content:
      'Continue brushing your other teeth gently using a soft-bristled toothbrush. Avoid vigorous brushing directly over the treated site for the first couple of days. Starting 24 hours after your visit, rinse gently with warm salt water (1/2 teaspoon salt in a glass of warm water) after meals and before bed.',
  },
  {
    id: 'eating',
    title: 'Eating & Drinking',
    summary: 'Safe foods, textures, and hydration tips while healing.',
    content:
      'Stick to soft, lukewarm or cool foods such as yogurt, smoothies (with a spoon, avoid straws), scrambled eggs, mashed vegetables, and soups. Chew on the opposite side of your mouth and avoid crunchy, spicy, sticky, or very hot foods until your dentist confirms it is safe to resume normal eating.',
  },
  {
    id: 'pain',
    title: 'Pain & Comfort Tips',
    summary: 'Managing mild discomfort and tracking your pain score.',
    content:
      'Take any prescribed or dentist-recommended medication exactly as directed. Mild soreness should steadily decrease day by day. Logging your pain score in your check-ins helps your dentist track your comfort and adjust your care plan early if needed.',
  },
  {
    id: 'photos',
    title: 'Taking Clear Follow-Up Photos',
    summary: 'Simple tips for accurate remote dental review.',
    content:
      'Stand near a window or turn on a bright overhead light so your teeth and gums are evenly lit. Hold your phone steady, use the rear camera if possible, and gently retract your cheek or lip with clean fingers so the treated area is clearly visible without blur.',
  },
];

export const JOURNEY_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'sent', label: 'Sent' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
] as const;

export function getJourneyStepIndex(status: FollowUpStatus, hasJustSubmitted: boolean): number {
  if (status === 'completed') return 4;
  if (hasJustSubmitted || status === 'photos_received') return 2;
  if (status === 'needs_retake') return 1;
  return 0;
}

export function getCountdownLabel(
  dueDate?: string | null,
): { text: string; urgent: boolean } | null {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const diffDays = Math.round((startOfDue - startOfToday) / 86400000);

  if (diffDays < 0) {
    const days = Math.abs(diffDays);
    return { text: `Overdue by ${days} ${days === 1 ? 'day' : 'days'}`, urgent: true };
  }
  if (diffDays === 0) return { text: 'Due today', urgent: true };
  if (diffDays === 1) return { text: 'Due tomorrow', urgent: false };
  return { text: `Due in ${diffDays} days`, urgent: false };
}
