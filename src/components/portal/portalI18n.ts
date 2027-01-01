import type { DentalAngle, FollowUpStatus } from '@/lib/types';

export type PortalLang = 'fr' | 'ar' | 'en';

export const PORTAL_LANG_STORAGE_KEY = 'suivi-portal-lang';

export const PORTAL_LANG_OPTIONS: { code: PortalLang; label: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'fr', label: 'FR', dir: 'ltr' },
  { code: 'ar', label: 'AR', dir: 'rtl' },
  { code: 'en', label: 'EN', dir: 'ltr' },
];

export type RedFlagKey =
  | 'fever'
  | 'uncontrolled_bleeding'
  | 'trouble_swallowing_breathing'
  | 'spreading_swelling';

export const RED_FLAG_CANONICAL_LABELS: Record<RedFlagKey, string> = {
  fever: 'Fever > 38.5°C',
  uncontrolled_bleeding: 'Uncontrolled bleeding',
  trouble_swallowing_breathing: 'Trouble swallowing/breathing',
  spreading_swelling: 'Spreading facial swelling',
};

export interface PortalTranslations {
  common: {
    loading: string;
    linkUnavailable: string;
    linkInvalidFallback: string;
    languageLabel: string;
    protectedAccess: string;
    allFollowUps: string;
    dentalFollowUp: string;
    hiPrefix: string;
    signInPrompt: string;
    username: string;
    usernamePlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    unlockFollowUp: string;
    allDone: string;
    retakeRequested: string;
    retakeShort: string;
    stepOf: (current: number, total: number) => string;
    duePrefix: (date: string) => string;
    overdueBy: (days: number) => string;
    dueToday: string;
    dueTomorrow: string;
    dueInDays: (days: number) => string;
  };
  tabs: {
    ariaLabel: string;
    submit: string;
    history: string;
    carePlan: string;
    messages: string;
  };
  journey: {
    title: string;
    requested: string;
    sent: string;
    review: string;
    done: string;
  };
  overview: {
    badge: string;
    welcomeBack: (name: string) => string;
    subtitle: string;
    viewCheckIn: string;
    retakePhotos: string;
    startCheckIn: string;
    currentStatus: string;
    openCheckIn: string;
    statusHeadlines: Record<FollowUpStatus | 'under_review', string>;
    statusDescriptions: Record<FollowUpStatus | 'under_review', string>;
    submissions: string;
    careTasks: string;
    latestPain: string;
    messages: string;
    painTrendTitle: string;
    viewHistory: string;
    carePlanProgress: string;
    noDailyTasks: string;
    tasksCompletedOf: (done: number, total: number) => string;
    openCarePlan: string;
    latestDentistMessage: string;
    noDentistMessage: string;
    openMessages: string;
  };
  checkIn: {
    backToOverview: string;
    subtitle: string;
    photosReady: string;
    receivedSafely: string;
    thankYouTitle: (name: string) => string;
    thankYouSubtitle: string;
    photosUploaded: string;
    videoClip: string;
    included: string;
    painLevel: string;
    careChecklistBtn: string;
    viewHistoryBtn: string;
    lockedTitle: string;
    lockedSubtitle: string;
    viewSubmittedPhotos: string;
    messageDentist: string;
    completedTitle: string;
    completedSubtitle: string;
    dentistNoteLabel: string;
    retakeBannerTitle: string;
    retakeBannerFallback: string;
    clinicInstructions: string;
    guidedPhotos: string;
    readyCount: (captured: number, total: number) => string;
    addedBadge: string;
    retakeGuided: string;
    guidedCamera: string;
    replaceFile: string;
    takeUploadPhoto: string;
    videoTitle: string;
    optionalTag: string;
    videoTip: string;
    replaceVideo: string;
    recordUploadVideo: string;
    addOptionalVideo: string;
    currentPainLevel: string;
    painLow: string;
    painMid: string;
    painHigh: string;
    symptomsQuestion: string;
    optionalParen: string;
    symptomTapHint: string;
    notePlaceholder: string;
    uploadingStatus: string;
    allPhotosRequired: (captured: number, total: number) => string;
    missingPrefix: string;
    missingVideo: string;
    sendingBtn: string;
    addRemainingPhotos: (count: number) => string;
    addRequiredVideo: string;
    submitBtn: string;
    angles: Partial<Record<DentalAngle, { label: string; tip: string }>>;
    symptomChips: string[];
  };
  redFlag: {
    sectionTitle: string;
    sectionHint: string;
    chips: Record<RedFlagKey, string>;
    warningTitle: string;
    warningBody: string;
    selectedPrefix: string;
    callNow: string;
    emergencyNote: string;
    autoTagNote: string;
  };
}

export const PORTAL_TRANSLATIONS: Record<PortalLang, PortalTranslations> = {
  en: {
    common: {
      loading: 'Preparing your secure follow-up…',
      linkUnavailable: 'Link unavailable',
      linkInvalidFallback:
        'This follow-up link is invalid or has expired. Please contact your dental clinic for a new link.',
      languageLabel: 'Language',
      protectedAccess: 'Protected Access',
      allFollowUps: 'All follow-ups',
      dentalFollowUp: 'Dental Follow-Up',
      hiPrefix: 'Hi',
      signInPrompt:
        'This follow-up is password-protected. Please sign in to unlock your photos, checklist, and messages.',
      username: 'Username',
      usernamePlaceholder: 'Your username, email, or phone',
      password: 'Password',
      passwordPlaceholder: 'Enter password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      unlockFollowUp: 'Unlock Follow-Up',
      allDone: 'All Done',
      retakeRequested: 'Retake Requested',
      retakeShort: 'Retake',
      stepOf: (current, total) => `Step ${current} of ${total}`,
      duePrefix: (date) => `Due ${date}`,
      overdueBy: (days) => `Overdue by ${days} ${days === 1 ? 'day' : 'days'}`,
      dueToday: 'Due today',
      dueTomorrow: 'Due tomorrow',
      dueInDays: (days) => `Due in ${days} days`,
    },
    tabs: {
      ariaLabel: 'Portal section navigation',
      submit: 'Submit',
      history: 'History',
      carePlan: 'Care Plan',
      messages: 'Messages',
    },
    journey: {
      title: 'Recovery Journey',
      requested: 'Requested',
      sent: 'Sent',
      review: 'Review',
      done: 'Done',
    },
    overview: {
      badge: 'Recovery Overview',
      welcomeBack: (name) => `Welcome back, ${name}`,
      subtitle: 'Everything you need for your dental follow-up in one place.',
      viewCheckIn: 'View Check-In',
      retakePhotos: 'Retake Photos',
      startCheckIn: 'Start Check-In',
      currentStatus: 'Current Status',
      openCheckIn: 'Open Check-In',
      statusHeadlines: {
        pending: 'Check-In Ready',
        photos_received: 'Photos Under Review',
        under_review: 'Photos Under Review',
        needs_retake: 'Retake Requested',
        completed: 'Follow-Up Completed',
      },
      statusDescriptions: {
        pending: 'Take your guided photos and share how you are feeling with your clinic.',
        photos_received: 'Your photos have been received safely and are waiting for dentist review.',
        under_review: 'Your photos have been received safely and are waiting for dentist review.',
        needs_retake: 'Your dentist asked for a quick retake of your photos for a clearer view.',
        completed: 'Your dentist has reviewed your photos and completed this follow-up.',
      },
      submissions: 'Submissions',
      careTasks: 'Care Tasks',
      latestPain: 'Latest Pain',
      messages: 'Messages',
      painTrendTitle: 'Comfort & Pain Trend',
      viewHistory: 'View History →',
      carePlanProgress: 'Care Plan Progress',
      noDailyTasks: 'No daily tasks assigned yet.',
      tasksCompletedOf: (done, total) => `${done} of ${total} recovery tasks completed.`,
      openCarePlan: 'Open Care Plan',
      latestDentistMessage: 'Latest Dentist Message',
      noDentistMessage: 'No messages from your dentist yet. You can ask a question anytime.',
      openMessages: 'Open Messages',
    },
    checkIn: {
      backToOverview: 'Overview',
      subtitle: 'Follow the simple steps below to send your check-in photos to your dentist.',
      photosReady: 'Photos Ready',
      receivedSafely: 'Received safely',
      thankYouTitle: (name) => `Thank you, ${name}!`,
      thankYouSubtitle: 'Your dentist has received your update and will review it shortly.',
      photosUploaded: 'Photos uploaded',
      videoClip: 'Video clip',
      included: 'Included',
      painLevel: 'Pain level',
      careChecklistBtn: 'Care Checklist',
      viewHistoryBtn: 'View History',
      lockedTitle: 'Photos Received — Under Dentist Review',
      lockedSubtitle:
        'You have already submitted this check-in. New photo uploads are locked until your dentist reviews your photos and requests a retake or a new check-in round.',
      viewSubmittedPhotos: 'View Submitted Photos',
      messageDentist: 'Message Dentist',
      completedTitle: 'Follow-Up Completed',
      completedSubtitle:
        'Great news! Your dentist has reviewed your photos and marked this follow-up as complete.',
      dentistNoteLabel: 'Note from your dentist',
      retakeBannerTitle: 'Your dentist requested a quick retake',
      retakeBannerFallback:
        'Please retake the requested photos in bright, even lighting so we can see clearly.',
      clinicInstructions: 'Clinic Instructions',
      guidedPhotos: 'Guided Photos',
      readyCount: (captured, total) => `${captured} / ${total} ready`,
      addedBadge: 'Added',
      retakeGuided: 'Retake Guided',
      guidedCamera: 'Guided Camera',
      replaceFile: 'Replace File',
      takeUploadPhoto: 'Take / Upload Photo',
      videoTitle: 'Short Video Clip',
      optionalTag: '(Optional)',
      videoTip: 'A 5–10 second clip helps show jaw movement or areas hard to photograph.',
      replaceVideo: 'Replace Video',
      recordUploadVideo: 'Record / Upload Video',
      addOptionalVideo: 'Add an optional short video clip',
      currentPainLevel: 'Current Pain Level',
      painLow: '1 — No pain',
      painMid: '5 — Moderate',
      painHigh: '10 — Severe',
      symptomsQuestion: 'Any symptoms or questions?',
      optionalParen: '(optional)',
      symptomTapHint: 'Tap quick options below to add or remove them:',
      notePlaceholder:
        "Mention any swelling, sensitivity to cold, loose sutures, or anything you'd like your dentist to know...",
      uploadingStatus: 'Uploading securely to your clinic…',
      allPhotosRequired: (captured, total) =>
        `All requested photos are required before submitting (${captured}/${total} ready)`,
      missingPrefix: 'Missing:',
      missingVideo: 'Missing: Required short video clip',
      sendingBtn: 'Sending Follow-Up…',
      addRemainingPhotos: (count) =>
        `Add ${count} remaining photo${count > 1 ? 's' : ''} to submit`,
      addRequiredVideo: 'Add required video to submit',
      submitBtn: 'Submit Follow-Up',
      angles: {
        frontal: {
          label: 'Frontal Bite',
          tip: 'Bite gently together on your back teeth and photograph straight-on in good light.',
        },
        left_lateral: {
          label: 'Left Lateral',
          tip: 'Keep teeth closed, gently pull the left cheek back, and shoot from the left side.',
        },
        right_lateral: {
          label: 'Right Lateral',
          tip: 'Keep teeth closed, gently pull the right cheek back, and shoot from the right side.',
        },
        upper_occlusal: {
          label: 'Upper Occlusal',
          tip: 'Tilt your head back slightly, open wide, and photograph the biting surface of your upper teeth.',
        },
        lower_occlusal: {
          label: 'Lower Occlusal',
          tip: 'Open wide and angle the camera downward to capture the full lower arch clearly.',
        },
        extraoral: {
          label: 'Extraoral Smile',
          tip: 'Face the camera straight-on with a natural relaxed smile in even lighting.',
        },
      },
      symptomChips: [
        'No discomfort',
        'Mild swelling',
        'Sensitivity to cold',
        'Tight sutures',
        'Bleeding',
        'Jaw stiffness',
      ],
    },
    redFlag: {
      sectionTitle: 'Urgent warning signs?',
      sectionHint: 'Select any urgent symptom below so we can alert your dental team immediately:',
      chips: {
        fever: 'Fever > 38.5°C',
        uncontrolled_bleeding: 'Uncontrolled bleeding',
        trouble_swallowing_breathing: 'Trouble swallowing / breathing',
        spreading_swelling: 'Spreading facial swelling',
      },
      warningTitle: 'Urgent Medical Attention Recommended',
      warningBody:
        'You selected a symptom that needs prompt professional assessment. Please contact our clinic immediately — do not wait for a routine online review.',
      selectedPrefix: 'Selected:',
      callNow: 'Call Clinic Now',
      emergencyNote:
        'If you have trouble breathing, swallowing, or rapidly worsening swelling, go to the nearest emergency room or call emergency services right away.',
      autoTagNote: 'Your submission will be automatically tagged [URGENT RED FLAG] for priority dentist triage.',
    },
  },

  fr: {
    common: {
      loading: 'Préparation de votre suivi sécurisé…',
      linkUnavailable: 'Lien indisponible',
      linkInvalidFallback:
        'Ce lien de suivi est invalide ou a expiré. Veuillez contacter votre cabinet dentaire pour obtenir un nouveau lien.',
      languageLabel: 'Langue',
      protectedAccess: 'Accès protégé',
      allFollowUps: 'Tous les suivis',
      dentalFollowUp: 'Suivi dentaire',
      hiPrefix: 'Bonjour',
      signInPrompt:
        'Ce suivi est protégé par mot de passe. Veuillez vous connecter pour accéder à vos photos, votre liste de soins et vos messages.',
      username: "Nom d'utilisateur",
      usernamePlaceholder: 'Votre identifiant, e-mail ou téléphone',
      password: 'Mot de passe',
      passwordPlaceholder: 'Entrez votre mot de passe',
      showPassword: 'Afficher le mot de passe',
      hidePassword: 'Masquer le mot de passe',
      unlockFollowUp: 'Déverrouiller le suivi',
      allDone: 'Terminé',
      retakeRequested: 'Nouvelle photo demandée',
      retakeShort: 'Refaire',
      stepOf: (current, total) => `Étape ${current} sur ${total}`,
      duePrefix: (date) => `Échéance : ${date}`,
      overdueBy: (days) => `En retard de ${days} ${days === 1 ? 'jour' : 'jours'}`,
      dueToday: "À faire aujourd'hui",
      dueTomorrow: 'À faire demain',
      dueInDays: (days) => `Dans ${days} jours`,
    },
    tabs: {
      ariaLabel: 'Navigation du portail patient',
      submit: 'Envoyer',
      history: 'Historique',
      carePlan: 'Soins',
      messages: 'Messages',
    },
    journey: {
      title: 'Parcours de guérison',
      requested: 'Demandé',
      sent: 'Envoyé',
      review: 'Revue',
      done: 'Terminé',
    },
    overview: {
      badge: 'Aperçu du suivi',
      welcomeBack: (name) => `Bonjour ${name}`,
      subtitle: 'Tout ce dont vous avez besoin pour votre suivi dentaire au même endroit.',
      viewCheckIn: 'Voir le suivi',
      retakePhotos: 'Refaire les photos',
      startCheckIn: 'Commencer le suivi',
      currentStatus: 'Statut actuel',
      openCheckIn: 'Ouvrir le suivi',
      statusHeadlines: {
        pending: 'Suivi prêt',
        photos_received: 'Photos en cours de revue',
        under_review: 'Photos en cours de revue',
        needs_retake: 'Nouvelles photos demandées',
        completed: 'Suivi terminé',
      },
      statusDescriptions: {
        pending: 'Prenez vos photos guidées et partagez comment vous vous sentez avec le cabinet.',
        photos_received: 'Vos photos ont bien été reçues et attendent la revue de votre dentiste.',
        under_review: 'Vos photos ont bien été reçues et attendent la revue de votre dentiste.',
        needs_retake: 'Votre dentiste demande de reprendre certaines photos pour plus de clarté.',
        completed: 'Votre dentiste a examiné vos photos et clôturé ce suivi.',
      },
      submissions: 'Envois',
      careTasks: 'Tâches de soin',
      latestPain: 'Dernière douleur',
      messages: 'Messages',
      painTrendTitle: 'Évolution de la douleur',
      viewHistory: "Voir l'historique →",
      carePlanProgress: 'Progression des soins',
      noDailyTasks: 'Aucune tâche quotidienne assignée pour le moment.',
      tasksCompletedOf: (done, total) => `${done} sur ${total} tâches de soin terminées.`,
      openCarePlan: 'Ouvrir les soins',
      latestDentistMessage: 'Dernier message du dentiste',
      noDentistMessage:
        'Aucun message de votre dentiste pour le moment. Vous pouvez poser une question à tout moment.',
      openMessages: 'Ouvrir les messages',
    },
    checkIn: {
      backToOverview: 'Aperçu',
      subtitle: 'Suivez les étapes simples ci-dessous pour envoyer vos photos de suivi à votre dentiste.',
      photosReady: 'Photos prêtes',
      receivedSafely: 'Bien reçu',
      thankYouTitle: (name) => `Merci, ${name} !`,
      thankYouSubtitle: 'Votre dentiste a bien reçu votre suivi et le consultera rapidement.',
      photosUploaded: 'Photos envoyées',
      videoClip: 'Vidéo',
      included: 'Incluse',
      painLevel: 'Niveau de douleur',
      careChecklistBtn: 'Liste de soins',
      viewHistoryBtn: "Voir l'historique",
      lockedTitle: 'Photos reçues — En cours de revue',
      lockedSubtitle:
        "Vous avez déjà envoyé ce suivi. Les nouveaux envois sont verrouillés jusqu'à ce que votre dentiste examine vos photos.",
      viewSubmittedPhotos: 'Voir les photos envoyées',
      messageDentist: 'Écrire au dentiste',
      completedTitle: 'Suivi terminé',
      completedSubtitle:
        'Bonne nouvelle ! Votre dentiste a examiné vos photos et clôturé ce suivi.',
      dentistNoteLabel: 'Note de votre dentiste',
      retakeBannerTitle: 'Votre dentiste demande de reprendre une photo',
      retakeBannerFallback:
        'Veuillez reprendre les photos demandées sous une lumière claire et homogène.',
      clinicInstructions: 'Instructions du cabinet',
      guidedPhotos: 'Photos guidées',
      readyCount: (captured, total) => `${captured} / ${total} prêtes`,
      addedBadge: 'Ajoutée',
      retakeGuided: 'Reprendre',
      guidedCamera: 'Caméra guidée',
      replaceFile: 'Remplacer',
      takeUploadPhoto: 'Prendre / Importer',
      videoTitle: 'Courte vidéo',
      optionalTag: '(Optionnelle)',
      videoTip: "Un clip de 5 à 10 secondes aide à montrer le mouvement de la mâchoire ou une zone difficile.",
      replaceVideo: 'Remplacer la vidéo',
      recordUploadVideo: 'Filmer / Importer',
      addOptionalVideo: 'Ajouter une courte vidéo optionnelle',
      currentPainLevel: 'Niveau de douleur actuel',
      painLow: '1 — Aucune',
      painMid: '5 — Modérée',
      painHigh: '10 — Sévère',
      symptomsQuestion: 'Symptômes ou questions ?',
      optionalParen: '(optionnel)',
      symptomTapHint: 'Touchez une option rapide pour l’ajouter ou la retirer :',
      notePlaceholder:
        'Indiquez tout gonflement, sensibilité au froid, fil lâche ou autre information utile pour votre dentiste…',
      uploadingStatus: 'Envoi sécurisé vers le cabinet…',
      allPhotosRequired: (captured, total) =>
        `Toutes les photos demandées sont requises avant l'envoi (${captured}/${total} prêtes)`,
      missingPrefix: 'Manquant :',
      missingVideo: 'Manquant : courte vidéo requise',
      sendingBtn: 'Envoi en cours…',
      addRemainingPhotos: (count) =>
        `Ajoutez encore ${count} photo${count > 1 ? 's' : ''} pour envoyer`,
      addRequiredVideo: 'Ajoutez la vidéo requise pour envoyer',
      submitBtn: 'Envoyer le suivi',
      angles: {
        frontal: {
          label: 'Occlusion frontale',
          tip: 'Serrez doucement les dents du fond et photographiez bien de face avec une bonne lumière.',
        },
        left_lateral: {
          label: 'Côté gauche',
          tip: 'Gardez les dents fermées, tirez doucement la joue gauche et photographiez de côté.',
        },
        right_lateral: {
          label: 'Côté droit',
          tip: 'Gardez les dents fermées, tirez doucement la joue droite et photographiez de côté.',
        },
        upper_occlusal: {
          label: 'Arcade supérieure',
          tip: 'Penchez légèrement la tête en arrière, ouvrez grand et photographiez la surface des dents du haut.',
        },
        lower_occlusal: {
          label: 'Arcade inférieure',
          tip: 'Ouvrez grand et inclinez l’appareil vers le bas pour bien voir toute l’arcade inférieure.',
        },
        extraoral: {
          label: 'Sourire de face',
          tip: 'Regardez l’appareil avec un sourire naturel et détendu sous une lumière uniforme.',
        },
      },
      symptomChips: [
        'Aucune gêne',
        'Léger gonflement',
        'Sensibilité au froid',
        'Fils tendus',
        'Saignement',
        'Raideur de la mâchoire',
      ],
    },
    redFlag: {
      sectionTitle: 'Signes d’alerte urgents ?',
      sectionHint:
        'Sélectionnez tout symptôme urgent ci-dessous afin d’alerter immédiatement l’équipe dentaire :',
      chips: {
        fever: 'Fièvre > 38,5°C',
        uncontrolled_bleeding: 'Saignement incontrôlé',
        trouble_swallowing_breathing: 'Difficulté à avaler / respirer',
        spreading_swelling: 'Gonflement facial qui s’étend',
      },
      warningTitle: 'Avis médical urgent recommandé',
      warningBody:
        'Vous avez signalé un symptôme nécessitant une évaluation rapide. Contactez immédiatement notre cabinet — n’attendez pas une revue en ligne classique.',
      selectedPrefix: 'Sélectionné :',
      callNow: 'Appeler le cabinet',
      emergencyNote:
        'En cas de difficulté à respirer, à avaler ou de gonflement rapide, rendez-vous aux urgences les plus proches ou appelez les secours immédiatement.',
      autoTagNote:
        'Votre envoi sera automatiquement marqué [URGENT RED FLAG] pour un triage prioritaire par votre dentiste.',
    },
  },

  ar: {
    common: {
      loading: 'جاري تجهيز المتابعة الآمنة…',
      linkUnavailable: 'الرابط غير متاح',
      linkInvalidFallback:
        'رابط المتابعة هذا غير صالح أو انتهت صلاحيته. يرجى التواصل مع عيادة الأسنان للحصول على رابط جديد.',
      languageLabel: 'اللغة',
      protectedAccess: 'وصول محمي',
      allFollowUps: 'كل المتابعات',
      dentalFollowUp: 'متابعة الأسنان',
      hiPrefix: 'مرحباً',
      signInPrompt:
        'هذه المتابعة محمية بكلمة مرور. يرجى تسجيل الدخول للوصول إلى الصور وقائمة العناية والرسائل.',
      username: 'اسم المستخدم',
      usernamePlaceholder: 'اسم المستخدم أو البريد أو الهاتف',
      password: 'كلمة المرور',
      passwordPlaceholder: 'أدخل كلمة المرور',
      showPassword: 'إظهار كلمة المرور',
      hidePassword: 'إخفاء كلمة المرور',
      unlockFollowUp: 'فتح المتابعة',
      allDone: 'مكتمل',
      retakeRequested: 'مطلوب إعادة تصوير',
      retakeShort: 'إعادة',
      stepOf: (current, total) => `الخطوة ${current} من ${total}`,
      duePrefix: (date) => `الموعد: ${date}`,
      overdueBy: (days) => `متأخر ${days} ${days === 1 ? 'يوم' : 'أيام'}`,
      dueToday: 'مستحق اليوم',
      dueTomorrow: 'مستحق غداً',
      dueInDays: (days) => `خلال ${days} أيام`,
    },
    tabs: {
      ariaLabel: 'التنقل داخل بوابة المريض',
      submit: 'إرسال',
      history: 'السجل',
      carePlan: 'العناية',
      messages: 'الرسائل',
    },
    journey: {
      title: 'رحلة التعافي',
      requested: 'مطلوب',
      sent: 'أُرسل',
      review: 'مراجعة',
      done: 'تم',
    },
    overview: {
      badge: 'ملخص المتابعة',
      welcomeBack: (name) => `مرحباً بعودتك، ${name}`,
      subtitle: 'كل ما تحتاجه لمتابعة علاج أسنانك في مكان واحد.',
      viewCheckIn: 'عرض المتابعة',
      retakePhotos: 'إعادة الصور',
      startCheckIn: 'ابدأ المتابعة',
      currentStatus: 'الحالة الحالية',
      openCheckIn: 'فتح المتابعة',
      statusHeadlines: {
        pending: 'المتابعة جاهزة',
        photos_received: 'الصور قيد المراجعة',
        under_review: 'الصور قيد المراجعة',
        needs_retake: 'مطلوب إعادة التصوير',
        completed: 'اكتملت المتابعة',
      },
      statusDescriptions: {
        pending: 'التقط الصور الموجهة وأخبر العيادة كيف تشعر اليوم.',
        photos_received: 'تم استلام صورك بأمان وهي الآن بانتظار مراجعة طبيب الأسنان.',
        under_review: 'تم استلام صورك بأمان وهي الآن بانتظار مراجعة طبيب الأسنان.',
        needs_retake: 'طلب طبيبك إعادة بعض الصور للحصول على رؤية أوضح.',
        completed: 'قام طبيبك بمراجعة صورك وإغلاق هذه المتابعة.',
      },
      submissions: 'الإرسالات',
      careTasks: 'مهام العناية',
      latestPain: 'آخر ألم',
      messages: 'الرسائل',
      painTrendTitle: 'منحنى الألم والراحة',
      viewHistory: 'عرض السجل ←',
      carePlanProgress: 'تقدم خطة العناية',
      noDailyTasks: 'لا توجد مهام يومية محددة بعد.',
      tasksCompletedOf: (done, total) => `تم إنجاز ${done} من أصل ${total} مهام.`,
      openCarePlan: 'فتح خطة العناية',
      latestDentistMessage: 'آخر رسالة من الطبيب',
      noDentistMessage: 'لا توجد رسائل من طبيبك بعد. يمكنك طرح سؤال في أي وقت.',
      openMessages: 'فتح الرسائل',
    },
    checkIn: {
      backToOverview: 'الملخص',
      subtitle: 'اتبع الخطوات البسيطة أدناه لإرسال صور المتابعة إلى طبيب الأسنان.',
      photosReady: 'الصور الجاهزة',
      receivedSafely: 'تم الاستلام بأمان',
      thankYouTitle: (name) => `شكراً لك، ${name}!`,
      thankYouSubtitle: 'استلم طبيب الأسنان تحديثك وسيقوم بمراجعته قريباً.',
      photosUploaded: 'الصور المرفوعة',
      videoClip: 'مقطع فيديو',
      included: 'مرفق',
      painLevel: 'مستوى الألم',
      careChecklistBtn: 'قائمة العناية',
      viewHistoryBtn: 'عرض السجل',
      lockedTitle: 'تم استلام الصور — قيد المراجعة',
      lockedSubtitle:
        'لقد أرسلت هذه المتابعة بالفعل. تم قفل رفع صور جديدة حتى يقوم طبيبك بمراجعة الصور أو طلب إعادة التصوير.',
      viewSubmittedPhotos: 'عرض الصور المرسلة',
      messageDentist: 'مراسلة الطبيب',
      completedTitle: 'اكتملت المتابعة',
      completedSubtitle: 'خبر سار! قام طبيب الأسنان بمراجعة صورك واعتبر هذه المتابعة مكتملة.',
      dentistNoteLabel: 'ملاحظة طبيب الأسنان',
      retakeBannerTitle: 'طلب طبيبك إعادة بعض الصور',
      retakeBannerFallback:
        'يرجى إعادة التقاط الصور المطلوبة في إضاءة واضحة ومتساوية.',
      clinicInstructions: 'تعليمات العيادة',
      guidedPhotos: 'الصور الموجهة',
      readyCount: (captured, total) => `${captured} / ${total} جاهزة`,
      addedBadge: 'تمت الإضافة',
      retakeGuided: 'إعادة التصوير',
      guidedCamera: 'الكاميرا الموجهة',
      replaceFile: 'استبدال',
      takeUploadPhoto: 'تصوير / رفع',
      videoTitle: 'مقطع فيديو قصير',
      optionalTag: '(اختياري)',
      videoTip: 'مقطع من 5 إلى 10 ثوانٍ يساعد على توضيح حركة الفك أو المناطق الصعبة.',
      replaceVideo: 'استبدال الفيديو',
      recordUploadVideo: 'تسجيل / رفع فيديو',
      addOptionalVideo: 'إضافة مقطع فيديو قصير اختياري',
      currentPainLevel: 'مستوى الألم الحالي',
      painLow: '1 — لا يوجد ألم',
      painMid: '5 — متوسط',
      painHigh: '10 — شديد',
      symptomsQuestion: 'هل لديك أعراض أو أسئلة؟',
      optionalParen: '(اختياري)',
      symptomTapHint: 'اضغط على الخيارات السريعة أدناه لإضافتها أو إزالتها:',
      notePlaceholder:
        'اذكر أي تورم أو حساسية للبرد أو خيوط غير ثابتة أو أي ملاحظة تهم طبيب الأسنان…',
      uploadingStatus: 'جاري الإرسال الآمن إلى العيادة…',
      allPhotosRequired: (captured, total) =>
        `يجب إرفاق جميع الصور المطلوبة قبل الإرسال (${captured}/${total} جاهزة)`,
      missingPrefix: 'مفقود:',
      missingVideo: 'مفقود: مقطع الفيديو القصير المطلوب',
      sendingBtn: 'جاري إرسال المتابعة…',
      addRemainingPhotos: (count) =>
        `أضف ${count} ${count > 1 ? 'صور متبقية' : 'صورة متبقية'} للإرسال`,
      addRequiredVideo: 'أضف الفيديو المطلوب للإرسال',
      submitBtn: 'إرسال المتابعة',
      angles: {
        frontal: {
          label: 'الإطباق الأمامي',
          tip: 'أطبق أسنانك الخلفية بلطف والتقط صورة أمامية مباشرة في إضاءة جيدة.',
        },
        left_lateral: {
          label: 'الجانب الأيسر',
          tip: 'أبقِ الأسنان مطبقة، واسحب الخد الأيسر برفق والتقط الصورة من الجانب الأيسر.',
        },
        right_lateral: {
          label: 'الجانب الأيمن',
          tip: 'أبقِ الأسنان مطبقة، واسحب الخد الأيمن برفق والتقط الصورة من الجانب الأيمن.',
        },
        upper_occlusal: {
          label: 'الفك العلوي',
          tip: 'أمل رأسك للخلف قليلاً وافتح فمك جيداً لتصوير سطح الأسنان العلوية.',
        },
        lower_occlusal: {
          label: 'الفك السفلي',
          tip: 'افتح فمك جيداً ووجّه الكاميرا للأسفل لتصوير الفك السفلي بوضوح.',
        },
        extraoral: {
          label: 'ابتسامة خارجية',
          tip: 'واجه الكاميرا مباشرة بابتسامة طبيعية ومريحة في إضاءة متساوية.',
        },
      },
      symptomChips: [
        'لا يوجد انزعاج',
        'تورم خفيف',
        'حساسية للبرد',
        'خيوط مشدودة',
        'نزيف',
        'تيبّس الفك',
      ],
    },
    redFlag: {
      sectionTitle: 'علامات خطر عاجلة؟',
      sectionHint: 'اختر أي عرض عاجل أدناه لإبلاغ فريق طب الأسنان فوراً:',
      chips: {
        fever: 'حمى > 38.5°م',
        uncontrolled_bleeding: 'نزيف غير متوقف',
        trouble_swallowing_breathing: 'صعوبة في البلع / التنفس',
        spreading_swelling: 'تورم متزايد في الوجه',
      },
      warningTitle: 'يُنصح بتقييم طبي عاجل',
      warningBody:
        'لقد اخترت عرضاً يتطلب تقييماً طبياً فورياً. يرجى الاتصال بعيادتنا مباشرة وعدم انتظار المراجعة الإلكترونية الاعتيادية.',
      selectedPrefix: 'الأعراض المختارة:',
      callNow: 'اتصل بالعيادة الآن',
      emergencyNote:
        'إذا كنت تعاني من صعوبة في التنفس أو البلع أو تورم يزداد بسرعة، يرجى التوجه إلى أقرب قسم طوارئ فوراً.',
      autoTagNote:
        'سيتم تمييز إرسالك تلقائياً بوسم [URGENT RED FLAG] لمنحه أولوية فورية لدى طبيب الأسنان.',
    },
  },
};

export function getPortalTranslations(lang: PortalLang): PortalTranslations {
  return PORTAL_TRANSLATIONS[lang] || PORTAL_TRANSLATIONS.en;
}
