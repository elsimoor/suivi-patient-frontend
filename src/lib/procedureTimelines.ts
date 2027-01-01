export type ProcedureId =
  | 'extraction'
  | 'implant'
  | 'endocrown'
  | 'aligners'
  | 'whitening';

export interface TimelineMilestone {
  phase: string;
  title: string;
  detail: string;
}

export interface ProcedureTimeline {
  id: ProcedureId;
  label: string;
  summary: string;
  milestones: TimelineMilestone[];
  defaultChecklist: string[];
  defaultInstructions: string;
}

export const PROCEDURE_TIMELINES: ProcedureTimeline[] = [
  {
    id: 'extraction',
    label: 'Tooth Extraction',
    summary: 'Protect the blood clot, manage swelling, and transition back to normal brushing.',
    milestones: [
      {
        phase: 'Day 0',
        title: 'Gauze & cold pack',
        detail:
          'Bite gently on folded gauze for 30–45 minutes to stabilize the clot. Apply an ice pack outside the cheek in 15-minute intervals and avoid rinsing or spitting.',
      },
      {
        phase: 'Day 1–2',
        title: 'Soft diet & gentle salt rinse',
        detail:
          'Eat cool, soft foods (yogurt, soup, mashed potatoes). Start gentle warm saltwater rinses after meals without swishing forcefully. No straws or smoking.',
      },
      {
        phase: 'Day 3–5',
        title: 'Swelling peaks & subsides',
        detail:
          'Swelling and mild stiffness typically peak around day 3, then gradually improve. Switch to a warm compress if jaw tightness persists and keep taking prescribed medication.',
      },
      {
        phase: 'Day 7',
        title: 'Suture check / normal brushing',
        detail:
          'Dissolvable stitches begin to loosen or are removed at your visit. Resume gentle normal brushing near the healing site as comfort allows.',
      },
    ],
    defaultChecklist: [
      'Bite on gauze gently until oozing stops',
      'Apply ice pack 15 min on / 15 min off (first 24h)',
      'Avoid straws, spitting, and smoking for 72h',
      'Rinse gently with warm salt water after meals (from day 1)',
      'Eat cool, soft foods and chew on the opposite side',
      'Send follow-up healing photo if requested',
    ],
    defaultInstructions:
      'Tooth Extraction care: Protect the clot during the first 24 hours—no rinsing, spitting, or straws. Starting day 1, rinse gently with warm salt water after meals, stick to soft foods, and take prescribed pain relief as directed. Send a clear photo of the extraction site so we can monitor healing.',
  },
  {
    id: 'implant',
    label: 'Dental Implant',
    summary: 'Keep the surgical site calm and plaque-free while the implant integrates with bone.',
    milestones: [
      {
        phase: 'Day 0–2',
        title: 'Ice & strict no-suction',
        detail:
          'Use cold compresses to limit swelling during the first 48 hours. Do not use straws, spit, or disturb the site with your tongue or fingers.',
      },
      {
        phase: 'Week 1',
        title: 'Soft diet & CHX rinse',
        detail:
          'Choose soft, protein-rich foods chewed away from the implant. Rinse gently with prescribed chlorhexidine (CHX) mouthwash twice daily without vigorous swishing.',
      },
      {
        phase: 'Weeks 2–6',
        title: 'Gentle hygiene around healing cap',
        detail:
          'Brush carefully around the healing abutment with an extra-soft toothbrush. Keep the collar free of plaque so the gums seal cleanly around the implant.',
      },
      {
        phase: 'Months 2–4',
        title: 'Osseointegration check',
        detail:
          'Your dentist verifies that the implant has fused securely with the jawbone before taking final impressions and placing your permanent crown.',
      },
    ],
    defaultChecklist: [
      'Apply ice pack intermittently during the first 48h',
      'Strict no-suction: no straws, spitting, or smoking',
      'Rinse gently with chlorhexidine (CHX) as prescribed',
      'Keep to a soft diet for the first week',
      'Brush around the healing cap with an extra-soft brush',
      'Attend osseointegration check-in photos as scheduled',
    ],
    defaultInstructions:
      'Dental Implant care: Avoid all suction (no straws or forceful spitting) and apply ice for the first 48 hours. Rinse gently with prescribed chlorhexidine mouthwash twice daily and maintain a soft diet during week 1. Share clear photos of the gumline and healing cap for review.',
  },
  {
    id: 'endocrown',
    label: 'Root Canal / Crown',
    summary: 'Protect your temporary restoration while sensitivity settles ahead of your final crown.',
    milestones: [
      {
        phase: 'Day 0–1',
        title: 'Avoid chewing on temporary',
        detail:
          'Wait until numbness wears off completely before eating. Chew on the opposite side and skip sticky, crunchy, or very hard foods to keep the temporary secure.',
      },
      {
        phase: 'Days 2–4',
        title: 'Mild bite sensitivity settles',
        detail:
          'Slight tenderness when biting or tapping the tooth is normal as the surrounding tissue calms down. Over-the-counter anti-inflammatories usually help if advised.',
      },
      {
        phase: 'Day 7–14',
        title: 'Permanent crown prep/fit',
        detail:
          'Your temporary is removed and the permanent crown is fitted and checked for bite comfort, seal, and shade match.',
      },
      {
        phase: 'Long-term',
        title: 'Floss carefully around margin',
        detail:
          'Slide floss out from the side while wearing a temporary, and once the permanent crown is cemented, clean daily along the gum margin to prevent decay.',
      },
    ],
    defaultChecklist: [
      'Wait until numbness fades before eating or drinking hot liquids',
      'Chew on the opposite side away from the temporary crown',
      'Avoid sticky or hard foods until the permanent crown is fitted',
      'Slide floss out gently rather than snapping upward',
      'Call the clinic if the bite feels high or the temporary loosens',
    ],
    defaultInstructions:
      'Root Canal / Crown care: Avoid chewing on the treated side until your permanent crown is cemented. Skip sticky or crunchy foods, and if flossing a temporary crown, slide the floss out sideways. Let us know right away if your bite feels uneven or if mild tenderness worsens after day 4.',
  },
  {
    id: 'aligners',
    label: 'Orthodontics / Clear Aligners',
    summary: 'Stay consistent with daily wear time, tray changes, and scheduled photo check-ins.',
    milestones: [
      {
        phase: 'Daily',
        title: '20–22h daily wear',
        detail:
          'Wear your aligners consistently day and night so teeth stay on track. Use chewies for a few minutes each day to help trays seat fully.',
      },
      {
        phase: 'Scheduled',
        title: 'Switch tray schedule',
        detail:
          'Move to the next aligner tray only on your prescribed change date, usually at bedtime so early pressure occurs while you sleep. Keep the previous tray as backup.',
      },
      {
        phase: 'Meals',
        title: 'Remove for food/hot drinks',
        detail:
          'Take aligners out before eating or drinking anything hot, sugary, or colored. Store trays in their case and brush or rinse before putting them back in.',
      },
      {
        phase: 'Bi-weekly',
        title: 'Bi-weekly photo check-ins',
        detail:
          'Upload frontal and side photos wearing your current tray so your dentist can confirm tracking and clear you for the next stage.',
      },
    ],
    defaultChecklist: [
      'Wear aligners 20–22 hours today',
      'Remove trays before meals and hot or colored drinks',
      'Brush teeth and rinse aligners before reinserting',
      'Use chewies for 5 minutes to seat trays snugly',
      'Check tray change date and keep the previous set as backup',
      'Submit bi-weekly tracking photos with aligners seated',
    ],
    defaultInstructions:
      'Clear Aligner care: Aim for 20–22 hours of daily wear. Always remove trays for food and hot drinks, brush before reinserting, and follow your scheduled tray-change dates. For check-ins, send well-lit photos biting gently with your current aligner fully seated.',
  },
  {
    id: 'whitening',
    label: 'Teeth Whitening',
    summary: 'Lock in your new shade by avoiding stains early and calming temporary sensitivity.',
    milestones: [
      {
        phase: 'First 48h',
        title: 'White diet, no coffee/tea/wine',
        detail:
          'Enamel pores are temporarily more receptive to pigments. Stick to light-colored foods and water; avoid coffee, tea, red wine, berries, curry, and tobacco.',
      },
      {
        phase: 'Days 2–5',
        title: 'Desensitizing gel if needed',
        detail:
          'Brief "zings" or cold sensitivity usually fade within a few days. Use desensitizing toothpaste or the clinic-provided soothing gel, and avoid icy drinks.',
      },
      {
        phase: 'Week 2',
        title: 'Shade stability review',
        detail:
          'Your tooth color settles into its true final shade. Share a bright natural-light smile photo so we can confirm even results and plan future touch-ups.',
      },
    ],
    defaultChecklist: [
      'Follow the white diet for the first 48 hours',
      'Avoid coffee, tea, red wine, dark sauces, and smoking',
      'Use desensitizing toothpaste or gel if sensitivity appears',
      'Avoid very hot or very cold drinks for 48–72 hours',
      'Send a natural-light smile photo for shade review',
    ],
    defaultInstructions:
      'Teeth Whitening care: Stick to a white diet for the first 48 hours—avoid coffee, tea, red wine, berries, dark sauces, and tobacco. If mild sensitivity occurs, use desensitizing toothpaste or gel as advised. Please send a bright, natural-light frontal smile photo so we can review your final shade.',
  },
];

export function getProcedureTimeline(id: ProcedureId): ProcedureTimeline {
  return PROCEDURE_TIMELINES.find((t) => t.id === id) ?? PROCEDURE_TIMELINES[0];
}

const KEYWORD_RULES: Array<{ id: ProcedureId; pattern: RegExp }> = [
  { id: 'implant', pattern: /\bimplant|\bosseointegration|\bhealing cap|\babutment|\bchx\b|\bchlorhexidine/i },
  { id: 'extraction', pattern: /\bextract|\bremoved tooth|\bwisdom tooth|\bsuture|\bgauze|\bsocket\b/i },
  { id: 'endocrown', pattern: /\broot canal|\bendo\b|\bcrown|\btemporary\b|\bceramic\b|\bzirconia/i },
  { id: 'aligners', pattern: /\baligner|\binvisalign|\borthodont|\btray|\bbraces|\bretainer/i },
  { id: 'whitening', pattern: /\bwhiten|\bbleach|\bshade|\bwhite diet/i },
];

export function detectProcedureFromText(text?: string | null): ProcedureId | null {
  if (!text || !text.trim()) return null;
  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(text)) {
      return rule.id;
    }
  }
  return null;
}
