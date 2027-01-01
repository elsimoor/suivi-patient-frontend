export type WhatsAppLanguage = 'fr' | 'ar' | 'en';

export type WhatsAppTemplateKey =
  | 'welcome'
  | 'reminder'
  | 'retake'
  | 'completed';

export interface WhatsAppTemplateContext {
  patientName: string;
  portalUrl?: string;
  dueDate?: string | null;
  clinicName?: string;
}

export interface WhatsAppTemplateMeta {
  key: WhatsAppTemplateKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const WHATSAPP_LANGUAGES: {
  code: WhatsAppLanguage;
  label: string;
  dir: 'ltr' | 'rtl';
}[] = [
  { code: 'fr', label: 'FR', dir: 'ltr' },
  { code: 'ar', label: 'AR', dir: 'rtl' },
  { code: 'en', label: 'EN', dir: 'ltr' },
];

export const WHATSAPP_TEMPLATES: WhatsAppTemplateMeta[] = [
  {
    key: 'welcome',
    label: 'Welcome + Portal Link',
    shortLabel: 'Welcome',
    description: 'Send the secure follow-up portal link',
  },
  {
    key: 'reminder',
    label: 'Check-in Reminder',
    shortLabel: 'Reminder',
    description: 'Gentle reminder to upload check-in photos',
  },
  {
    key: 'retake',
    label: 'Retake Needed',
    shortLabel: 'Retake',
    description: 'Ask for clearer photos in brighter lighting',
  },
  {
    key: 'completed',
    label: 'Treatment Complete',
    shortLabel: 'Complete',
    description: 'Confirm follow-up review is complete',
  },
];

function formatOptionalDate(dueDate?: string | null, lang: WhatsAppLanguage = 'en'): string | null {
  if (!dueDate) return null;
  const parsed = new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-MA' : 'en-US';
  return parsed.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildWhatsAppTemplateMessage(
  templateKey: WhatsAppTemplateKey,
  lang: WhatsAppLanguage,
  ctx: WhatsAppTemplateContext,
): string {
  const name = ctx.patientName.trim() || (lang === 'fr' ? 'Patient' : lang === 'ar' ? 'مريضنا العزيز' : 'Patient');
  const link = (ctx.portalUrl || '').trim();
  const clinic = ctx.clinicName?.trim() || 'Cabinet Dentaire';
  const formattedDue = formatOptionalDate(ctx.dueDate, lang);

  if (lang === 'fr') {
    switch (templateKey) {
      case 'welcome':
        return `Bonjour ${name}, bienvenue sur votre suivi dentaire à distance (${clinic}). Merci d'utiliser ce lien sécurisé pour partager vos photos : ${link}`;
      case 'reminder':
        return `Bonjour ${name}, petit rappel pour votre contrôle dentaire${formattedDue ? ` prévu le ${formattedDue}` : ''}. Merci d'envoyer vos photos depuis votre portail sécurisé : ${link}`;
      case 'retake':
        return `Bonjour ${name}, nous avons bien reçu vos photos, mais certaines sont un peu floues ou sombres. Pourriez-vous reprendre les clichés dans un endroit bien éclairé via ce lien ? ${link}`;
      case 'completed':
        return `Bonjour ${name}, merci pour votre suivi ! Le dentiste a examiné vos photos et votre contrôle est maintenant terminé. N'hésitez pas à nous contacter en cas de question. — ${clinic}`;
    }
  }

  if (lang === 'ar') {
    switch (templateKey) {
      case 'welcome':
        return `مرحباً ${name}، أهلاً بك في خدمة متابعة علاج الأسنان عن بُعد (${clinic}). يُرجى استخدام هذا الرابط الآمن لإرسال صور المتابعة الخاصة بك: ${link}`;
      case 'reminder':
        return `مرحباً ${name}، تذكير لطيف بموعد متابعة الأسنان${formattedDue ? ` بتاريخ ${formattedDue}` : ''}. يُرجى إرسال الصور عبر الرابط الآمن التالي: ${link}`;
      case 'retake':
        return `مرحباً ${name}، تم استلام صورك، لكن نحتاج منك إعادة التقاطها في إضاءة أوضح لضمان مراجعة دقيقة. يُرجى رفع الصور الجديدة عبر هذا الرابط: ${link}`;
      case 'completed':
        return `مرحباً ${name}، شكراً لتعاونك! لقد راجع طبيب الأسنان صورك واكتملت المتابعة بنجاح. لا تتردد في التواصل معنا إذا كانت لديك أي استفسارات. — ${clinic}`;
    }
  }

  // English (default)
  switch (templateKey) {
    case 'welcome':
      return `Hello ${name}, welcome to your remote dental follow-up (${clinic}). Please use this secure link to share your photos: ${link}`;
    case 'reminder':
      return `Hello ${name}, this is a friendly reminder for your dental check-in${formattedDue ? ` due ${formattedDue}` : ''}. Please upload your photos using your secure portal: ${link}`;
    case 'retake':
      return `Hello ${name}, thank you for sending your photos. Could you please retake them in brighter lighting so we can review clearly? Upload them here: ${link}`;
    case 'completed':
      return `Hello ${name}, thank you for checking in! The dentist has reviewed your photos and your follow-up is now complete. Reach out anytime if you have questions. — ${clinic}`;
  }
}

export function buildWhatsAppTemplateUrl(
  phone: string | undefined,
  templateKey: WhatsAppTemplateKey,
  lang: WhatsAppLanguage,
  ctx: WhatsAppTemplateContext,
): string {
  const digits = (phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  const message = buildWhatsAppTemplateMessage(templateKey, lang, ctx);
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
