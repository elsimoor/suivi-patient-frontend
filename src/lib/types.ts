export type FollowUpStatus =
  | 'pending'
  | 'photos_received'
  | 'needs_retake'
  | 'completed';

export type DentalAngle =
  | 'frontal'
  | 'left_lateral'
  | 'right_lateral'
  | 'upper_occlusal'
  | 'lower_occlusal'
  | 'extraoral';

export type FeedbackAction = 'comment' | 'needs_retake' | 'completed';

export type StorageProvider = 'firebase' | 'local';

export interface BaselinePhoto {
  _id?: string;
  angle: DentalAngle | string;
  url: string;
  label?: string;
  capturedAt?: string;
}

export interface SubmissionMedia {
  _id?: string;
  kind: 'image' | 'video';
  angle?: DentalAngle | string;
  url: string;
  storageKey?: string;
  storageProvider?: StorageProvider;
  mimeType?: string;
  size?: number;
}

export interface FollowUpSubmission {
  _id?: string;
  patientNote?: string;
  painLevel?: number | null;
  media: SubmissionMedia[];
  submittedAt: string;
}

export interface DentistFeedback {
  _id?: string;
  message: string;
  action: FeedbackAction;
  createdAt: string;
}

export interface PatientAuthInfo {
  username?: string;
  requireLogin?: boolean;
  hasPassword?: boolean;
  passwordUpdatedAt?: string | null;
}

export interface ChecklistItem {
  _id?: string;
  id?: string;
  label: string;
  completed: boolean;
  completedAt?: string | null;
  createdAt?: string;
}

export interface FollowUpMessage {
  _id?: string;
  sender: 'dentist' | 'patient';
  text: string;
  createdAt: string;
  read?: boolean;
  audioUrl?: string | null;
  durationSec?: number | null;
  readAt?: string | null;
}

export interface AnalyticsSummary {
  total: number;
  byStatus: Record<FollowUpStatus, number>;
  overdueCount: number;
  avgPainLevel: number | null;
  responseRatePercent: number;
  submissionsThisWeek: number;
  activeWithLogin: number;
}

export interface FollowUp {
  _id: string;
  localPatientId?: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  status: FollowUpStatus;
  instructions?: string;
  requestedAngles: DentalAngle[];
  requireVideo: boolean;
  painScaleRequired: boolean;
  dueDate?: string | null;
  recurrenceIntervalDays?: number | null;
  roundNumber?: number | null;
  totalRounds?: number | null;
  parentFollowUpId?: string | null;
  baselinePhotos: BaselinePhoto[];
  submissions: FollowUpSubmission[];
  dentistFeedback: DentistFeedback[];
  careChecklist?: ChecklistItem[];
  messages?: FollowUpMessage[];
  patientAuth?: PatientAuthInfo;
  magicToken?: string;
  magicLink?: string;
  magicTokenExpiresAt?: string;
  portalOpenedAt?: string | null;
  lastSeenAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HealthResponse {
  status: string;
  service?: string;
  database?: string;
  storage?: StorageProvider | string;
  storageProvider?: StorageProvider | string;
  firebaseEnabled?: boolean;
  timestamp?: string;
}

export interface CreateFollowUpPayload {
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  instructions?: string;
  requestedAngles: DentalAngle[];
  requireVideo?: boolean;
  painScaleRequired?: boolean;
  dueDate?: string | null;
  recurrenceIntervalDays?: number | null;
  totalRounds?: number | null;
  localPatientId?: string;
  baselinePhotos?: BaselinePhoto[];
  patientAuth?: {
    username: string;
    password: string;
    requireLogin?: boolean;
  };
  careChecklist?: string[];
}

export interface UpdateFollowUpStatusPayload {
  status?: FollowUpStatus;
  action?: FeedbackAction;
  message?: string;
  instructions?: string;
}

export interface UpdateCredentialsPayload {
  username?: string;
  password?: string;
  requireLogin?: boolean;
  generateNewPassword?: boolean;
}

export interface UpdateCredentialsResponse {
  username: string;
  requireLogin: boolean;
  temporaryPassword?: string;
  loginUrl: string;
  whatsappUrl: string;
  smsUrl: string;
}

export interface ChecklistActionPayload {
  action: 'add' | 'toggle' | 'remove';
  label?: string;
  itemId?: string;
  completed?: boolean;
}

export interface LatestRoundHint {
  id: string;
  roundNumber: number;
  status: FollowUpStatus;
  token: string;
  dueDate?: string;
}

export interface PortalFollowUp {
  latestRound?: LatestRoundHint | null;
  _id: string;
  patientName: string;
  status: FollowUpStatus;
  instructions?: string;
  requestedAngles: DentalAngle[];
  requireVideo: boolean;
  painScaleRequired: boolean;
  dueDate?: string | null;
  recurrenceIntervalDays?: number | null;
  roundNumber?: number | null;
  totalRounds?: number | null;
  parentFollowUpId?: string | null;
  dentistFeedback: DentistFeedback[];
  submissions?: FollowUpSubmission[];
  careChecklist?: ChecklistItem[];
  messages?: FollowUpMessage[];
  patientAuth?: PatientAuthInfo;
  magicToken?: string;
  submissionsCount?: number;
  lastSubmittedAt?: string | null;
  expiresAt?: string;
}

export type NotificationType =
  | 'submission'
  | 'message'
  | 'retake'
  | 'new_request'
  | 'completed';

export interface AppNotification {
  _id?: string;
  id?: string;
  type: NotificationType;
  title: string;
  body?: string;
  message?: string;
  read: boolean;
  followUpId?: string;
  magicToken?: string;
  patientName?: string;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

export interface NextRoundPayload {
  instructions?: string;
  dueInDays?: number;
  requestedAngles?: DentalAngle[];
  requireVideo?: boolean;
}

export interface NextRoundResponse {
  followUp: FollowUp;
  magicLink: string;
  loginUrl: string;
  whatsappUrl: string;
  smsUrl: string;
}

export interface TimelineNode {
  _id: string;
  roundNumber: number;
  status: FollowUpStatus;
  createdAt: string;
  dueDate: string | null;
  photoCount: number;
  submissionCount: number;
  latestPainLevel: number | null;
  instructionsPreview: string;
}

export interface TimelineResponse {
  rootId: string;
  currentId: string;
  nodes: TimelineNode[];
}

export type PortalResponse =
  | {
      requiresAuth: true;
      usernameHint?: string;
      patientName: string;
      status: FollowUpStatus;
    }
  | {
      requiresAuth: false;
      followUp: PortalFollowUp;
    };

export interface PatientLoginResponse {
  sessionToken: string;
  username: string;
  followUps: PortalFollowUp[];
}

export interface DentistProfile {
  authenticated?: boolean;
  role?: 'dentist' | string;
  email: string;
  displayName?: string;
}

export interface DirectoryPatient {
  id?: string;
  key?: string;
  localPatientId?: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  hasLogin?: boolean;
  requireLogin?: boolean;
  username?: string;
  totalFollowUps: number;
  activeFollowUps: number;
  completedFollowUps: number;
  overdueCount: number;
  latestStatus?: FollowUpStatus;
  latestPainLevel?: number | null;
  latestFollowUpId?: string;
  latestUpdatedAt?: string;
}

export interface InboxThread {
  followUpId: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  status: FollowUpStatus;
  messageCount: number;
  lastMessage?: FollowUpMessage | null;
  lastMessageAt?: string;
  messages: FollowUpMessage[];
  unreadCount?: number;
  updatedAt?: string;
}

export interface MyPortalFollowUpsResponse {
  username: string;
  followUps: PortalFollowUp[];
}

export const CARE_CHECKLIST_PRESETS = [
  'Take prescribed medication',
  'Gentle salt water rinse (2x/day)',
  'Brush gently around the area',
  'Soft foods only today',
  'Apply ice pack if swollen',
  'Avoid hot drinks & smoking',
];

export const ALL_DENTAL_ANGLES: DentalAngle[] = [
  'frontal',
  'left_lateral',
  'right_lateral',
  'upper_occlusal',
  'lower_occlusal',
  'extraoral',
];

export const ANGLE_META: Record<
  DentalAngle,
  {
    label: string;
    shortLabel: string;
    tip: string;
  }
> = {
  frontal: {
    label: 'Frontal Bite',
    shortLabel: 'Frontal',
    tip: 'Bite gently together on your back teeth and photograph straight-on in good light.',
  },
  left_lateral: {
    label: 'Left Lateral',
    shortLabel: 'Left Side',
    tip: 'Keep teeth closed, gently pull the left cheek back, and shoot from the left side.',
  },
  right_lateral: {
    label: 'Right Lateral',
    shortLabel: 'Right Side',
    tip: 'Keep teeth closed, gently pull the right cheek back, and shoot from the right side.',
  },
  upper_occlusal: {
    label: 'Upper Occlusal',
    shortLabel: 'Upper Arch',
    tip: 'Tilt your head back slightly, open wide, and photograph the biting surface of your upper teeth.',
  },
  lower_occlusal: {
    label: 'Lower Occlusal',
    shortLabel: 'Lower Arch',
    tip: 'Open wide and angle the camera downward to capture the full lower arch clearly.',
  },
  extraoral: {
    label: 'Extraoral Smile',
    shortLabel: 'Smile',
    tip: 'Face the camera straight-on with a natural relaxed smile in even lighting.',
  },
};

export function getAngleLabel(angle?: string): string {
  if (!angle) return 'General Photo';
  const meta = ANGLE_META[angle as DentalAngle];
  return meta ? meta.label : angle.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const STATUS_META: Record<
  FollowUpStatus,
  {
    label: string;
    description: string;
    badgeClass: string;
    dotClass: string;
    borderClass: string;
  }
> = {
  pending: {
    label: 'Pending',
    description: 'Waiting for patient submission',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    dotClass: 'bg-sky-500',
    borderClass: 'border-sky-200 dark:border-sky-800/60',
  },
  photos_received: {
    label: 'Photos Received',
    description: 'Ready for dentist review',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70',
    dotClass: 'bg-teal-500',
    borderClass: 'border-teal-200 dark:border-teal-800/60',
  },
  needs_retake: {
    label: 'Needs Retake',
    description: 'Additional photos requested',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    dotClass: 'bg-amber-500',
    borderClass: 'border-amber-200 dark:border-amber-800/60',
  },
  completed: {
    label: 'Completed',
    description: 'Follow-up reviewed and closed',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
    borderClass: 'border-emerald-200 dark:border-emerald-800/60',
  },
};
