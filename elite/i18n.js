/* ============================================================
   TGLD ELITE — FASTEK
   Dictionnaire de traduction de l'INTERFACE uniquement.
   Le contenu pédagogique (notions, missions, quiz) reste dans
   course-data.js / course.json et n'est pas traduit ici pour l'instant
   (traduction pédagogique prévue ultérieurement).

   Pour ajouter une langue : dupliquer un bloc ci-dessous, changer
   le code (ex: "es"), traduire chaque valeur, puis ajouter
   l'option correspondante dans le <select id="lang-switch"> de
   index.html.
   ============================================================ */

window.TGLD_I18N = {

  fr: {
    aria_open_nav: "Ouvrir la navigation",
    aria_sidebar: "Modules et notions",
    aria_lang_switch: "Choisir la langue",

    hero_eyebrow: "TGLD ELITE · FASTEK",
    hero_title: "Apprends le développement Web, une vraie notion à la fois.",
    hero_lead: "Cinq modules, 314 notions, une seule règle : on ne passe à la suite qu'après avoir vraiment compris. Comprendre, pratiquer, vérifier, puis débloquer.",

    method_comprendre: "Comprendre",
    method_pratiquer: "Pratiquer",
    method_verifier: "Vérifier",
    method_quiz: "Quiz",
    method_valider: "Valider",
    method_debloquer: "Débloquer",

    stat_notions_validees: "notions validées",
    stat_modules: "modules",
    stat_progression: "de progression",

    module_cta_empty: "Module à compléter",
    module_cta_start: "Commencer le module →",
    module_empty_toast: "Ce module ne contient actuellement aucune notion.",
    free_console_label: "Console JavaScript libre",
    free_console_aria: "Zone de saisie de la console JavaScript",
    free_console_placeholder: "Écris du JavaScript ici… puis Ctrl+Entrée ou Exécuter",
    free_console_run: "▶ Exécuter",
    free_console_clear: "Effacer",
    free_console_result_aria: "Résultat de la console JavaScript",
    module_cta_done: "Module terminé ✓",
    module_cta_continue: "Continuer le module →",

    reset_confirm: "Recommencer entièrement le cours ? Toute ta progression sera effacée.",
    reset_btn: "↺ Recommencer le cours depuis le début",
    reset_toast: "Progression réinitialisée.",

    locked_title: "Cette notion est verrouillée",
    locked_text: "Termine les notions précédentes pour la débloquer.",
    locked_back: "Retour à l'accueil",

    crumb_notion: "Notion {i} / {total}",
    card_objectif: "Objectif",
    card_comprendre: "Comprendre",
    card_exemple: "Exemple",
    card_mission: "Mission",
    card_quiz: "Quiz",
    card_validation: "Validation",

    validate_btn: "✅ Valider la notion",
    validate_btn_done: "✓ Notion déjà validée",
    validate_hint: "Termine la pratique ci-dessus et réponds correctement à tout le quiz pour débloquer la validation.",
    validate_toast: "Notion validée — bravo !",
    course_complete_toast: "Félicitations, tu as terminé TGLD ELITE !",
    nav_home: "Accueil",

    editor_aria: "Éditeur de code {lang}",
    preview_aria: "Aperçu du résultat",
    preview_label: "Aperçu",
    btn_run: "▶ Exécuter",
    btn_check: "🔍 Vérifier",
    btn_reset_code: "↺ Réinitialiser",
    reset_code_confirm: "Réinitialiser ton code pour cette notion ?",
    check_pass_toast: "Bien joué, la pratique est validée !",
    check_fail_toast: "Pas encore tout à fait — regarde les points en rouge.",
    console_error_prefix: "Erreur : ",

    text_placeholder: "Écris ta réponse ici ({min} mots minimum)...",
    text_aria: "Réponse écrite",
    word_count: "{n} mot{s}",
    btn_check_answer: "🔍 Vérifier ma réponse",
    text_ok_banner: "✓ Bonne réponse, suffisamment développée. Tu peux continuer vers le quiz.",
    text_ok_toast: "Réponse validée !",
    text_too_short: "réponse trop courte ({wc}/{min} mots)",
    text_missing_words: "il manque une idée liée à : {words}",
    text_ko_banner: "✗ Pas encore validée — {reasons}.",
    text_ko_toast: "Complète encore un peu ta réponse.",
    text_already_done: "✓ Réponse déjà validée pour cette notion.",

    quiz_wrong_toast: "Pas tout à fait — réessaie sur une autre notion ou relis le cours.",
    quiz_retry_btn: "↺ Recommencer cette question",

    storage_error_toast: "La progression n'a pas pu être sauvegardée (stockage local indisponible)."
  },

  en: {
    aria_open_nav: "Open navigation",
    aria_sidebar: "Modules and topics",
    aria_lang_switch: "Choose language",

    hero_eyebrow: "TGLD ELITE · FASTEK",
    hero_title: "Learn web development, one real concept at a time.",
    hero_lead: "Five modules, 314 topics, one rule: you only move on once you've truly understood. Understand, practice, verify, then unlock.",

    method_comprendre: "Understand",
    method_pratiquer: "Practice",
    method_verifier: "Verify",
    method_quiz: "Quiz",
    method_valider: "Validate",
    method_debloquer: "Unlock",

    stat_notions_validees: "topics validated",
    stat_modules: "modules",
    stat_progression: "completed",

    module_cta_empty: "Module to complete",
    module_cta_start: "Start the module →",
    module_empty_toast: "This module currently contains no notion.",
    free_console_label: "Free JavaScript Console",
    free_console_aria: "JavaScript console input",
    free_console_placeholder: "Write JavaScript here… then Ctrl+Enter or Run",
    free_console_run: "▶ Run",
    free_console_clear: "Clear",
    free_console_result_aria: "JavaScript console result",
    module_cta_done: "Module completed ✓",
    module_cta_continue: "Continue the module →",

    reset_confirm: "Restart the whole course? All your progress will be erased.",
    reset_btn: "↺ Restart the course from the beginning",
    reset_toast: "Progress reset.",

    locked_title: "This topic is locked",
    locked_text: "Finish the previous topics to unlock it.",
    locked_back: "Back to home",

    crumb_notion: "Topic {i} / {total}",
    card_objectif: "Objective",
    card_comprendre: "Understand",
    card_exemple: "Example",
    card_mission: "Mission",
    card_quiz: "Quiz",
    card_validation: "Validation",

    validate_btn: "✅ Validate this topic",
    validate_btn_done: "✓ Topic already validated",
    validate_hint: "Finish the practice above and answer the whole quiz correctly to unlock validation.",
    validate_toast: "Topic validated — well done!",
    course_complete_toast: "Congratulations, you've completed TGLD ELITE!",
    nav_home: "Home",

    editor_aria: "{lang} code editor",
    preview_aria: "Result preview",
    preview_label: "Preview",
    btn_run: "▶ Run",
    btn_check: "🔍 Check",
    btn_reset_code: "↺ Reset",
    reset_code_confirm: "Reset your code for this topic?",
    check_pass_toast: "Nice work, the practice is validated!",
    check_fail_toast: "Not quite there yet — check the points in red.",
    console_error_prefix: "Error: ",

    text_placeholder: "Write your answer here ({min} words minimum)...",
    text_aria: "Written answer",
    word_count: "{n} word{s}",
    btn_check_answer: "🔍 Check my answer",
    text_ok_banner: "✓ Good answer, developed enough. You can move on to the quiz.",
    text_ok_toast: "Answer validated!",
    text_too_short: "answer too short ({wc}/{min} words)",
    text_missing_words: "missing an idea related to: {words}",
    text_ko_banner: "✗ Not validated yet — {reasons}.",
    text_ko_toast: "Add a bit more to your answer.",
    text_already_done: "✓ Answer already validated for this topic.",

    quiz_wrong_toast: "Not quite — try another topic or review the course.",
    quiz_retry_btn: "↺ Retry this question",

    storage_error_toast: "Progress could not be saved (local storage unavailable)."
  }

};
