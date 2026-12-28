export default {
  errors: {
    app_title: "Etwas ist schiefgelaufen",
    app_message:
      "Die Oberfläche konnte nicht gerendert werden. Ihre gespeicherten Chats bleiben in diesem Browser, solange Sie keine Websitedaten löschen. Laden Sie die Seite neu.",
    database_title: "Lokale Datenbank nicht verfügbar",
    database_version:
      "Dieser Browser enthält eine neuere lokale Datenbankversion, als diese App unterstützt. Öffnen Sie die passende App-Version oder einen neueren Build. Löschen Sie keine Websitedaten.",
    database_blocked:
      "Ein anderer Chat-AI-Tab blockiert die lokale Datenbank. Schließen Sie die anderen Tabs und laden Sie neu.",
    database_quota:
      "Der Browserspeicher ist voll oder nicht verfügbar. Exportieren Sie eine Sicherung, schaffen Sie Speicherplatz und laden Sie neu.",
    database_generic:
      "Die lokale Datenbank konnte nicht geöffnet werden. Ihre Daten sind möglicherweise noch vorhanden. Laden Sie neu oder schließen Sie andere Chat-AI-Tabs.",
    database_stalled:
      "Die lokale Datenbank braucht ungewöhnlich lange zum Öffnen. Wahrscheinlich verwendet ein anderer Chat-AI-Tab oder ein anderes Fenster sie noch — schließen Sie alle anderen Chat-AI-Tabs und -Fenster und versuchen Sie es erneut. Wenn das nicht hilft, laden Sie die Seite neu.",
    data_safe_title: "Ihre Daten sind sicher",
    data_safe:
      "Es wurde nichts gelöscht. Ihre Chats, Dateien und Einstellungen liegen weiterhin in diesem Browser — nur diese Seite konnte sie nicht öffnen.",
    save_data: "Alle meine Daten speichern",
    save_data_hint:
      "Sie können eine Kopie von allem als Datei aufbewahren: Sie wird auf Ihren Rechner heruntergeladen und lässt sich später wieder importieren.",
    save_data_saving: "Datei wird vorbereitet…",
    save_data_done: "Ihre Datei wurde heruntergeladen.",
    save_data_failed:
      "Die lokale Datenbank konnte nicht gelesen werden, daher wurde keine Datei erstellt. Schließen Sie die anderen Chat-AI-Tabs und -Fenster und versuchen Sie es erneut.",
    retry: "Erneut versuchen",
    details: "Details",
    support_before: "Wenn das Problem nicht von selbst verschwindet, wenden Sie sich bitte an",
    support_after: ".",
    reload: "Neu laden",
  },
  // Common phrases
  common: {
    loading: "Lädt...",
    back: "Zurück",
    undo: "Rückgängig",
    scroll: "Nach unten scrollen",
    scroll_to_top: "Nach oben scrollen",
    scroll_to_message: "Zum Anfang der Nachricht springen",
    next_message: "Zur nächsten Nachricht scrollen",
    previous_message: "Zur vorherigen Nachricht scrollen",
    rename: "Umbenennen",
    edit: "Bearbeiten",
    create: "Erstellen",
    save: "Speichern",
    import: "Chat importieren",
    switch_language: "Sprache wechseln zu {{language}}",
    language_english: "Englisch",
    language_german: "Deutsch",
    export: "Chat exportieren",
    summarize: "Zusammenfassen",
    summarizing: "Zusammenfassen...",
    received_words_one: "{{count}} Wort empfangen…",
    received_words_other: "{{count}} Wörter empfangen…",
    reasoning_words_one: "Das Modell überlegt — {{count}} Wort empfangen…",
    reasoning_words_other: "Das Modell überlegt — {{count}} Wörter empfangen…",
    elapsed_seconds: "{{count}} s",
    created: "Erstellt {{date}}",
    modified: "Geändert {{date}}",
    summarize_success: "Zusammenfassung in einer neuen Unterhaltung erstellt.",
    summary_title: "Zusammenfassung von {{title}}",
    summarize_error: "Zusammenfassung fehlgeschlagen. Ihre Unterhaltung ist unverändert.",
    clear: "Löschen",
    abort: "Abbrechen",
    send: "Senden",
    send_shortcut: "Senden (Enter)",
    send_shortcut_shift_enter: "Senden (Umschalt+Enter)",
    share: "Teilen",
    delete: "Löschen",
    cancel: "Abbrechen",
    close: "Schließen",
    allow: "Erlauben",
    disallow: "Nicht erlauben",
    refresh: "Aktualisieren",
    notice: "Hinweis",
    disclaimer: "Haftungsausschluss",
    understand: "Ich verstehe",
    ok: "OK",
    record_start: "Aufnehmen (klicken/halten)",
    record_stop: "Stopp (klicken/loslassen)",
    dont_show_again: "Nicht mehr anzeigen",
    regenerate: "Antwort neu generieren",
    fork: "In neuem Chat fortfahren",
    backup_data: "Daten sichern",
    skip_backup: "Backup überspringen",
    upgrade_chat_ai: "Chat AI aktualisieren",
  },
  feedback:{
    thumbsup:"Die Antwort ist gut.",
    thumbsdown: "Die Antwort ist nicht so gut.",
    send: "Ausführliches Feedback zu Ihrer Beobachtung senden.",
    data_notice:
      "Ihre Bewertung, Ihr Kommentar und die letzten beiden Nachrichten dieses Chats werden zur Auswertung an den Betrieb gesendet.",
    data_notice_rating_only:
      "Ihre Bewertung und Ihr Kommentar werden zur Auswertung an den Betrieb gesendet. Der Chattext wird nicht übertragen.",
    notice: {
      title: "Feedback senden",
      with_transcript:
        "Eine Daumen-Bewertung überträgt ihren Wert und Ihren Kommentar an den Feedback-Dienst des Betriebs, zusammen mit den letzten beiden Nachrichten dieses Chats, die der Dienst an dem gespeicherten Chat anhängt. Vertrauliche Chats senden niemals Feedback.",
      rating_only:
        "Eine Daumen-Bewertung überträgt ihren Wert und Ihren Kommentar an den Feedback-Dienst des Betriebs. Der Chattext wird nicht gesendet.",
      change_hint:
        "Bewertungen und Chatverläufe lassen sich unter Profil → Feedback abschalten.",
      confirm_with_transcript: "Bewertung und Chattext senden",
      confirm_rating_only: "Bewertung senden",
    },
    comment_placeholder: "Beschreiben Sie, was falsch war oder geholfen hat…",
    save_and_send: "Speichern und senden",
    send_failed: "Das Feedback konnte nicht gesendet werden: {{error}}",
    unknown_error: "unbekannter Fehler"
  },
  // Sidebar
  sidebar: {
    new_conversation: "Neuer Chat",
    import_persona: "Mit Persona chatten",
    expand: "Ausklappen",
    extend: "Ausklappen",
    open_sidebar: "Seitenleiste öffnen",
    close_sidebar: "Seitenleiste schließen",
    rename_tooltip: "Umbenennen: {{title}}",
    shortcut_new_conversation: "Strg + Shift + O",
    user_section: "Benutzer",
    sync_now: "Jetzt synchronisieren",
    sync_running: "Synchronisierung…",
    sync_settings: "Synchronisierungs-Einstellungen öffnen",
    sync_done: "Synchronisierung abgeschlossen: {{pulled}} übernommen, {{pushed}} hochgeladen.",
    sync_failed: "Synchronisierung fehlgeschlagen: {{error}}",
    sync_auto_on: "Automatische Synchronisierung an — pausieren",
    sync_auto_off: "Automatische Synchronisierung aus — fortsetzen",
  },
  folders: {
    new_chat: "Neuer Chat in diesem Thema (erbt dessen Einstellungen)",
    memory_group_label: "Erinnerungsgruppe für neue Chats",
    memory_group_hint:
      "Neue Chats in diesem Thema erben diese Erinnerungsgruppe, sofern sie keine eigene Gruppe wählen.",
    title: "Chats",
    all: "Alle Chats",
    uncategorized: "Nicht zugeordnete Chats",
    by_date: "Nach Datum",
    by_created: "Nach Erstellungsdatum",
    by_size: "Nach Speichergröße",
    sort_label: "Chats sortieren",
    sort_by_topic: "Nach Thema",
    sort_by_date: "Nach Datum",
    sort_by_created: "Nach Erstellungsdatum",
    sort_by_size: "Nach Speichergröße",
    modified: "Geändert {{date}}",
    storage_size: "Browserspeicher {{size}}",
    dateBuckets: {
      today: "Heute",
      yesterday: "Gestern",
      lastWeek: "Letzte Woche",
      lastMonth: "Letzter Monat",
      older: "Älter",
    },
    topics_label: "Themen",
    create_button: "Neues Thema",
    expand_topic: "Thema ausklappen",
    collapse_topic: "Thema einklappen",
    expand_all_topics: "Alle Themen ausklappen",
    collapse_all_topics: "Alle Themen einklappen",
    expand_all_chats: "Alle Chats ausklappen",
    collapse_all_chats: "Alle Chats einklappen",
    empty_topic: "Ziehen Sie einen Chat hierher.",
    search_label: "Suche",
    search_action: "Chats durchsuchen",
    search_placeholder: "nach Titel durchsuchen",
    search_no_results: 'Keine Treffer für "{{query}}"',
    clear_search: "Suche löschen",
    create_title: "Thema erstellen",
    edit_title: "Thema bearbeiten",
    delete_title: "Thema löschen",
    topic_options: "Thema-Optionen",
    unsorted_options: "Optionen für nicht zugeordnete Chats",
    remove_all_unsorted: "Alle Chats entfernen",
    delete_unsorted_title: "Alle nicht zugeordneten Chats entfernen",
    delete_unsorted_description:
      "Alle {{count}} Chats löschen, die keinem Thema zugeordnet sind? Dies kann nicht rückgängig gemacht werden.",
    removed_unsorted_chats: "{{count}} nicht zugeordnete Chats entfernt.",
    remove_unsorted_error:
      "Nicht zugeordnete Chats konnten nicht entfernt werden: {{error}}",
    pinned: "Angeheftet",
    pin_action: "Chat anheften",
    unpin_action: "Nicht mehr anheften",
    pin_topic_action: "Thema anheften",
    unpin_topic_action: "Thema nicht mehr anheften",
    delete_description:
      'Thema "{{name}}" löschen? Chats bleiben erhalten und erscheinen unter "Nicht zugeordnete Chats".',
    name_label: "Themenname",
    name_placeholder: "Themenname eingeben",
    error_required: "Bitte einen Themennamen eingeben.",
    create_blurb: "Fassen Sie zusammengehörige Chats in einem Thema zusammen. Konfigurieren Sie den Namen, die Farbe und das Symbol des Themas.",
    blurb_examples: "Beispiele",
    suggestion_homework: "Hausaufgaben",
    suggestion_writing: "Schreiben",
    suggestion_health: "Gesundheit",
    suggestion_research: "Forschung",
    sort_topics_label: "Themen sortieren",
    sort_created: "Erstellungsdatum",
    sort_activity: "Letzte Aktivität",
    sort_name: "Name (A–Z)",
    creating: "Wird erstellt…",
    done: "Fertig",
    choose_color: "Farbe wählen",
    choose_icon: "Symbol wählen",
    error_generic: "Aktion konnte nicht ausgeführt werden. Bitte erneut versuchen.",
    move_title: "Zu Thema verschieben",
    move_description: 'Thema für "{{title}}" auswählen',
    move_action: "Verschieben",
    new_folder_prompt: "Neues Thema anlegen",
    create_inline: "Erstellen",
  },
  topic_view: {
    kind: "Thema",
    chat_count_one: "{{count}} Chat",
    chat_count_other: "{{count}} Chats",
    empty_title: "Noch keine Chats in diesem Thema",
    empty_body:
      "Schreiben Sie unten eine Eingabe, um den ersten Chat hier zu starten.",
    composer_placeholder: "Fragen Sie etwas — startet einen neuen Chat in {{name}}",
    create_error:
      "Neuer Chat konnte nicht gestartet werden. Bitte erneut versuchen.",
    missing_topic: "Dieses Thema existiert nicht mehr",
    missing_topic_body:
      "Es wurde möglicherweise gelöscht. Wählen Sie ein anderes Thema in der Seitenleiste.",
    back_to_chats: "Zurück zu den Chats",
    loading: "Thema wird geladen…",
  },
  sorter: {
    button: "Smart Sort",
    title: "Smart Sort",
    intro:
      "Prüfen Sie die Vorschläge unten. Änderungen werden erst beim Anwenden übernommen.",
    ai_model_note:
      "Chat-Titel, vorhandene Zusammenfassungen und bestehende Themennamen werden vom Standard-ChatAI-Modell analysiert.",
    ai_analyzing: "Ihre Chats werden mit {{model}} analysiert…",
    ai_error:
      "Das Modell konnte Ihre Chats nicht analysieren. Es werden keine Änderungen angezeigt.",
    ai_retry: "Modell erneut versuchen",
    ai_limited:
      "Die {{analyzed}} neuesten von {{total}} Chats wurden analysiert. Ältere Chats bleiben unverändert.",
    ai_default_model: "das Standardmodell",
    assessment_title: "Einschätzung des Modells",
    preview_title: "Vorgeschlagene Struktur",
    include_topic_rename: "Themenumbenennung übernehmen",
    include_title_change: "Titeländerung übernehmen",
    new_topic: "Neues Thema",
    existing_topic: "Bestehendes Thema",
    no_changes: "Keine Themenänderungen vorgeschlagen.",
    select_all_moves: "Alle auswählen",
    deselect_all_moves: "Alle abwählen",
    deletions_title: "Vorgeschlagene Löschungen",
    deletions_hint:
      "Vom Modell vorgeschlagene Löschungen werden hier angezeigt. Sie sind standardmäßig nicht ausgewählt.",
    no_deletions: "Keine Löschungen vorgeschlagen.",
    reason_empty: "Leerer Chat",
    reason_duplicate: 'Duplikat von "{{title}}"',
    reason_duplicate_generic: "Doppelter Chat",
    select_all_deletions: "Alle Löschungen auswählen",
    deselect_all_deletions: "Alle Löschungen abwählen",
    summary_moves: "{{count}} Verschiebungen",
    summary_new_topics: "{{count}} neue Themen",
    summary_titles: "{{count}} Titeländerungen",
    summary_topic_renames: "{{count}} Themenumbenennungen",
    summary_deletions: "{{count}} Löschungen",
    apply: "Änderungen anwenden",
    applying: "Wird angewendet…",
    error_name: "Bitte geben Sie jedem neuen Thema einen Namen.",
    error_generic:
      "Die Änderungen konnten nicht angewendet werden. Bitte erneut versuchen.",
    success: "Chats wurden neu organisiert.",
    categories: {
      code: "Programmierung",
      writing: "Schreiben",
      research: "Forschung",
      data: "Daten & Analyse",
      planning: "Planung",
      learning: "Lernen",
      health: "Gesundheit",
      travel: "Reisen",
      finance: "Finanzen",
      creative: "Kreatives Arbeiten",
    },
  },
  meta_chat: {
    name: "Chatty",
    title: "Meta-Chat",
    prompt_placeholder: "Frag den Meta-Chat!",
    open: "Metachat: Chats durchsuchen",
    help_label: "Hilfe/Meta-Assistent Chatty",
    help_tooltip:
      "Öffnet den Metachat: Fragen Sie nach Ihren Chats, Themen, Einstellungen und Erinnerungen oder lassen Sie sich Funktionen von Chat AI Schritt für Schritt erklären. Vorgeschlagene Änderungen werden erst nach Ihrer Bestätigung übernommen.",
    last_checked: "Zuletzt geprüft: {{date}}",
    changes_title: "Was ist neu",
    changes_tooltip:
      "Zeigt Chats, Themen, Erinnerungen, Agenten, Sitzungen und Dateien, die sich seit der letzten Prüfung geändert haben. Mit „Jetzt prüfen“ aktualisieren Sie den Bericht.",
    files_tab: "Arbeitsbereich",
    sessions_tab: "Sitzungen",
    agents_tab: "Agenten",
    sessions_empty: "Noch keine Chats in diesem Arbeitsbereich.",
    collapse_changes: "Rechtes Seitenpanel einklappen",
    expand_changes: "Rechtes Seitenpanel ausklappen",
    open_right_panel: "Rechtes Seitenpanel öffnen",
    resize_changes: "Breite des rechten Seitenpanels ändern",
    check_now: "Jetzt prüfen",
    changes_empty: "Noch keine Prüfung. Klicken Sie auf „Jetzt prüfen“, um Chats, Agenten, MCP-Server und neue Agentendateien zu prüfen.",
    banner_description: "Metachat kann Ihnen auf zwei Arten helfen:",
    purposes: {
      tutor: "Die Funktionen von Chat AI kennenlernen",
      tutor_example: "„Wie finde ich ein Tutorial oder prüfe meine Einstellungen?“",
      find: "Bisherige Chats und Themen finden",
      find_example: "„Wo ist mein Chat über meine Essensbestellung?“",
    },
    clear_chat: "Chat leeren",
    proposed_changes: "Vorgeschlagene Änderungen",
    mutation_warning:
      "Diese Änderungen bearbeiten Ihre Chats, Einstellungen oder Erinnerungen. Prüfen Sie sie vor dem Übernehmen.",
    accept_changes: "Änderungen übernehmen",
    applying_changes: "Wird übernommen…",
    applied_not_reversible: "Angewendet – diese Aktion kann nicht rückgängig gemacht werden.",
    changes_applied: "Änderungen übernommen",
    revert_changes: "Änderungen zurücksetzen",
    reverting: "Wird zurückgesetzt…",
    changes_reverted: "Änderungen zurückgesetzt",
    revert_mismatch:
      "Ein Zurücksetzen ist nicht möglich, weil der aktuelle Zustand nicht mehr der übernommenen Änderung entspricht.",
    apply_failed: "Die Änderungen konnten nicht übernommen werden.",
    rename_summary: "„{{from}}“ in „{{to}}“ umbenennen",
    move_summary: "„{{title}}“ nach „{{topic}}“ verschieben",
    pin_summary: "„{{title}}“ anheften",
    unpin_summary: "„{{title}}“ nicht mehr anheften",
    pin_topic_summary: "Thema „{{topic}}“ anheften",
    unpin_topic_summary: "Thema „{{topic}}“ nicht mehr anheften",
    pin_workspace_summary: "Arbeitsbereich „{{workspace}}“ anheften",
    workspace_memory_group_summary:
      "Erinnerungsgruppe des Arbeitsbereichs „{{workspace}}“ auf „{{group}}“ setzen",
    topic_memory_group_summary:
      "Erinnerungsgruppe des Themas „{{topic}}“ auf „{{group}}“ setzen",
    unpin_workspace_summary: "Arbeitsbereich „{{workspace}}“ nicht mehr anheften",
    pin_agent_summary: "Agenten „{{agent}}“ anheften",
    unpin_agent_summary: "Agenten „{{agent}}“ nicht mehr anheften",
    setting_summary: "{{setting}} von „{{from}}“ auf „{{to}}“ ändern",
    setting_temperature: "Temperatur",
    setting_top_p: "Top-p",
    conversation_setting_all_summary:
      "{{setting}} für alle Chats auf „{{value}}“ setzen",
    conversation_setting_summary:
      "{{setting}} in „{{title}}“ auf „{{value}}“ setzen",
    create_chat_summary: "Chat „{{title}}“ mit {{count}} Anfangsnachrichten erstellen",
    mcp_target_all: "alle Chats",
    mcp_target_global: "die MCP-Serverliste",
    agent_prompt_summary:
      "{{chars}} Zeichen an Agenten {{agent}} senden: „{{preview}}“",
    agent_prompt_text_label: "Prompt-Text",
    agent_prompt_meta: "Agent {{agent}} · {{chars}} Zeichen",
    agent_prompt_notice:
      "Dieser Text wird unverändert an den Agenten gesendet, der Befehle auf seinem Rechner ausführen kann.",
    agent_interrupt_summary: "Agenten {{agent}} unterbrechen",
    agent_session_create_summary: "Neue Sitzung für Agenten {{agent}} erstellen",
    agent_session_switch_summary: "Zu Sitzung {{session}} von Agent {{agent}} wechseln",
    agent_session_delete_summary: "Sitzung {{session}} vom Agenten {{agent}} entfernen",
    workspace_attach_summary: "Arbeitsbereich {{workspace}} mit {{target}} verknüpfen",
    workspace_detach_summary: "Arbeitsbereich {{workspace}} von {{target}} trennen",
    mcp_add_summary:
      "MCP-Server {{name}} zu {{target}} hinzufügen",
    mcp_remove_summary:
      "MCP-Server {{name}} aus {{target}} entfernen",
    mcp_update_summary:
      "MCP-Server {{name}} in {{target}} aktualisieren",
    add_memory_summary: "Erinnerung „{{text}}“ hinzufügen",
    add_memory_group_summary: "Erinnerung „{{text}}“ zur Gruppe „{{group}}“ hinzufügen",
    update_memory_summary: "Erinnerung „{{from}}“ in „{{to}}“ ändern",
    update_memory_group_summary: "Erinnerung „{{from}}“ in „{{to}}“ in Gruppe „{{group}}“ ändern",
    delete_memory_summary: "Erinnerung „{{text}}“ löschen",
    clear_memories_summary: "Alle gespeicherten Erinnerungen löschen",
    team_add_summary: "„{{name}}“ zum KI-Team von {{workspace}} hinzufügen",
    team_update_summary: "Teammitglied „{{name}}“ in {{workspace}} ändern",
    team_remove_summary: "„{{name}}“ aus dem KI-Team von {{workspace}} entfernen",
    team_active_summary: "KI-Team von {{workspace}}: {{state}}",
    team_language_summary: "Das KI-Team von {{workspace}} antwortet auf {{language}}",
    team_paradigm_summary:
      "Das KI-Team von {{workspace}} nutzt als Diskussionsparadigma: {{paradigm}}",
    team_share_summary: "KI-Team-Ausgaben von {{workspace}} für das Chat-Modell freigeben: {{state}}",
    team_suggest_summary: "Antwortvorschläge für Charaktere in {{workspace}}: {{state}}",
    memory_group_add_summary: "Erinnerungsgruppe „{{name}}“ anlegen",
    memory_group_rename_summary:
      "Erinnerungsgruppe „{{from}}“ in „{{to}}“ umbenennen",
    memory_group_delete_summary:
      "Erinnerungsgruppe „{{name}}“ löschen; ihre Erinnerungen wechseln in die Standardgruppe",
    e2ee_assign_summary: "Modell {{model}} mit Schlüssel „{{key}}“ verschlüsseln",
    e2ee_clear_summary: "Verschlüsselung für Modell {{model}} beenden",
    memory_item: "Erinnerung {{index}}",
    setting_on: "an",
    setting_off: "aus",
    setting_device_default: "Gerätestandard",
    setting_deployment_default: "Bereitstellungsstandard",
    setting_dark_mode: "Dunkelmodus",
    setting_sort: "Chat-Sortierung",
    setting_welcome_tour: "Willkommenstour",
    warning_clear_history: "Warnung vor dem Leeren des Chats",
    warning_close_chat: "Warnung vor dem Schließen des Chats",
    warning_share_settings: "Warnung vor dem Teilen von Einstellungen",
    warning_regenerate: "Warnung vor dem erneuten Generieren",
    warning_fork: "Warnung vor dem Abzweigen",
    warning_workspace_delete: "Warnung vor dem Löschen eines Arbeitsbereichs",
    warning_workspace_file_delete:
      "Warnung vor dem Löschen einer Arbeitsbereichsdatei",
    warning_restore_agent_sessions: "Warnung vor dem Wiederherstellen von Agentensitzungen",
    sort_created_desc: "Neueste zuerst",
    sort_created_asc: "Älteste zuerst",
    sort_updated_desc: "Zuletzt geändert",
    sort_title_asc: "Titel A bis Z",
    sort_title_desc: "Titel Z bis A",
    sort_size_desc: "Größte zuerst",
    grouping_topic: "Nach Thema",
    grouping_date: "Nach Datum",
    grouping_created: "Nach Erstellungsdatum",
    grouping_size: "Nach Speichergröße",
    unsorted_topic: "Nicht zugeordnet",
    error: "Antwort fehlgeschlagen. Bitte versuchen Sie es erneut.",
    no_model: "Kein Standardmodell konfiguriert.",
  },
  e2ee: {
    badge: "Ende-zu-Ende verschlüsselt",
    description:
      "Ein gebundener Schlüssel ergänzt eine zweite Verschlüsselungsebene über der Transportverschlüsselung, die jede Anfrage ohnehin schützt: Ihre Nachricht wird in diesem Browser versiegelt und bleibt Geheimtext bis zu der Maschine, die das Modell ausführt, in der Regel eine GPU. Schlüssel werden außerhalb des Kanals verteilt, importieren Sie sie deshalb nur aus einer vertrauenswürdigen Quelle.",
    keys_title: "Verschlüsselungsschlüssel",
    no_keys: "Noch keine Schlüssel. Fügen Sie oben einen hinzu.",
    invalid_key: "Kein gültiger 32-Byte-X25519-Public-Key",
    download: "Public Key herunterladen",
    remove: "Entfernen",
    remove_confirm: "Diesen Schlüssel und seine Modellzuordnungen entfernen?",
    removed: "Schlüssel entfernt",
    clear_all: "Alle Schlüssel entfernen",
    clear_all_confirm: "Jeden Schlüssel und jede Modellzuordnung entfernen?",
    clear_all_done: "Alle Verschlüsselungsschlüssel entfernt",
    test: "Testen",
    test_all: "Alle testen",
    test_ok: "Schlüssel funktioniert: {{count}} Modell(e) haben die versiegelte Testanfrage beantwortet.",
    test_failed: "Keine versiegelte Antwort von {{models}} ({{reason}}).",
    test_no_models: "Ordnen Sie den Schlüssel zuerst einem Modell zu",
    test_no_bindings:
      "Kein Schlüssel ist einem Modell zugeordnet, es gibt nichts zu testen.",
    test_all_done: "{{working}} von {{tested}} getesteten Schlüsseln funktionieren.",
    test_failed_keys: "Fehlerhaft: {{keys}}",
    status_working: "Funktioniert",
    status_working_hint:
      "Die letzte versiegelte Testanfrage war für {{count}} Modell(e) erfolgreich",
    status_failed: "Test fehlgeschlagen",
    status_failed_hint:
      "Die letzte versiegelte Testanfrage war für kein gebundenes Modell erfolgreich",
    status_untested: "Nicht getestet",
    status_untested_hint:
      "Der Schlüssel ist wohlgeformt, wurde aber noch nicht gegen ein Modell getestet",
    verifying: "Schlüssel wird getestet…",
    verified_added: "Schlüssel getestet und {{count}} Modell(en) zugeordnet",
    added_unverified:
      "Schlüssel ohne Test hinzugefügt. Geben Sie mindestens ein bekanntes Modell an, damit er geprüft werden kann.",
    add_keys_title: "Verschlüsselungsschlüssel hinzufügen",
    add_keys_description:
      "Jeder Schlüssel wird vor dem Speichern mit einer versiegelten Anfrage je Modell getestet. Modelle, deren Test scheitert, bleiben unverschlüsselt.",
    verify_failed_all:
      "Der Schlüssel wurde nicht hinzugefügt: Die Testanfrage für {{model}} ist fehlgeschlagen ({{reason}}).",
    verify_failed_models:
      "Nicht verschlüsselt, weil der Test für {{models}} fehlgeschlagen ist ({{reason}}).",
    no_models_matched:
      "Keines davon ist ein bekanntes Modell: {{models}}. Der Schlüssel wurde nicht hinzugefügt.",
    import_method: "Schlüssel hinzufügen",
    modes: {
      published: "Veröffentlichte Schlüssel",
      paste: "Einfügen oder Datei",
      url: "Aus URL",
      directory: "Schlüsselverzeichnis",
    },
    published_url: "Basis-URL der Schlüssel",
    published_hint:
      "Verwenden Sie nur eine Schlüssel-URL, der Sie vertrauen. Jeder heruntergeladene Schlüssel wird vor dem Speichern gegen sein Modell getestet.",
    published_load: "Schlüssel für alle Modelle laden",
    published_loading: "Schlüssel werden geladen …",
    published_url_required: "Geben Sie die URL des Schlüsselverzeichnisses an.",
    published_progress_fetch: "Schlüssel werden geladen … {{done}}/{{total}}",
    published_progress_verify: "Schlüssel werden geprüft … {{done}}/{{total}}",
    published_imported: "{{count}} geprüfte Schlüssel importiert",
    published_none:
      "Kein Schlüssel hat die Prüfung bestanden. Prüfen Sie die Basis-URL und ob die Modelle einen E2EE-Knoten haben.",
    published_none_needed:
      "Jedes Modell hat bereits einen nutzbaren Schlüssel.",
    published_summary:
      "{{imported}} importiert · {{missing}} ohne veröffentlichten Schlüssel · {{failed}} fehlgeschlagen",
    published_failed_title: "Nicht importiert:",
    published_more: "und {{count}} weitere",
    models_field: "Gilt für Modelle",
    models_field_placeholder: "qwen3-235b-a22b, Mistral Large",
    models_field_hint:
      "Kommagetrennte Modell-IDs oder -Namen; eine Brücken-Variante mit „(External)“ ist ein eigenes Modell. Unbekannte Einträge werden übersprungen.",
    unknown_models:
      "Schlüssel hinzugefügt, aber diese Modelle sind unbekannt: {{models}}",
    fallback_name: "Schlüssel {{fingerprint}}",
    public_key: "Public Key",
    public_key_placeholder: "Base64url-X25519-Public-Key",
    add_key: "Schlüssel hinzufügen",
    choose_file: ".pub-Datei wählen…",
    key_url: "Schlüssel-URL",
    fetch_key: "Schlüssel laden",
    directory_url: "Verzeichnis-URL",
    import_directory: "Verzeichnis importieren",
    directory_imported: "{{count}} Schlüssel importiert",
    directory_hint:
      "Ein Dokument mit allen Schlüsseln und ihren Modellzuordnungen. Jeder Schlüssel wird weiterhin vor dem Speichern getestet.",
    choose_folder: "Schlüsselordner wählen…",
    folder_hint:
      "Liest alle .pub-Dateien in einem lokalen Ordner. Dateien, die keine gültigen Public Keys sind, werden gemeldet und übersprungen.",
    folder_imported: "{{count}} Schlüssel importiert, {{bound}} Modelle gebunden",
    folder_partial:
      "{{count}} Schlüssel importiert ({{bound}} Modelle). {{skipped}} Datei(en) übersprungen: {{files}}",
    folder_empty: "Keine .pub-Dateien in diesem Ordner.",
    folder_no_valid: "Kein gültiger Public Key in diesem Ordner ({{count}} Datei(en) abgelehnt).",
    folder_unsupported:
      "Dieser Browser kann hier keinen Ordner öffnen. Nutze stattdessen die Verzeichnis-URL oder öffne die App über HTTPS bzw. localhost.",
    folder_error: "Der Ordner konnte nicht gelesen werden: {{reason}}",
    import_error: "Der Schlüssel konnte nicht importiert werden.",
    models_title: "Unverschlüsselte Modelle",
    models_keyed: "{{count}} verschlüsselt",
    models_description:
      "Diese Modelle werden von einer internen Funktion verwendet und haben keinen funktionierenden Schlüssel, ihre Anfragen erhalten also nur die Transportverschlüsselung.",
    models_empty:
      "Kein von einer internen Funktion verwendetes Modell ist ohne Schlüssel.",
    used_for: "Verwendet für",
    features: {
      titles: "Titel",
      memory: "Gedächtnis",
      proposals: "Vorschläge",
      summaries: "Zusammenfassungen",
      image_analysis: "Bildanalyse",
    },
    models_blocked: "Schlüssel fehlt oder ist ungültig",
    not_encrypted: "Nicht verschlüsselt",
    model_not_offered: "Nicht in der Modellliste",
    model_not_offered_hint:
      "Ein internes Feature ist für dieses Modell konfiguriert, aber die Modellliste des Deployments enthält es nicht; hier kann ihm kein Schlüssel zugeordnet werden.",
  },
  mcp_confirmation: {
    title: "MCP-Werkzeug ausführen?",
    description:
      "Der Assistent möchte „{{tool}}“ auf {{server}} ausführen. Erlauben Sie dies nur, wenn Sie dem Server und den Argumenten vertrauen.",
    allow: "Werkzeug ausführen",
    allow_always: "Immer in diesem Chat erlauben",
    always_allowed: "(immer erlaubt)",
    deny: "Ablehnen",
    denied: "Der Benutzer hat die Ausführung des MCP-Werkzeugs „{{tool}}“ auf {{server}} abgelehnt.",
  },
  feature_guide: {
    chat_settings_presets: {
      title: "Standard-Chat-Einstellungen",
      step1: "Im Chat-Einstellungspanel wird Standard oder eine gespeicherte Vorlage beim Auswählen direkt auf den aktuellen Chat angewendet; der Laden-Button wendet die ausgewählte erneut an. Der Speichern-Button fragt nach einem Namen, beginnend mit dem ausgewählten Namen, und speichert die aktuellen Chat-Einstellungen darunter. Beim Überschreiben wird vorher gefragt.",
      step2: "Unter Benutzereinstellungen → Chat stehen der gespeicherte Standard und die benannten Vorlagen. Wähle eine aus, um Modell, Werkzeuge und Einstellungen zu bearbeiten und unter demselben oder einem neuen Namen zu speichern.",
    },
    common: {
      start_chat:
        "Starten Sie in der Seitenleiste einen neuen Chat (oder öffnen Sie einen vorhandenen) und arbeiten Sie dort.",
    },
    workspace_instructions: {
      title: "Workspace-Anweisungen (AGENTS.md)",
      step1: "Öffne das Workspace-Menü im Eingabefeld. Ein Chat hat einen eigenen Ordner; ein Workspace außerdem eine Datei im Wurzelverzeichnis.",
      step2: "Erstelle oder bearbeite AGENTS.md über den Dateimanager. Eine Datei im Chat-Ordner gilt für diesen Chat und hat Vorrang vor allen angehängten Workspaces. Andernfalls wird die Wurzeldatei jedes angehängten Workspace und jeder verknüpften Workspace-Quelle (etwa eines SAIA-FS-Ordners) verwendet. Die Datei wird einmal beim Senden der ersten Nachricht erfasst; spätere Änderungen gelten nur für neue Chats, es sei denn, der Assistent liest die Datei selbst erneut.",
    },
    prompt_trace: {
      title: "Sehen, was der Prompt anhängt",
      step1:
        "Dieser Dokument-Knopf öffnet eine nur lesbare Liste der Blöcke, die dieser Chat im letzten Aufruf an seinen System-Prompt angehängt hat — Chat-Anweisungen, Arbeitsbereich, KI-Team, Arcana, verbundene Agenten, Datum —, jeweils mit der Funktion, die sie beigesteuert hat.",
    },
    workspace_team: {
      title: "Ein KI-Team in einem Arbeitsbereich",
      step1:
        "Öffnen Sie im rechten Bereich des Arbeitsbereichs den Tab Team. Der Bereich gehört zum Arbeitsbereich, daher sieht ihn jeder angehängte Chat. „Team aktiv“ schaltet das Team ein; „Team-Ausgaben für das Chat-Modell freigeben“ (standardmäßig an) nimmt die Antworten der Mitglieder in den Kontext des Chat-Modells für spätere Runden auf, und „Antwortvorschläge für Charaktere“ (standardmäßig an) lässt Charaktere anklickbare Antwortvorschläge machen.",
      step2:
        "Öffnen Sie unter den Mitgliedern den Katalog: zwischen benannten Charakteren und reinen Rollen wechseln, nach Typ filtern — Wissenschaft, Lehre, Daten, Text, Beratung, Charaktere —, nach Namen suchen und Mitglieder auswählen. Die Voreinstellungen Wissenschaft, Lehre und Daten wählen ein ganzes Team; die Charaktere bringen ihre eigene Art und unverwechselbare Stimme mit (Meister YodAI lehrt, GerAId grantelt). Der Reiter „Berühmte Figur“ macht aus einem Namen einen vollständigen, bearbeitbaren System-Prompt, den Sie direkt hinzufügen können. Zu den realen Rollenprofilen gehören Ärztin, Pflegefachkraft, Medizinstudent, Studentin, Anwältin, Softwareentwickler, Lehrkraft, Sozialarbeiterin, Architektin, Buchhalterin und Produktmanagerin.",
      step3:
        "„Antworten pro Runde“ begrenzt, wie viele Mitglieder auf eine Nachricht antworten (eins bis sechs); der Vorsitz erhält dieselbe Zahl. Tippen Sie @ und den Namen eines Mitglieds (zum Beispiel @Analyst), um den Prompt direkt an dieses Mitglied statt an das Chat-Modell zu schicken — der Composer schlägt Namen beim Tippen vor.",
      step4:
        "Öffnen Sie erneut „Mitglieder hinzufügen“ und wechseln Sie zum Reiter „Vorschlag“: Er schlägt Mitglieder aus diesem Chat und dem Dateibaum vor. Übernehmen legt das Mitglied im Team dieses Arbeitsbereichs an.",
      step5:
        "Solange „Team aktiv“ an ist, entscheidet das Team nach jeder Chat-Antwort, ob ein Mitglied antworten sollte (der Vorsitz bleibt still, außer jemand wird genannt oder ein Teammitglied bringt klar Mehrwert); „Jetzt starten“ beginnt eine Runde zum aktuellen Gesprächsstand — ohne neue Nachricht, auch wenn zuletzt ein Mitglied geantwortet hat — und „Stopp“ beendet sie. Nach einer Runde schlägt das Team unter seiner Antwort Anschlussfragen vor — ein Klick übernimmt sie in den Prompt, ohne sie zu senden. Eine Team-Nachricht mit HTML- oder Diagrammblock bietet zusätzlich „Im Arbeitsbereich speichern“ und legt sie unter design/ ab.",
      step6:
        "Der Bereich „Beratung“ liefert Unterstützung auf Abruf: „Hinterfragen“ fordert den stärksten Einwand (eine kritische Gegenstimme), „Zweitmeinung“ bittet ein anderes Mitglied um eine unabhängige Sicht, und „Beratungsmemo“ erstellt eine Empfehlung mit Optionen, Zielkonflikten, Annahmen, Unsicherheit, offenen Fragen und nächstem Schritt. Diese Schritte starten nie automatisch — das Team bleibt still, bis Sie es fragen.",
      step7:
        "Das Diskussionsparadigma bestimmt den Ablauf einer Runde: Geteilt (Memory) lässt den Vorsitz den nächsten Sprecher wählen, und alle Mitglieder sehen den ganzen Gesprächsverlauf; Staffel (Relay) zeigt jedem Mitglied nur die letzte Antwort; Unabhängige Berichte (Report) fragen alle aktiven Mitglieder nacheinander, ohne dass sie sich sehen; Debatte (Debate) wechselt die Sprecher ab, die auf die letzte Antwort eingehen und sie hinterfragen. „Antworten pro Runde“ begrenzt jedes Paradigma.",
    },
    workspace_overview: {
      title: "Arbeitsbereiche",
      step1:
        "Das rechte Fenster gehört zum Arbeitsbereich: Zuerst öffnet sich Dateien und zeigt alles, was der Arbeitsbereich speichert; Neuigkeiten bleibt einen Klick entfernt im Reiterstreifen.",
      step2:
        "Erstellen oder öffnen Sie einen Arbeitsbereich in der Seitenleiste. In der Quellen-Leiste erhält ein Arbeitsbereich seine Dateien; „Arbeitsbereich verwalten“ im Optionsmenü öffnet den Dialog später erneut.",
      step3:
        "Durchsuchen Sie den Baum im Reiter Dateien. Die Markierung jeder Zeile zeigt, wo der Eintrag liegt: Browser, Gerät, Arcana, MCP, SAIA oder Agent.",
    },
    manage_chat_data: {
      title: "Dateien eines Chats verwalten",
      step1: "Öffnen Sie einen Chat, der zu einem Arbeitsbereich gehört (verknüpfen Sie ihn andernfalls über die Arbeitsbereich-Schaltfläche im Eingabefeld). Auf Speicher zugreifen ist standardmäßig an und steht oben im Arbeitsbereich-Menü. Schalten Sie es aus, erhält das Modell keine Dateiwerkzeuge; Anhänge werden weiterhin in die Nachricht aufgenommen, sofern möglich. Ein Chat ohne Arbeitsbereich hat dieses Menü nicht — verknüpfen Sie ihn zuerst im Arbeitsbereich.",
      step2: "Wählen Sie „Arbeitsbereich verwalten“, um die Dateien hinter diesem Schalter zu verwalten. Bei einem verknüpften Arbeitsbereich öffnet sich dessen Editor — derselbe Dialog wie „Arbeitsbereich erstellen“, mit Speicherorten, Name, Symbol und Farbe sowie „Änderungen übernehmen“. Bei mehreren wird das Menü zur Liste der verknüpften Arbeitsbereiche: ein Klick öffnet den Editor des gewählten Arbeitsbereichs, der Pfeil zurück führt wieder zu diesen Einstellungen.",
    },
    workspace_saia_fs: {
      title: "Ihr SAIA-FS-Speicher in einem Arbeitsbereich",
      step1: "Erstellen Sie mit „Arbeitsbereich erstellen“ einen neuen Arbeitsbereich. In der Quellen-Leiste erhält er seine Dateien.",
      step2: "SAIA-FS ist Ihr Cloud-HPC-Speicher. Er erscheint nur, solange der Dienst saia-fs dieser Installation seinen Health-Check beantwortet; öffnen Sie ihn, wählen Sie einen Ordner und fügen Sie ihn dem Arbeitsbereich hinzu.",
    },
    workspace_memory_group: {
      title: "Erinnerungsgruppe für Arbeitsbereiche und Themen",
      step1:
        "Die Arbeitsbereich- oder Themen-Seite speichert ihre Chat-Einstellungen und den System-Prompt; neue Chats dort erben alle Einstellungen. Wählen Sie die Erinnerungsgruppe eines Arbeitsbereichs im Arbeitsbereich-Menü eines verknüpften Chats oder Gruppe und weitere Vorgaben eines Themas in dessen Bearbeiten-Dialog. Auch die +-Schaltfläche neben Arbeitsbereich oder Thema erklärt diese Vererbung; ein Chat kann jede Einstellung weiterhin überschreiben.",
    },
    workspace_edit_storage: {
      title: "Einen Arbeitsbereich verwalten",
      step1: "Öffnen Sie das Optionsmenü eines Arbeitsbereichs in der Seitenleiste und wählen Sie „Arbeitsbereich verwalten“.",
      step2:
        "„Arbeitsbereich verwalten“ ist „Arbeitsbereich erstellen“ für einen bestehenden Arbeitsbereich: Name, Symbol und Farbe ändern und den Speicher im selben Dialog bearbeiten. Wählen Sie einen Ordner, hängen Sie eine Quelle ein oder fügen Sie einen lokalen Ordner, ein Repository oder einen MCP-Server hinzu; Speicheränderungen werden sofort gespeichert, Name, Symbol und Farbe mit „Änderungen übernehmen“.",
    },
    workspace_clone: {
      title: "Git-Repository importieren",
      step1: "Öffnen Sie „Arbeitsbereich erstellen“, wählen Sie links „Git-Repository“, den lokalen Agenten für den Klon und drücken Sie dann „Erstellen“.",
    },
    workspace_git: {
      title: "Dateien mit Git versionieren",
      step1:
        "Git lebt im Dateimanager: Öffnen Sie den Reiter Dateien eines Arbeitsbereichs (oder eines damit verknüpften Chats) und klicken Sie den Ordner an, in dem das Repository liegen soll. Ohne Auswahl wirkt die Git-Schaltfläche auf die Wurzel des Arbeitsbereichs. Der eigene Speicher des Arbeitsbereichs, ein Ordner von diesem Gerät und das SAIA-Dateisystem können ein Repository enthalten; schreibgeschützte Quellen und Einhängepunkte nicht.",
      step2:
        "Klicken Sie in der Dateileiste auf Git. Es öffnet einen Dialog statt eines Aufklappmenüs, damit die Dateiliste nichts abschneidet.",
      step3:
        "Das Menü nennt den Ordner und liest seinen Zustand: den aktuellen Branch und die Zahl geänderter Dateien. Ist der Ordner noch kein Repository, bietet es stattdessen an, eines zu initialisieren oder ein öffentliches Repository in den leeren Ordner zu klonen. Aktualisieren liest den Zustand neu.",
      step4:
        "Änderungen stagt, entstagt und verwirft Dateien und schreibt den Commit. Branches legt einen Branch an, wechselt auf einen lokalen oder entfernten Branch und löscht einen, der nicht ausgecheckt ist.",
      step5:
        "Remote hält URL und Zugangsdaten und führt Fetch, Pull und Push aus; ein Token bleibt für diese Browsersitzung im Speicher und wird über den öffentlichen CORS-Proxy abgelehnt. Verlauf listet die letzten 50 Commits, den neuesten zuerst.",
      step6: "Öffnen Sie Änderungen, um den Commit zu schreiben.",
      step7:
        "Stagen Sie die Datei in der Liste, tippen Sie die Nachricht und prüfen Sie Name und E-Mail des Autors — beides merkt sich dieser Browser. Commit schreibt ihn, und der Dialog liest seinen Zustand nach jeder Aktion neu.",
    },
    workspace_upload: {
      title: "Dateien in einen Arbeitsbereich hochladen",
      step1: "Öffnen Sie einen Arbeitsbereich, wählen Sie rechts den Reiter Dateien und dort Datei hinzufügen; der Browser fragt nach einer Datei von diesem Computer.",
      step2: "Die hochgeladene Datei erscheint in dem Ordner, den Sie gerade ansehen. Sie können Dateien von Ihrem Computer auch direkt auf eine Ordnerzeile oder in die Liste ziehen, um sie dort hochzuladen.",
    },
    workspace_edit_file: {
      title: "Eine Datei in einem Arbeitsbereich bearbeiten",
      step1:
        "Der Reiter Dateien neben einem Chat listet alles, was ein Arbeitsbereich speichert. Dateien und Ordner im eigenen Speicher des Arbeitsbereichs, ein Ordner von diesem Gerät, eine Arcana und das SAIA-Dateisystem erscheinen im selben Baum.",
      step2:
        "Klicken Sie eine Text- oder Codedatei an. Sie öffnet sich im Reiter Vorschau, der schreibgeschützt bleibt: Quellcode und reiner Text erscheinen mit Syntaxhervorhebung, Markdown, HTML und CSV werden gerendert.",
      step3:
        "Drücken Sie neben Vorschau auf Bearbeiten, um das Tippen freizugeben. Vorschau und Bearbeiten teilen sich einen Editor, die Cursorposition bleibt beim Wechsel erhalten. Eine schreibgeschützte Quelle zeigt stattdessen die Marke „Schreibgeschützt“ und keinen Bearbeiten-Schalter.",
      step4:
        "Sobald sich der Text von der gespeicherten Datei unterscheidet, erscheinen der Punkt neben dem Namen und „Änderungen verwerfen“. Verwerfen wirft den Entwurf weg und lädt die gespeicherten Bytes neu; ein ungespeicherter Entwurf bleibt beim Wechsel zu einer anderen Datei erhalten, bis der Tab oder die Seite neu geladen wird.",
      step5:
        "Speichern schreibt über den Speicher des Ordners selbst, Strg/Cmd+S ebenso. Ein fehlgeschlagenes Schreiben bleibt über dem Editor sichtbar, statt die Änderung zu verlieren.",
    },
    workspace_typst_preview: {
      title: "Eine Typst-Datei rendern",
      step1:
        "Öffnen Sie den Reiter Dateien eines Arbeitsbereichs, der eine Typst-Datei (.typ oder .typst) im eigenen Speicher, auf diesem Gerät oder im SAIA-Dateisystem enthält.",
      step2:
        "Klicken Sie die Typst-Datei an. Sie öffnet sich im Reiter Vorschau als Quelltext, und eine Typst-Datei bietet zusätzlich „Typst rendern“ neben dem Modusschalter an.",
      step3:
        "Drücken Sie „Typst rendern“. Das kompilierte Dokument öffnet sich in einem eigenen Bereich neben dem Quelltext — Baum, Quelltext und Dokument nebeneinander — und folgt dem Text, während er sich ändert, auch beim Bearbeiten. „Quelltext anzeigen“ wechselt zurück zum reinen Code.",
      step4:
        "Das Dokument wird im Browser kompiliert, nichts wird hochgeladen. Dateien, die es einbindet, importiert oder liest, werden relativ zur geöffneten Datei aufgelöst; eine fehlende wird unter dem Dokument gemeldet, statt stillschweigend zu scheitern.",
      step5:
        "Zoomen Sie das Dokument mit −, der Prozentangabe und +; die Prozentangabe setzt auf 100 % zurück, eine Stufe sind 25 %. Dieselben Schaltflächen zoomen eine PDF-Vorschau. Der Inhalt wächst, statt skaliert zu werden, damit der Bereich scrollt und nichts abschneidet.",
    },
    workspace_multiselect: {
      title: "Mehrere Dateien in einem Arbeitsbereich auswählen",
      step1: "Der Reiter Dateien rechts listet alles, was der Arbeitsbereich speichert — jede Zeile mit ihrer Herkunft.",
      step2: "Klicken Sie eine Zeile an und Shift-klicken Sie eine weitere, um den Bereich auszuwählen; Strg/Cmd-Klick schaltet einzelne Zeilen um.",
      step3:
        "Mit der Auswahl bietet die Werkzeugleiste über der Liste Umbenennen, Herunterladen und Löschen — und Abtrennen für einen eingehängten Ordner. Löschen fragt zuerst nach.",
    },
    workspace_saia_rag: {
      title: "SAIA-RAG-Sammlungen verwenden",
      step1:
        "Deine Dokumentensammlungen liegen im SAIA-RAG-Laufwerk der Quellenleiste.",
      step2:
        "Eine Sammlung erscheint als Ordner; öffne sie, um ihre Dateien zu durchsuchen und sie dem Arbeitsbereich hinzuzufügen.",
      step3:
        "Lege hier eine Sammlung an. Ihr Eigentümer kann Bearbeiter ernennen und sie für Personen und Gruppen freigeben.",
    },
    arcana_filesystem: {
      title: "Ein Arcana-Dateisystem verwenden",
      step1: "Jeder Arbeitsbereich enthält bereits eine Arcana-Dateisystem-Quelle, aufgeführt im Reiter Dateien.",
      step2: "Jede Arcana erscheint als Ordner; öffnen Sie einen, um seine Dateien zu durchsuchen.",
    },
    attach_from_workspace: {
      title: "Dateien aus einem Arbeitsbereich anhängen",
      step1: "Öffnen Sie einen Chat und verknüpfen Sie ihn über die Arbeitsbereich-Schaltfläche im Eingabefeld mit einem Arbeitsbereich.",
      step2:
        "Klicken Sie auf „Anhängen“ und wählen Sie „Aus dem Arbeitsbereich“, dann eine Datei aus dem Arbeitsbereichsbaum.",
      step3: "Senden Sie die Nachricht mit der angehängten Datei.",
    },
    agent_recovery: {
      title: "Eine Agent-Sitzung wiederherstellen",
      step1: "Öffnen Sie zuerst einen Agenten in der Seitenleiste und dann seine Werkzeuge im Eingabefeld. Ist der Agent-Server nicht erreichbar, verwenden Exporte den lokalen Cache.",
      step2: "Öffnen Sie den Tab Wiederherstellung, um zu sehen, wie viel Verlauf für diese Sitzung gespeichert ist.",
      step3: "In neuer Sitzung wiederherstellen schreibt den zwischengespeicherten Verlauf in die Anweisungen einer neuen Sitzung. Prüfen und bestätigen Sie zuerst die Größe.",
    },
    remote_agents: {
      title: "Einen Remote-Agenten starten",
      step1: "Wenn der Bereich Agenten nicht sichtbar ist, wählen Sie zuerst Fortgeschritten oder Profi unter Einstellungen → Erfahrungsstufe. Fügen Sie dort mit der +-Schaltfläche einen Agenten hinzu: Wählen Sie den GWDG HPC-Agenten-Dienst und sein HPC-Projekt oder verbinden Sie einen OpenCode-Server.",
      step2: "Agenten erscheinen in der Liste; klicken Sie auf einen, um seinen Chat rechts zu öffnen.",
      step3:
        "Klappen Sie einen Agenten über das Chevron auf, um jeden Arbeitsbereich mit den zugeordneten Sitzungen sowie „Nicht zugeordnete Sitzungen“ zu sehen. Klicken Sie eine Sitzung zum Wechseln an, erstellen Sie mit + eine neue oder öffnen Sie das ...-Menü zum Umbenennen, Zuordnen zu einem Arbeitsbereich oder Schließen.",
    },
    close_group_sessions: {
      title: "Alle Sitzungen einer Gruppe schließen",
      step1:
        "Der erweiterte Modus zeigt den Bereich Agenten; klappen Sie dort einen Agenten auf, um seine Sitzungen nach Arbeitsbereich gruppiert und unter „Nicht zugeordnete Sitzungen“ zu sehen.",
      step2: "Das Papierkorb-Symbol in der Gruppenüberschrift schließt alle Sitzungen dieser Gruppe. Laufende Antworten werden zuerst unterbrochen, und Sie müssen die Aktion in einem Dialog bestätigen, bevor eine Sitzung entfernt wird.",
    },
    session_workspaces: {
      title: "Eine Sitzung zwischen Arbeitsbereichen verschieben",
      step1:
        "Der erweiterte Modus zeigt den Bereich Agenten; klappen Sie dort einen Agenten auf, um seine Sitzungen nach den Arbeitsbereichen gruppiert zu sehen, denen er zugeordnet ist.",
      step2:
        "Ziehen Sie eine Sitzungszeile auf eine andere Arbeitsbereichsgruppe, um sie dorthin zu verschieben. Die Sitzung wird aus dem alten Arbeitsbereich entfernt und dem neuen hinzugefügt; beide Gruppen aktualisieren sich sofort.",
      step3:
        "Ein Arbeitsbereich kann eine Sitzung auch selbst zuordnen: Öffnen Sie sein „…“-Menü und wählen Sie „Agentensitzung zuordnen“, dann eine Sitzung. Die Liste gruppiert die nicht zugeordneten Sitzungen nach Agent.",
    },
    agent_workspace_access: {
      title: "Einem Agenten Zugriff auf Arbeitsbereichsdateien geben",
      step1: "Öffnen Sie einen Agenten in der Seitenleiste (wählen Sie zuerst Fortgeschritten oder Profi unter Einstellungen → Erfahrungsstufe, wenn der Bereich Agenten ausgeblendet ist). Das Fenster links ist sein Dateibrowser.",
      step2: "Öffnen Sie die Arbeitsbereich-Schaltfläche neben dem Eingabefeld und schalten Sie den Arbeitsbereich-Zugriff ein, um den Reverse-Proxy für diesen Agenten bereitzustellen. Verbinden Sie einen Arbeitsbereich, wählen Sie, welchen die Brücke nutzt, erlauben Sie Schreibzugriff, wenn der Agent Dateien ändern darf, und lassen Sie diesen Tab geöffnet, während der Agent arbeitet.",
      step3: "Dasselbe Fenster enthält die MCP-Optionen. „MCP-Werkzeuge“ erlaubt dem Agenten, Ihre konfigurierten MCP-Server über diesen Tab aufzurufen; „Externe MCP-Werkzeuge einbinden“ registriert zusätzlich die Server, die OpenCode selbst erreicht, sodass diese ohne den Tab weiterlaufen, während die übrigen an der Brücke bleiben. Beide Wege gelten nur für die gerade geöffnete Sitzung: Eine andere Sitzung desselben Agenten und jede Sitzung eines anderen Agenten kann sie nicht nutzen.",
    },
    catalog: {
      open: "Tutorials durchsuchen",
      close: "Tutorials ausblenden",
      title: "Tutorials",
      search: "Tutorials durchsuchen",
      empty: "Keine Tutorials gefunden.",
      hide_completed: "Abgeschlossene ausblenden",
      completed_successfully: "Erfolgreich abgeschlossen",
      completed: "Abgeschlossen",
      start: "Starten",
      replay: "Wiederholen",
      steps: "{{count}} Schritte",
    },
    walkthrough_complete: "Durchlauf abgeschlossen",
    dont_show_again: "Nicht mehr anzeigen",
    completed_title: "Tutorial abgeschlossen",
    more_tutorials: "Weitere Tutorials",
    categories: {
      meta_chat: "Den Metachat verwenden",
      prompt: "Eingabe und Chat",
      tools: "Tools und RAG",
      chats: "Chats und Organisation",
      personas: "Personas",
      workspace: "Arbeitsbereiche",
      settings: "Einstellungen",
      other: "Mehr",
    },
    show_me: "Zeigen: {{title}}",
    show_me_short: "Zeigen",
    step: "Schritt {{current}} von {{total}}",
    status_title: "Tutorial-Fortschritt",
    status_waiting: "Warten auf Ihre Aktion",
    status_ready: "Schritt abgeschlossen",
    status_manual: "Weiter, wenn Sie bereit sind",
    status_done: "Tutorial abgeschlossen",
    complete_step: "Schließen Sie diesen Schritt ab, um fortzufahren.",
    next: "Weiter",
    back: "Zurück",
    done: "Fertig",
    close: "Schließen",
    attach_media: {
      title: "Medien an einen Chat anhängen",
      step1: "Klicken Sie auf die Büroklammer im Eingabefeld und wählen Sie eine Bild-, Audio- oder Videodatei.",
      step2:
        "Die Datei erscheint über dem Eingabefeld. Verwenden Sie sie nur, wenn das gewählte Modell diesen Eingabetyp akzeptiert.",
      step3: "Geben Sie eine Nachricht ein und klicken Sie auf Senden.",
    },
    upload_file: {
      title: "Eine Datei an einen Chat anhängen",
      step1:
        "Klicken Sie auf die Büroklammer im Eingabefeld, um die Dateiauswahl zu öffnen.",
      step2:
        "Wählen Sie eine Datei. Sie erscheint über dem Eingabefeld; PDF- und DOCX-Dateien müssen eventuell zuerst verarbeitet werden.",
      step3:
        "Geben Sie Ihre Nachricht ein und klicken Sie auf Senden. Das Modell verwendet die Datei, wenn es diesen Dateityp unterstützt.",
    },
    process_attachment: {
      title: "Einen Anhang verarbeiten",
      step1: "Hängen Sie ein PDF oder DOCX an oder suchen Sie die Anhang-Karte über dem Eingabefeld.",
      step2: "Wählen Sie Im Browser verarbeiten oder Auf dem Server verarbeiten.",
      step3:
        "Warten Sie auf die verarbeitete Markdown-Datei und senden Sie dann Ihre Nachricht.",
    },
    select_model: {
      title: "Ein Modell auswählen",
      step1:
        "Öffnen Sie hier die Modellauswahl, um verfügbare Modelle und ihre Fähigkeiten zu sehen. Auf kleinen Bildschirmen wird die Auswahl im Kopfbereich verwendet.",
    },
    conversation_settings: {
      title: "Unterhaltungseinstellungen ändern",
      step1: "Klicken Sie auf das Einstellungssymbol im Eingabefeld.",
      step2:
        "Passen Sie Erinnerungsmodus, Temperatur, top_p, Denkaufwand oder den System-Prompt für diesen Chat an.",
    },
    data_classification: {
      title: "Die Daten dieses Chats einordnen",
      step1:
        "Nutzen Sie die Steuerung oben im Chat: Vertrauliche Daten halten externes Modell, Websuche und MCP ausgeschaltet, Öffentliche Daten erlauben sie.",
      step2:
        "Ist im vertraulichen Chat das gelbe Dreieck aktiv, klicken Sie neben der Steuerung auf Sichere Einstellungen. Senden bleibt gesperrt, bis der Chat wieder sicher ist.",
    },
    voice_input: {
      title: "Eine Sprachnachricht aufnehmen",
      step1:
        "Klicken Sie auf das Mikrofon. Erlauben Sie den Mikrofonzugriff, wenn der Browser danach fragt.",
      step2:
        "Die Aufnahme wird an den Prompt angehängt. Ergänzen Sie bei Bedarf Text und senden Sie.",
    },
    send_key: {
      title: "Festlegen, wie Nachrichten gesendet werden",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Chat.",
      step3:
        "Stellen Sie Nachricht senden mit auf Eingabe oder Umschalt+Eingabe. Alt+Eingabe fügt immer einen Zeilenumbruch ein.",
    },
    arcana: {
      title: "Arcana für RAG verwenden",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Aktivieren Sie die Tools.",
      step3:
        "Wählen Sie Arcana Tools. Die separate Zeile Arcana ist veraltet: Sie sendet eine einzelne Collection-ID mit der Anfrage.",
      step4:
        "Fügen Sie jede Sammlung, die der Chat lesen soll, hinzu: den Owner im ersten Feld, den Arcana-Namen im zweiten (z. B. alice und papers). Wofür eine Sammlung gedacht ist, bearbeiten Sie auf ihrer eigenen Seite; der Agent listet die Sammlungen mit list_arcanas auf und wählt die passende.",
      step5:
        "Stellen Sie Ihre Frage und nennen Sie einen Tag (z. B. „durchsuche nur die mit finance getaggten Dateien“). Der Agent gibt den Tag an den Dienst weiter, sodass Suche und Dateiliste nur die Dateien mit diesem Tag erfassen. Ohne Tag wird die ganze Sammlung durchsucht.",
    },
    web_search: {
      title: "Websuche verwenden",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Schalten Sie Websuche ein und akzeptieren Sie den Hinweis.",
    },
    image_generation: {
      title: "Bilder erzeugen",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Schalten Sie Bilderzeugung ein und beschreiben Sie das gewünschte Bild.",
    },
    image_modification: {
      title: "Bilder bearbeiten",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Schalten Sie Bildbearbeitung ein und hängen Sie das Bild an oder beschreiben Sie es.",
    },
    browser_storage: {
      title: "Browserspeicher aktivieren",
      step1: "Öffnen Sie Browser & lokale Werkzeuge im Eingabefeld.",
      step2:
        "Wählen Sie Browserspeicher, damit der Assistent Dateien im Browser-Arbeitsbereich dieses Chats lesen und schreiben kann.",
    },
    image_analysis: {
      title: "Bilder analysieren",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2:
        "Schalten Sie Bilder analysieren ein, damit der Assistent Bilddateien mit dem Gemma-Visionsmodell von SAIA analysieren kann.",
    },
    audio_generation: {
      title: "Audio erzeugen",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Schalten Sie Audioerzeugung ein und beschreiben Sie das gewünschte Audio.",
    },
    arcana_tools: {
      title: "Arcana Tools verwenden",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2:
        "Schalten Sie Arcana Tools ein, damit der Assistent Arcana-Sammlungen, ihre Dateien und Indizes sowie Freigaben verwalten kann.",
    },
    arcana_manager: {
      title: "Arcanas verwalten",
      step1:
        "Der Bereich Arcanas listet die Dokumentensammlungen, die Ihnen gehören oder mit Ihnen geteilt wurden. Dateien werden auf dem Server gespeichert und dort indexiert. Sie können jede Datei hochladen; PDFs, Word-, PowerPoint- und Excel-Dateien, HTML, Markdown und Bilder werden zuerst über den Docling-Dienst konvertiert und sind danach ebenfalls durchsuchbar. Ein Format, das Docling nicht lesen kann, wird in seiner Zeile mit dem Grund als fehlgeschlagen markiert.",
      step2:
        "Erstellen Sie mit der +-Schaltfläche eine Sammlung. Sie werden ihr Eigentümer und können sie später teilen.",
      step3:
        "Klicken Sie auf eine Sammlung, um ihre Seite zu öffnen: Dateien hochladen, Tags pro Datei bearbeiten, die Indexierung starten, den Inhalt durchsuchen und die Sammlung teilen. Die Tag-Chips über der Dateiliste filtern sie; klicken Sie einen oder mehrere Tags, um nur die Dateien mit allen diesen Tags zu sehen, und derselbe Filter schränkt eine Suche im Reiter Suchen ein. Der Arcana-Chat daneben kann die Sammlung untersuchen, Fragen aus ihren Dateien beantworten und — nach Ihrer Bestätigung — hochladen, schreiben, löschen, indexieren und Tags setzen. Dieser Chat wird nicht in Ihrer Chatliste gespeichert.",
      step4:
        "Klicken Sie auf eine Datei, um sie im rechten Vorschau-Panel zu öffnen: Ein PDF oder Bild behält seine Originalbytes, eine Textdatei wird als Text angezeigt. Neben der Download-Schaltfläche öffnet Markdown bearbeiten den indexierten Text in diesem Panel. Beim Speichern bleibt die hochgeladene Datei erhalten — ein PDF oder Word-Dokument wird nicht ersetzt — und die Indexeinträge werden neu aufgebaut, sodass die Suche den neuen statt des alten Textes liefert.",
    },
    arcana_share: {
      title: "Eine Arcana teilen",
      step1:
        "Öffnen Sie eine Arcana, die Ihnen gehört. Bei Sammlungen, die mit Ihnen geteilt wurden, stehen der Eigentümer und Ihre Rolle unter dem Namen in der Seitenleiste.",
      step2:
        "Der Reiter Teilen listet alle Personen, die diese Arcana öffnen können, mit ihrer Rolle auf.",
      step3:
        "Eigentümer fügen eine Person über Benutzername oder E-Mail-Adresse hinzu und wählen Darf bearbeiten oder Nur lesen. Nur der Eigentümer kann Personen hinzufügen oder entfernen.",
      step4:
        "Schalten Sie Öffentlich lesbar ein, damit alle angemeldeten SAIA-Nutzerinnen und -Nutzer diese Arcana lesen und durchsuchen können. Erst dann erscheint der Chat-Link: Er öffnet einen neuen Chat, dessen Arcana-Tools diese Arcana bereits durchsuchen und daraus lesen. Unter GWDG-Werkzeuge → Arcana-Tools sehen Sie, mit welchen Sammlungen der Chat verbunden ist, und können die Verbindung dort prüfen oder entfernen.",
    },
    diagram_renderers: {
      title: "Diagramme aus Codeblöcken rendern",
      step1: "Fragen Sie nach einem Codeblock: ```dot für Graphviz, ```vega-lite für Vega-Lite oder ```chart für eine Chart.js-JSON-Konfiguration.",
      step2: "Senden Sie die Nachricht. Der Block wird lokal als SVG oder Canvas-Diagramm gerendert.",
    },
    mcp_server: {
      title: "Einen MCP-Server verbinden",
      step1: "Fügen Sie einen MCP-Server im Bereich MCP-Server der Seitenleiste hinzu (wählen Sie zuerst Fortgeschritten oder Profi unter Einstellungen → Erfahrungsstufe, wenn er ausgeblendet ist).",
      catalog:
        "Der öffentliche Katalog listet externe Server für Forschung, Lehre und Entwicklung mit einer kurzen Beschreibung und dem nötigen Konto beziehungsweise Key. Server ohne Konto werden mit einem Klick hinzugefügt; bei Servern mit Key den Eintrag wählen, den Key einfügen und speichern. OAuth-Server öffnen ihre Anmeldeseite in einem Pop-up. Diese Server werden von Dritten betrieben – fügen Sie nur solche hinzu, denen Sie vertrauen.",
      oauth:
        "Bei einem Server mit OAuth schalten Sie hier die OAuth-Anmeldung ein, statt einen Authorization-Header einzufügen. Speichern legt den Server an und öffnet die Login-Seite des Servers in einem Pop-up; die Tokens bleiben unverschlüsselt in diesem Browser und lassen sich über „Abmelden“ entfernen.",
      manual_tab:
        "Der Reiter „Manueller Server“ ist für eine eigene Server-URL und die lokale Suche. Der öffentliche Reiter bleibt die Standardansicht.",
      scan: "Oder lassen Sie die App nach lokalen Servern suchen: „Suchen“ prüft auf diesem Rechner alle Ports über 5000 auf einen /mcp-Endpunkt und fügt die Funde hinzu.",
      step2: "Geben Sie die Server-URL ein und testen Sie die Verbindung.",
      details:
        "Doppelklicken Sie auf einen konfigurierten Server oder wählen Sie in seinem Optionsmenü „Details“, um Name, Version, Protokollversion, Fähigkeiten und Werkzeuge zu sehen, die er meldet.",
      step3: "Öffnen Sie GWDG Tools im Chat, schalten Sie MCP-Server ein und wählen Sie den konfigurierten Server.",
      policy:
        "Markieren Sie in den Einstellungen eines Servers ihn als vertrauenswürdig, um seine Werkzeuge ohne Bestätigung auszuführen, oder laden Sie die Werkzeuge, um Bestätigungen pro Werkzeug einzustellen. Wählen Sie unter Einstellungen → Erfahrungsstufe, ob Chat-Turns Werkzeuge Ihrer MCP-Server aufrufen dürfen: Fragen (Standard, jeder Aufruf wird bestätigt), Immer oder Nie. Dies betrifft nur Ihre MCP-Server; die eigenen Datei-, Arbeitsbereichs- und Agentenwerkzeuge von Chat AI bleiben verfügbar.",
    },
    tools_overview: {
      title: "GWDG Tools verwenden",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2:
        "Jedes Werkzeug ist eine eigene Zeile mit eigenem Schalter. Wählen Sie das passende; der Browser-Agent zeigt seinen Agentenmodus-Schalter über der Liste, eine Installation ohne ihn zeigt dort einen Hauptschalter.",
    },
    search_chats: {
      title: "Chats durchsuchen",
      step1: "Klicken Sie in der Seitenleiste auf Suchen.",
      step2: "Geben Sie einen Teil eines Chat-Titels ein, um zu filtern.",
    },
    manage_topics: {
      title: "Chats mit Themen organisieren",
      step1: "Klicken Sie in der Seitenleiste auf Thema erstellen.",
      step2: "Benennen Sie das Thema und wählen Sie Symbol und Farbe.",
      step3:
        "Ziehen Sie Chats in Themen oder verschieben Sie sie über das Chat-Menü.",
      step4:
        "Nutzen Sie die Schaltfläche neben „Thema erstellen“, um alle Themen auf einmal ein- oder auszuklappen.",
    },
    attach_chat_to_workspace: {
      title: "Chat mit einem Arbeitsbereich verknüpfen",
      step1:
        "Ziehen Sie einen Chat aus der Seitenleiste auf eine Zeile eines Arbeitsbereichs, um ihn zu verknüpfen.",
      step2:
        "Der verknüpfte Chat erscheint unter dem Arbeitsbereich. Seine Dateien sind dort ebenfalls verfügbar.",
      step3:
        "Ziehen Sie den Chat aus dem Arbeitsbereich auf ein Thema, um die Verknüpfung wieder zu lösen.",
    },
    sort_organize: {
      title: "Smart Sort",
      step1: "Klicken Sie in der Kopfzeile der Seitenleiste auf „Smart Sort“.",
      step2:
        "Prüfen Sie die vorgeschlagenen Themen, Titel und Löschungen. Änderungen werden erst beim Anwenden übernommen.",
      step3:
        "Wählen Sie die gewünschten Vorschläge aus und klicken Sie auf „Änderungen anwenden“.",
    },
    sort_group_chats: {
      title: "Chats sortieren und gruppieren",
      step1: "Öffnen Sie das Sortiermenü in der Seitenleiste.",
      step2:
        "Wählen Sie die Gruppierung nach Thema, Datum, Erstellungsdatum oder Browserspeichergröße.",
    },
    pin_chat: {
      title: "Einen Chat anheften",
      step1: "Öffnen Sie das Chat-Menü eines Chats in der Seitenleiste.",
      step2:
        "Wählen Sie „Chat anheften“. Angeheftete Chats bleiben unabhängig von der Gruppierung in einem eigenen Bereich oben.",
    },
    pin_topic: {
      title: "Ein Thema anheften",
      step1: "Öffnen Sie das Optionenmenü eines Themas in der Seitenleiste.",
      step2:
        "Wählen Sie „Thema anheften“. Angeheftete Themen bleiben unabhängig von der Gruppierung im Bereich „Angeheftet“ oben.",
    },
    pin_workspace: {
      title: "Einen Arbeitsbereich anheften",
      step1: "Öffnen Sie das Optionenmenü eines Arbeitsbereichs in der Seitenleiste.",
      step2:
        "Wählen Sie „Arbeitsbereich anheften“. Er wird zusätzlich im angehefteten Bereich oben über den Chats angezeigt und bleibt in der Arbeitsbereichsliste.",
      step3:
        "Klicken Sie im angehefteten Bereich erneut auf die Nadel, um den Arbeitsbereich nicht mehr anzuheften.",
    },
    pin_agent: {
      title: "Einen Agenten anheften",
      step1: "Öffnen Sie das Optionenmenü eines Agenten in der Seitenleiste (wählen Sie zuerst Fortgeschritten oder Profi unter Einstellungen → Erfahrungsstufe, wenn der Bereich Agenten ausgeblendet ist).",
      step2:
        "Wählen Sie „Agenten anheften“. Er wird zusätzlich im angehefteten Bereich oben über den Chats angezeigt und bleibt in der Agentenliste.",
    },
    close_chat: {
      title: "Einen Chat schließen",
      step1:
        "Verwenden Sie die Schließen-Schaltfläche oben rechts. Sie entfernt den Chat aus Ihren Unterhaltungen; im Metachat wird stattdessen die Unterhaltung geleert.",
    },
    export_conversation: {
      title: "Einen Chat exportieren",
      step1: "Öffnen Sie das Chat-Menü in der Seitenleiste.",
      step2: "Wählen Sie Exportieren und legen Sie die Optionen fest.",
    },
    import_conversation: {
      title: "Einen Chat importieren",
      step1:
        "Klicken Sie in der Seitenleiste auf Importieren und wählen Sie eine JSON-Chatdatei. Alternativ können Sie im Tab Daten importieren.",
    },
    chat_with_persona: {
      title: "Mit Persona chatten",
      step1:
        "Klicken Sie in der Seitenleiste auf „Mit Persona chatten“, um die Persona-Bibliothek zu öffnen.",
      step2:
        "Wählen Sie links eine Kategorie oder nutzen Sie den Schnellimport, um direkt zu starten.",
      step3:
        "Klicken Sie auf eine Persona, um einen neuen Chat mit Titel, Modell und Systemprompt zu starten.",
    },
    courses_sidebar: {
      title: "Deine Kurse in der Seitenleiste",
      step1:
        "Der Bereich „Kurse“ listet deine abonnierten Kurse. Klicke auf einen Kurs, um seine Seite mit den Ansichten „Lernen“ und „Prüfen“ zu öffnen.",
      step2:
        "Klicke neben dem Bereichstitel auf +, um einen weiteren Kurs aus der Persona-Bibliothek zu abonnieren. Das Zeilenmenü öffnet den Kurs ebenfalls und beendet das Abo.",
    },
    course_view: {
      title: "Einen Kurs öffnen",
      step1:
        "Klicken Sie in der Seitenleiste auf „Mit Persona chatten“, um die Persona-Bibliothek zu öffnen.",
      step2:
        "Wählen Sie links den Ordner „Courses“ (Kurse).",
      step3:
        "Klicken Sie auf eine Kurs-Persona. Die Kursseite öffnet sich in der Ansicht, die zur Rolle des Kontos passt.",
      step4:
        "Öffnen Sie den Reiter „Kursmaterial“, um die Dateien der mit dem Kurs verlinkten Arcanas mit ihren Tags zu sehen. Öffnen Sie eine Sammlung, um eine Datei zu lesen oder herunterzuladen.",
      step5:
        "Öffnen Sie den Reiter „Skillbaum“, um zu sehen, welche Skills aufeinander aufbauen. Wählen Sie einen Skill, um seine Voraussetzungen und abhängigen Skills hervorzuheben.",
    },
    course_meta_chat: {
      title: "Über alle Kurse planen",
      step1:
        "Öffnen Sie „Kurs-Meta“ im Seitenleisten-Bereich „Kurse“. Der Chat beantwortet Fragen über alle abonnierten Kurse.",
      step2:
        "Nutzen Sie den Planer für Prüfungen, Fristen und nächste Schritte; dieselbe Liste erscheint im Chat.",
      step3:
        "Bitten Sie den Chat, eine Prüfung oder einen nächsten Schritt einzutragen. Er speichert den Eintrag in diesem Browser und bestätigt Kurs und Datum.",
    },
    course_learning_path: {
      title: "Dem Lernpfad folgen",
      step1:
        "Öffnen Sie den Reiter „Lernpfad“. Er empfiehlt, was als Nächstes zu lernen ist: ein neuer Skill, dessen Voraussetzungen bereit sind, ein fälliger oder schwacher Skill zum Festigen oder ein Skill, den Sie selbst wählen.",
      step2:
        "Nutzen Sie eine Karte, um die Lernseite zu starten, den Skill zu üben, Details und Material zu öffnen oder den Kurs-Tutor zu fragen.",
      step3:
        "Öffnen Sie „Üben“ für eine kurze adaptive Session: fünf Fragen aus Ihrem Profil, am Ende mit einer Zusammenfassung.",
      step4:
        "Öffnen Sie das Fehlernotizbuch, um falsche Antworten aus diesem Browser zu wiederholen; eine richtige Wiederholung entfernt die Frage.",
    },
    course_analytics: {
      title: "Die Kursauswertung lesen",
      step1:
        "Öffnen Sie in der Lehrendenansicht den Reiter „Auswertung“. Er zeigt Teilnahme, Niveauverteilung, Niveaus je Skill und Fragenqualität.",
      step2:
        "Filtern Sie die Fragen nach Qualität oder Kompetenz, öffnen Sie eine Frage mit Antworten und Erklärung und springen Sie in die Übung für diesen Skill.",
    },
    course_quiz_chat: {
      title: "Im Kurs-Chat üben",
      step1:
        "Öffnen Sie zuerst einen Kurs-Chat (siehe Tutorial „Einen Kurs öffnen“) und klicken Sie dann im Banner auf „Nach einer Quizfrage fragen“. Der Tutor antwortet mit einer interaktiven Quizfrage, die Sie direkt hier beantworten können.",
      step2:
        "Klicken Sie im Banner auf „Lernseite anzeigen“. Der Tutor bettet eine Lernseite des Kurses direkt in seine Antwort ein, wo Sie sie lesen und bedienen können.",
    },
    share_conversation: {
      title: "Unterhaltungseinstellungen teilen",
      step1: "Öffnen Sie die Unterhaltungseinstellungen.",
      step2: "Klicken Sie auf Teilen, um einen Link mit diesen Einstellungen zu kopieren.",
    },
    fork_conversation: {
      title: "Eine Unterhaltung abzweigen",
      step1:
        "Verwenden Sie Abzweigen an einer Assistenten-Nachricht, um von dort in einem neuen Chat fortzufahren.",
    },
    summarize_conversation: {
      title: "Einen Chat zusammenfassen",
      step1: "Öffnen Sie das Chat-Menü in der Seitenleiste.",
      step2: "Wählen Sie Zusammenfassen. Eine neue Unterhaltung mit der Zusammenfassung wird erstellt.",
    },
    settings_overview: {
      title: "Einstellungen ändern",
      step1: "Öffnen Sie Ihre Benutzereinstellungen über das Profil oder die Seitenleiste.",
      step2: "Wählen Sie den Tab Chat. Nutzung, Erfahrungsstufe und Erinnerungen enthalten die weiteren Einstellungen; Daten und Verschlüsselung erscheinen ab Fortgeschritten.",
      step3: "Ändern Sie eine Einstellung wie Dokumentkonvertierung. Änderungen werden automatisch gespeichert.",
      step4: "Darstellungsmodule und die Denkprozess-Anzeige finden Sie im Tab Chat.",
    },
    settings_search: {
      title: "Einstellung finden",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2:
        "Tippen Sie in das Suchfeld über den Tabs, um eine Option nach Name oder Beschreibung zu finden, und wählen Sie ein Ergebnis, um dorthin zu springen.",
    },
    institution: {
      title: "Sehen, was Ihre Einrichtung einschränkt",
      step1: "Öffnen Sie Ihre Benutzereinstellungen über das Profil oder die Seitenleiste.",
      step2: "Wählen Sie den Tab Profil.",
      step3: "Öffnen Sie den Tab Einrichtung neben Benutzer.",
      step4:
        "Der Abschnitt Einrichtung nennt den Anbieter dieser Installation und jede hier geltende Einschränkung, etwa ein festes Modell, deaktivierte Funktionen und blockierte externe Kommunikation, mit Kontakt und Links.",
    },
    memories: {
      title: "Erinnerungen verwalten",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2:
        "Verwalten Sie im Tab Erinnerungen gespeicherte Erinnerungen und den Erinnerungsmodus.",
    },
    chat_preferences: {
      title: "Chat-Einstellungen öffnen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2:
        "Wählen Sie den Tab Chat, um Standardmodell, Sendetaste, Zusammenfassungen, Zeitstempel, Dokumentkonvertierung und Darstellung zu ändern.",
    },
    advanced_mode: {
      title: "Erfahrungsstufe wählen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Erfahrungsstufe.",
      step3:
        "Wählen Sie Einfach, Fortgeschritten oder Profi. Fortgeschritten zeigt Arbeitsbereiche, Darstellung, Verschlüsselung sowie Arcanas und MCP-Server schreibgeschützt; Profi ergänzt Agenten, die Bearbeitungsschalter, den Agentenmodus und die Temperatur.",
    },
    e2ee: {
      title: "Ein Modell Ende-zu-Ende verschlüsseln",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Verschlüsselung.",
      step3:
        "Importieren Sie den Public Key des Modells: einfügen, .pub-Datei wählen, aus einer URL laden, ein Schlüsselverzeichnis importieren oder einen lokalen Ordner wählen und alle .pub-Dateien darin einlesen.",
      step_published:
        "Oder laden Sie die vom Deployment veröffentlichten Schlüssel: Die Basis-URL ist aus der Konfiguration vorbelegt, und „Schlüssel für alle Modelle laden“ importiert und prüft jede veröffentlichte .pub-Datei.",
      step4:
        "Geben Sie beim Hinzufügen die Modelle an, für die der Schlüssel gilt. Sie zeigen dann ein grünes Schloss, und jede Anfrage darüber wird in diesem Browser verschlüsselt.",
      step_test:
        "Testen Sie einen Schlüssel erneut gegen die Modelle, denen er zugeordnet ist. Ein Schlüssel, der die versiegelte Testanfrage beantwortet, wird grün markiert; ein ungetesteter oder fehlgeschlagener nicht.",
    },
    message_timestamps: {
      title: "Zeitstempel für Nachrichten anzeigen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Chat.",
      step3:
        "Aktivieren Sie im Abschnitt Nachrichten die Option Zeitstempel für Nachrichten anzeigen, um zu sehen, wann jede Nachricht gesendet wurde.",
    },
    rendering: {
      title: "Darstellung konfigurieren",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Chat.",
      step3:
        "Aktivieren Sie die Typst- oder LaTeX-Darstellung. Auch HTML-Darstellung und externe Verweise werden hier konfiguriert.",
    },
    reasoning_streaming: {
      title: "Denkprozess verfolgen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Erfahrungsstufe.",
      step3:
        "Die Option ist standardmäßig aktiviert. Lassen Sie sie an, um während des Denkens einen bewegten Punkt zu sehen. Klicken Sie auf die Kopfzeile, um den Denkprozess während des Streamings zu öffnen, oder schalten Sie die Option aus, wenn sich die Box automatisch öffnen soll.",
    },
    document_conversion: {
      title: "Dokumentkonvertierung wählen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Chat.",
      step3: "Wählen Sie Nur Server, Nur Browser oder Nach Wahl.",
    },
    data_management: {
      title: "Ihre Daten verwalten",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Daten.",
      step3:
        "Exportieren Sie lokale Daten oder löschen Sie Chats, Erinnerungen, Einstellungen und Anhänge.",
    },
    sync_setup: {
      title: "Verschlüsselte Serversynchronisierung",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Daten.",
      subtab: "Öffnen Sie den Bereich Serversynchronisierung.",
      step3:
        "Die verschlüsselte Serversynchronisierung hält Einstellungen, Unterhaltungen, Workspaces und Agenten auf Ihren Geräten aktuell. Alles wird in diesem Browser verschlüsselt, bevor es hochgeladen wird, und die Passphrase wird nie gespeichert.",
      step4:
        "Schalten Sie die Serversynchronisierung ein und erstellen Sie sie mit einer Passphrase, die Sie sich merken können, oder entsperren Sie die Kopie, die ein anderes Gerät bereits für dieses Konto erstellt hat. Sobald sie offen ist, können Sie auf diesem Gerät einen Passkey hinzufügen, damit nach einem Neuladen nicht erneut nach der Passphrase gefragt wird.",
    },
    backup_create: {
      title: "Verschlüsselte Sicherung erstellen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Daten.",
      subtab: "Öffnen Sie den Bereich Verschlüsselte Sicherung.",
      step3:
        "Unter Verschlüsselte Sicherung enthält eine Datei alle Chats, Themen, Einstellungen, Workspaces und Agenten. Sie wird in diesem Browser verschlüsselt und mit Datum und Uhrzeit versehen.",
      step4:
        "Erstellen Sie sie mit einer Passphrase, die Sie sich merken können. Dieselbe Passphrase stellt die Datei später wieder her; passende Einträge werden überschrieben, nichts wird gelöscht.",
    },
    backup_restore: {
      title: "Verschlüsselte Sicherung wiederherstellen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Tab Daten.",
      subtab: "Öffnen Sie den Bereich Verschlüsselte Sicherung.",
      step3:
        "Wählen Sie die Sicherungsdatei und geben Sie die Passphrase ein, mit der sie erstellt wurde. Bestätigen Sie das Überschreiben, und stellen Sie dann wieder her: Einträge mit derselben ID werden ersetzt, neue hinzugefügt, nichts wird gelöscht.",
    },
    language_picker: {
      title: "Sprache wechseln",
      step1:
        "Öffnen Sie das Sprachmenü in der Fußzeile. Englisch und Deutsch stellen die Oberfläche sofort um; Automatisch folgt wieder der Browsersprache.",
    },
    pwa_install: {
      title: "App installieren",
      step1:
        "Öffnen Sie mit der Installieren-Schaltfläche in der Fußzeile den Installationsdialog Ihres Browsers. Die App startet danach in einem eigenen Fenster ohne Adressleiste.",
    },
    bug_report: {
      title: "Problem melden",
      step1:
        "Öffnen Sie die Fehlermeldung in der Fußzeile: Typ wählen, das Problem beschreiben und bei Bedarf einen Screenshot anhängen.",
    },
    dark_mode: {
      title: "Design wechseln",
      step1:
        "Verwenden Sie den Design-Schalter in der Fußzeile, um zwischen hellem und dunklem Modus zu wechseln.",
    },
    brand_consent: {
      title: "Einwilligungen prüfen",
      step1: "Öffnen Sie Ihre Benutzereinstellungen.",
      step2: "Wählen Sie den Reiter Datenschutz und dort den Bereich Einwilligungen.",
      step3:
        "Ändern Sie hier die freiwilligen Einwilligungen; die Links zu Nutzungsbedingungen und Datenschutz stehen unter den Schaltern.",
    },
    feedback: {
      title: "Feedback senden",
      step1:
        "Bewerten Sie eine Antwort mit den Feedback-Schaltflächen unter einer Assistenten-Nachricht. Ein geänderter Chat wird bei aktivierten Chatverläufen zusätzlich zur Auswertung an den Feedback-Dienst gesendet; verlangt der Betrieb eine Einwilligung zur Chat-Auswertung, erteilen Sie sie zuerst unter Datenschutz → Einwilligungen.",
      step2:
        "Unter Profil → Feedback können Sie Antwort-Bewertungen und Chatverläufe ein- oder ausschalten. Chatverläufe werden als nur die neuen Nachrichten gesendet, die der Feedback-Dienst an den bereits gespeicherten Chat anhängt; ausgeschaltet übertragen Bewertungen keinen Chattext, nur den Daumenwert und Ihren Kommentar.",
      step3:
        "Derselbe Bereich listet alles, was dieses Konto gesendet hat, und löscht es wieder.",
    },
    speech_output: {
      title: "Antworten vorlesen lassen",
      step1:
        "Klicken Sie auf das Lautsprecher-Symbol unter einer Assistenten-Nachricht, wenn das Sprachmodul aktiviert ist.",
    },
    meta_chat_catalogs: {
      title: "Tutorials und Einstellungen im Metachat finden",
      step1: "Durchsuchen Sie alle verfügbaren Tutorials und wiederholen Sie abgeschlossene.",
      step2: "Durchsuchen Sie vollständige Abläufe, die mehrere Funktionen kombinieren. Der Metachat kann beide Optionen auch für Sie starten.",
      step3: "Sie können mich auch bitten, ein Tutorial zu finden oder eine Persona zu empfehlen. Zum Beispiel: „Finde ein Tutorial zum Hochladen einer Datei.“",
      step4: "Fragen Sie nach Einstellungen oder lassen Sie sich zu einem Chat, einer Nachricht, einem Thema oder einer Einstellung führen. Ich kann auch nach Entscheidungen und Aufgaben in Ihren Chats suchen.",
    },
    meta_chat_actions: {
      title: "Chats mit dem Metachat umbenennen und organisieren",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2:
        "Bitten Sie ihn, einen Chat umzubenennen oder in ein anderes Thema zu verschieben. Zum Beispiel: „Benenne ‚Preisdiskussion‘ in ‚Preisstrategie‘ um.“",
      step3:
        "Prüfen Sie die vorgeschlagenen Änderungen und klicken Sie auf „Änderungen übernehmen“. Erst dann werden sie angewendet.",
    },
    meta_chat_search: {
      title: "Nachrichteninhalte mit dem Metachat durchsuchen",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2:
        "Bitten Sie ihn, etwas in Ihren Chats zu finden, zum Beispiel: „Finde, wo wir das Preismodell entschieden haben“ oder „Welche Aufgaben gibt es?“",
      step3:
        "Klicken Sie auf eine zitierte Nachricht, um zur genauen Nachricht zu springen und sie hervorzuheben.",
    },
    meta_chat_pins: {
      title: "Chats, Themen, Arbeitsbereiche und Agenten mit dem Metachat anheften",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2:
        "Bitten Sie ihn, einen Chat, ein Thema, einen Arbeitsbereich oder einen Agenten anzuheften oder nicht mehr anzuheften, zum Beispiel: „Hefte den Chat Preisdiskussion an“ oder „Hefte das Thema Forschung nicht mehr an“.",
      step3:
        "Prüfen Sie die vorgeschlagene Änderung und klicken Sie auf „Änderungen übernehmen“. Erst dann wird sie angewendet.",
    },
    meta_chat_navigation: {
      title: "Navigieren und suchen mit dem Metachat",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2:
        "Bitten Sie ihn, Sie irgendwohin zu führen, zum Beispiel: „Bring mich zu den Chat-Einstellungen“ oder „Öffne den Chat über die Preise“.",
      step3:
        "Bitten Sie ihn, Ihre Chats zu durchsuchen, zum Beispiel: „Finde, wo wir das Preismodell entschieden haben“ oder „Welche Aufgaben gibt es?“. Klicken Sie auf eine zitierte Nachricht, um dorthin zu springen.",
    },
    meta_chat_agents: {
      title: "Agenten über den Metachat bedienen",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2: "Fragen Sie nach Agentenstatus oder Verlauf, zum Beispiel: „Prüfe alle Agenten und zeige neue Dateien.“",
      step3: "Lassen Sie eine Datei abrufen, zum Beispiel: „Zeige random.png vom Research-Agenten“, oder prüfen Sie einen Prompt-/Unterbrechungsvorschlag vor dem Annehmen.",
    },
    meta_chat_workspaces: {
      title: "Arbeitsbereiche über den Metachat verknüpfen",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2: "Fragen Sie nach Arbeitsbereichen und lassen Sie einen verknüpfen, zum Beispiel: „Verknüpfe den Arbeitsbereich Research mit Agent 1.“",
      step3: "Prüfen Sie den Vorschlag und klicken Sie auf Änderungen übernehmen.",
    },
    meta_chat_changes: {
      title: "Das Panel „Was ist neu“ nutzen",
      step1:
        "Öffnen Sie den Meta-Chat über das KI-Symbol in der Seitenleiste. Das Panel „Was ist neu“ liegt neben dem Gespräch.",
      step2:
        "Fahren Sie mit der Maus über das Info-Symbol neben „Was ist neu“, um zu lesen, was das Panel meldet: Chats, Themen, Erinnerungen, Agenten, Sitzungen und Dateien, die sich seit der letzten Prüfung geändert haben.",
      step3:
        "Klicken Sie auf „Jetzt prüfen“, um den Bericht zu aktualisieren. Der Zeitstempel darunter zeigt Datum und Uhrzeit der letzten Prüfung, und die Links im Bericht öffnen den geänderten Chat, die Sitzung oder die Datei.",
    },
    meta_chat_digest: {
      title: "Eine Was-ist-neu-Übersicht erhalten",
      step1: "Öffnen Sie den Metachat über das KI-Symbol in der Seitenleiste.",
      step2: "Das Banner zeigt, wann zuletzt geprüft wurde. Es wird nach jeder Was-ist-neu-Antwort aktualisiert.",
      step3: "Fragen Sie „Was gibt es Neues?“, um geänderte Chats, neue Themen und Erinnerungen, den Agentenstatus über alle Sitzungen und Subagenten, neue oder geänderte Sitzungen und neue Agentendateien zu sehen.",
    },
    meta_chat_mcp: {
      title: "MCP-Server über den Metachat verwalten",
      step1: "Öffnen Sie den Bereich MCP-Server in der Seitenleiste (wählen Sie zuerst Fortgeschritten oder Profi unter Einstellungen → Erfahrungsstufe, wenn er ausgeblendet ist) oder fügen Sie dort einen Server hinzu.",
      step2: "Kehren Sie über das KI-Symbol zum Metachat zurück.",
      step3: "Lassen Sie Server testen, Werkzeuge auflisten oder Server hinzufügen/aktualisieren/entfernen. Änderungen an der Seitenleiste erfordern eine Bestätigung.",
    },
    meta_chat_usage: {
      title: "Den Metachat verwenden",
      step1:
        "Klicken Sie auf das KI-Symbol in der Seitenleiste, um den Metachat zu öffnen. Fragen Sie nach Funktionen oder wo ein Chat ist.",
    },
  },
  use_cases: {
    common: {
      start_new_chat: "Starten Sie für diesen Ablauf einen neuen Chat.",
    },
    catalog: {
      open: "Anwendungsfälle durchsuchen",
      close: "Anwendungsfälle ausblenden",
      search: "Anwendungsfälle durchsuchen",
      hide_completed: "Abgeschlossene ausblenden",
      completed_successfully: "Erfolgreich abgeschlossen",
      empty: "Keine Anwendungsfälle gefunden.",
      walk_through_again: "Noch einmal Schritt für Schritt zeigen",
      start_walkthrough: "Schritt für Schritt zeigen",
      show_tutorial: "Tutorial zeigen",
    },
    categories: {
      research: "Recherche",
      organize: "Organisieren",
      create: "Erstellen",
      workflows: "Arbeitsabläufe",
    },
    analyze_paper: {
      title: "Ein wissenschaftliches Paper analysieren",
      description: "Laden Sie ein PDF hoch, verarbeiten Sie es und stellen Sie dann Fragen zum Inhalt.",
      step1: "Hängen Sie das Paper über die Büroklammer an.",
      step2: "Verarbeiten Sie das PDF im Browser oder auf dem Server.",
      step3: "Fragen Sie: „What are the references?“",
      step4: "Fragen Sie: „Summarize the methodology and main findings.“",
    },
    web_research: {
      title: "Aktuelle Informationen recherchieren",
      description: "Aktivieren Sie die Websuche und stellen Sie eine Frage, die aktuelle Quellen benötigt.",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Aktivieren Sie die Tools und wählen Sie die Websuche.",
      step3: "Fragen Sie nach einer aktuellen Entwicklung und erwähnen Sie, dass Sie aktuelle Quellen benötigen.",
      step4: "Folgen Sie den zitierten Quellen und stellen Sie Rückfragen.",
    },
    rag_documents: {
      title: "Fragen aus eigenen Dokumenten beantworten",
      description: "Verwenden Sie Arcana (RAG), um aus einer eigenen Dokumentensammlung zu antworten.",
      step1: "Öffnen Sie GWDG Tools im Eingabefeld.",
      step2: "Aktivieren Sie die Tools und wählen Sie Arcana Tools.",
      step3: "Fügen Sie eine Sammlung hinzu: den Owner im ersten Feld, den Arcana-Namen im zweiten.",
      step4: "Fragen Sie: „Was sagt unsere interne Richtlinie dazu?“",
      step5: "Fragen Sie: „Welches Dokument belegt diese Antwort?“",
      step6:
        "Schränken Sie mit einem Tag ein: „Durchsuche nur die mit finance getaggten Dateien und nenne mir das Budget.“ Der Agent gibt den Tag an den Dienst weiter, statt die ganze Sammlung zu durchsuchen.",
    },
    organize_topics: {
      title: "Chats nach Projekt organisieren",
      description: "Erstellen Sie Themen und gruppieren Sie zusammengehörige Chats.",
      step1: "Erstellen Sie ein Thema wie „Abschlussarbeit“ oder „Kundenprojekt“.",
      step2: "Ziehen Sie passende Chats in das Thema oder gruppieren Sie die Seitenleiste nach Thema.",
    },
    find_chat: {
      title: "Einen alten Chat finden",
      description: "Durchsuchen Sie Chat-Titel oder fragen Sie den Metachat, wo eine Unterhaltung ist.",
      step1: "Suchen Sie in der Seitenleiste nach einem Teil des Titels.",
      step2: "Oder fragen Sie: „Wo ist mein Chat über die Paper-Analyse?“",
    },
    summarize_chat: {
      title: "Einen langen Chat in Notizen verwandeln",
      description: "Erstellen Sie eine neue Unterhaltung mit einer Zusammenfassung einer langen Unterhaltung für Ihre Notizen.",
      step1: "Öffnen Sie das Chat-Menü in der Seitenleiste.",
      step2: "Wählen Sie Zusammenfassen und prüfen Sie das Ergebnis.",
      step3: "Exportieren Sie den Chat, wenn Sie eine Datei für Ihre Notizen benötigen.",
    },
    generate_image: {
      title: "Ein Bild für eine Folie erstellen",
      description: "Aktivieren Sie die Bilderzeugung und beschreiben Sie das gewünschte Bild.",
      step1: "Öffnen Sie Tools und aktivieren Sie die Bilderzeugung.",
      step2: "Fragen Sie: „Erstelle ein klares Diagramm eines dreistufigen Forschungsablaufs.“",
      step3: "Verfeinern Sie den Prompt, bis das Bild zur Folie passt.",
    },
    share_setup: {
      title: "Eine wiederverwendbare Einrichtung teilen",
      description: "Teilen Sie System-Prompt, Modell und Einstellungen als Link.",
      step1: "Öffnen Sie die Unterhaltungseinstellungen und wählen Sie Teilen.",
      step2: "Senden Sie den kopierten Link an eine Person, die dieselbe Einrichtung braucht.",
    },
    compare_models: {
      title: "Zwei Modelle vergleichen",
      description: "Zweigen Sie eine Unterhaltung ab, wechseln Sie das Modell und stellen Sie dieselbe Frage.",
      step1: "Zweigen Sie die Unterhaltung an der gewünschten Nachricht ab.",
      step2: "Wählen Sie ein anderes Modell.",
      step3: "Senden Sie denselben Prompt und vergleichen Sie die Antworten.",
    },
    local_conversion: {
      title: "Dokumentkonvertierung lokal halten",
      description: "Konvertieren Sie PDFs und DOCX-Dateien im Browser statt auf dem Server.",
      step1: "Öffnen Sie die Chat-Einstellungen in den Benutzereinstellungen.",
      step2: "Wählen Sie Nur Browser unter Dokumentkonvertierung.",
      step3: "Hängen Sie ein PDF oder DOCX an.",
      step4: "Verarbeiten Sie die Datei über die Anhang-Karte.",
    },
    memories: {
      title: "Einstellungen chatübergreifend merken",
      description: "Speichern Sie Kontext und Vorlieben in Erinnerungen, damit spätere Chats sie abrufen können.",
      step1: "Öffnen Sie die Benutzereinstellungen und fügen Sie eine Erinnerung hinzu.",
      step2: "Aktivieren Sie Abrufen oder Lernen für die passenden Unterhaltungen.",
      step3: "Fragen Sie: „Was erinnerst du dich über meine Vorlieben?“",
    },
    read_aloud: {
      title: "Eine Antwort anhören",
      description: "Lassen Sie eine Assistentenantwort über die Sprachschaltfläche vorlesen.",
      step1: "Klicken Sie auf das Lautsprecher-Symbol unter einer Assistenten-Nachricht.",
      step2: "Beenden Sie die Wiedergabe jederzeit mit der Stopp-Schaltfläche.",
    },
    backup_migration: {
      title: "Chats auf ein neues Gerät übertragen",
      description:
        "Nehmen Sie Chats, Themen, Einstellungen, Workspaces und Agenten mit einer verschlüsselten Sicherungsdatei in einen anderen Browser mit.",
      step1:
        "Erstellen Sie die Sicherung unter Verschlüsselte Sicherung mit einer Passphrase, die Sie sich merken können.",
      step2: "Kopieren Sie die heruntergeladene Datei auf das andere Gerät oder in den anderen Browser.",
      step3:
        "Stellen Sie sie dort mit derselben Passphrase wieder her. Passende Einträge werden überschrieben, neue hinzugefügt, nichts wird gelöscht.",
    },
  },
  // Settings panel
  settings: {
    memory_mode: {
      label: "Erinnerungen",
      description:
        "Legen Sie fest, wie diese Unterhaltung Ihre gespeicherten Erinnerungen verwendet.",
      help_label: "Mehr über Erinnerungen erfahren",
      default_group_name: "Standard",
      group_label: "Erinnerungsgruppe",
      group_default: "Standard ({{group}})",
      group_workspace_default: "Arbeitsbereich {{workspace}} ({{group}})",
      group_workspace_hint:
        "Dieser Chat folgt der Erinnerungsgruppe des Arbeitsbereichs „{{workspace}}“ ({{group}}). Wähle oben eine Gruppe, um sie für diesen Chat zu überschreiben.",
      group_topic_default: "Thema {{topic}} ({{group}})",
      group_topic_hint:
        "Dieser Chat folgt der Erinnerungsgruppe des Themas „{{topic}}“ ({{group}}). Wähle oben eine Gruppe, um sie für diesen Chat zu überschreiben.",
      options: {
        default: {
          label: "Standard",
          description:
            "Verwendet die globale Erinnerungseinstellung (aktuell: {{mode}}).",
        },
        none: {
          label: "Aus",
          description:
            "Gespeicherte Erinnerungen werden in dieser Unterhaltung nicht verwendet.",
        },
        recall: {
          label: "Abrufen",
          description:
            "Gespeicherte Erinnerungen werden in dieser Unterhaltung für persönlichere Antworten verwendet.",
        },
        learn: {
          label: "Lernen",
          description:
            "Gespeicherte Erinnerungen werden verwendet und neue Details aus dieser Unterhaltung gelernt.",
        },
      },
    },
    tools_enabled: "Werkzeuge sind aktiviert",
    tools_disabled: "Werkzeuge sind deaktiviert",
    label_agentic_mode: "Agentenmodus",
    agentic_mode_on: "Agentenmodus ist an",
    agentic_mode_off: "Agentenmodus ist aus",
    agentic_mode_hint:
      "Führt den Pi-Agenten aus. Ist er aus, laufen dieselben Werkzeuge über den normalen Chat.",
    agentic_mode_fixed_at:
      "Der Agentenmodus ist ab Fortgeschritten an. Wählen Sie Profi, um ihn auszuschalten.",
    web_search_enabled: "Websuche ist erlaubt",
    web_search_disabled: "Websuche ist deaktiviert",
    close_panel: "Einstellungen schließen",
    system_prompt_placeholder: "System-Prompt hier eingeben",
    reasoning_effort: {
      title: "Reasoning",
      subtitle: "Legen Sie den Reasoning-Aufwand fest",
      options: {
        none: {
            label: "Aus",
            description: "Reasoning ist deaktiviert"
        },
        off: {
            label: "Aus",
            description: "Reasoning ist deaktiviert"
        },
        on: {
            label: "An",
            description: "Reasoning ist aktiviert"
        },
        minimal: {
            label: "Minimal",
            description: "Minimaler Reasoning-Aufwand",
          },
        low: {
            label: "Niedrig",
            description: "Niedriger Reasoning-Aufwand"
        },
        medium: {
            label: "Mittel",
            description: "Mittlerer Reasoning-Aufwand"
        },
        high: {
            label: "Hoch",
            description: "Hoher Reasoning-Aufwand"
        },
        xhigh: {
            label: "Hoch‌+",
            description: "Hoher Reasoning-Aufwand"
        },
        max: {
            label: "Maximal",
            description: "Maximaler Reasoning-Aufwand"
        }
      }
    },
    audio_title: "Sprachausgabe",
    audio_description: "Stimme und Sprache für den Sprachmodus und das Vorlesen.",
    audio_unavailable: "Die Sprachausgabe ist nicht konfiguriert.",
    label_audio_voice: "Stimme",
    label_audio_language: "Sprache",
    audio_option_auto: "Automatisch",
    audio_language_english: "Englisch",
    audio_language_german: "Deutsch",
    audio_preview: "Stimme anhören",
    audio_preview_stop: "Vorschau stoppen",
    audio_sample_text_en: "Hi, this is how I sound in a conversation.",
    audio_sample_text_de: "Hallo, so klinge ich in einem Gespräch.",
    audio_voice_af_bella: "Bella — US-Englisch, weiblich",
    audio_voice_af_nicole: "Nicole — US-Englisch, weiblich",
    audio_voice_af_sarah: "Sarah — US-Englisch, weiblich",
    audio_voice_am_adam: "Adam — US-Englisch, männlich",
    audio_voice_am_michael: "Michael — US-Englisch, männlich",
    audio_voice_bf_emma: "Emma — UK-Englisch, weiblich",
    audio_voice_bm_george: "George — UK-Englisch, männlich",
    audio_voice_bm_lewis: "Lewis — UK-Englisch, männlich",
    reset_default: "Standard zurücksetzen",
    default: "Standard",
    tools_title: "GWDG-Werkzeuge",
    tools_enable_all: "Alle aktivieren",
    tools_disable_all: "Alle deaktivieren",
    tools_enable_to_configure:
      "Schalte dieses Werkzeug ein, um es zu konfigurieren.",
    tool_details: "Einstellungen für {{name}}",
    chat_settings: "Chat-Einstellungen",
    label_web_search: "Websuche",
    label_image_generation: "Bildgenerierung",
    label_image_modification: "Bildbearbeitung",
    label_image_analysis: "Bilder analysieren",
    label_audio_generation: "Audiogenerierung",
    label_arcana_tools: "Arcana Tools",
    label_arcana: "Arcana",
    arcana_legacy_badge: "Veraltet",
    arcana_legacy_notice:
      "Veraltet: Diese Zeile sendet eine einzelne Collection-ID mit der Anfrage und lässt die Suche auf dem Server laufen. Die Collections des Chats und die Werkzeuge, die sie lesen, liegen jetzt unter Arcana Tools.",
    label_mcp_server: "MCP-Server",
    label_write_access: "Schreiben erlauben",
    label_browser_storage: "Browserspeicher",
    label_create_docx: "Word-Dokument",
    tools_requires_browser_storage: "Zuerst den Browserspeicher aktivieren oder einen lokalen Ordner freigeben",
    tools_requires_workspace: "Zuerst einen Arbeitsbereich verknüpfen",
    tools_agent_unavailable: "Im Agentenmodus nicht verfügbar",
    label_tool_limit: "Werkzeugaufrufe pro Antwort begrenzen",
    tool_limit_hint: "Maximale Werkzeugaufrufe pro Antwort; gemeinsam ausgeführte Aufrufe zählen einmal",
    tools_agent_external: "Dieses Modell läuft ohne Werkzeuge",
    model_no_tools_warning:
      "Dieses Modell unterstützt keine Werkzeuge. Der Chat läuft ohne Dateizugriff, Websuche oder MCP-Werkzeuge.",
    placeholder_arcana_id: "Arcana-ID",
    arcana_in_use: "Arcanas in diesem Chat",
    arcana_in_use_tool: "Arcana-Werkzeug",
    arcana_in_use_readonly: "Nur-Lese-Werkzeuge",
    arcana_in_use_remove: "{{name}} entfernen",
    arcana_add_title: "Arcana hinzufügen",
    arcana_add_owner_placeholder: "Owner, z. B. alice",
    arcana_add_name_placeholder: "Arcana, z. B. papers",
    arcana_add_button: "Hinzufügen",
    arcana_invalid_ref: "Gib den Owner und den Arcana-Namen ein, z. B. alice und papers.",
    arcana_already_added: "Dieses Arcana ist bereits im Chat.",
    placeholder_mcp_url: "http://localhost:3000/mcp",
    placeholder_mcp_auth: "Authorization-Header (optional)",
    mcp_add: "MCP-Server hinzufügen",
    mcp_remove: "Server entfernen",
    mcp_test: "Testen Sie den Server über eine direkte Verbindung von Ihrem Computer aus",
    mcp_test_success: "{{name}} ist erreichbar ({{count}} Werkzeuge).",
    mcp_test_failed: "MCP-Test fehlgeschlagen: {{error}}",
    mcp_test_invalid_url: "Bitte geben Sie zuerst eine gültige MCP-Server-URL ein.",
    mcp_toggle: "Diesen Server verwenden",
  },

  // Conversation
  conversation: {
    meta_tokens: "Token",
    meta_cost: "Kosten",
    local_tools: "Browser & lokale Werkzeuge",
    mount_folder: "Lokalen Ordner teilen",
    folder_mounted: "Ordner für den Assistenten unter {{path}} verfügbar",
    tool_failed: "fehlgeschlagen",
    codemode_running: "Code wird ausgeführt…",
    codemode_output: "Code-Ausgabe",
    close_chat: "Chat schließen",
    data_classification: {
      title: "Datenklassifizierung",
      confidential: "Vertrauliche Daten",
      public: "Öffentliche Daten",
      confidential_hint:
        "Alle Optionen, die Daten an externe Dienste senden könnten, sind deaktiviert.",
      public_hint: "Externes Modell und externe Werkzeuge sind erlaubt.",
      fix: "Sichere Einstellungen",
      fix_hint:
        "Externes Modell, Websuche und MCP ausschalten, damit dieser Chat gesendet werden kann.",
      model_locked:
        "Vertrauliche Daten: Es werden nur nicht-externe Modelle angeboten.",
      confidential_switch_warning:
        "Das lässt sich für diesen Chat nicht rückgängig machen.",
      public_locked:
        "Ein vertraulicher Chat bleibt vertraulich, damit frühere Nachrichten nicht erneut außerhalb der Grenze gesendet werden.",
      locked: "Dieses Deployment legt die Datenklassifizierung fest.",
      send_blocked:
        "Vertrauliche Daten: Schalten Sie die externen Optionen aus, bevor Sie senden.",
      send_blocked_short: "Mit vertraulichen Daten nicht erlaubt",
      no_safe_model:
        "In diesem Deployment ist kein nicht-externes Modell verfügbar.",
    },
    speech_mode_title: "Sprachgespräch",
    speech_mode_button: "Sprachgespräch starten",
    speech_mode_close: "Sprachgespräch beenden",
    speech_mode_listening: "Ich höre zu",
    speech_mode_capturing: "Ich höre zu",
    speech_mode_thinking: "Ich denke nach",
    speech_mode_speaking: "Ich spreche",
    speech_mode_error: "Sprachmodus benötigt Aufmerksamkeit",
    speech_mode_hint_listening: "Sprechen Sie einfach. Wenn Sie pausieren, sende ich die Nachricht.",
    speech_mode_hint_capturing: "Pausieren Sie am Ende oder senden Sie jetzt.",
    speech_mode_hint_interrupt: "Sprechen Sie jederzeit, um zu unterbrechen.",
    speech_mode_hint_error: "Prüfen Sie den Mikrofonzugriff und versuchen Sie es erneut.",
    speech_mode_hint_start: "Mikrofon ist aktiv",
    speech_mode_send_now: "Jetzt senden",
    speech_mode_interrupt: "Unterbrechen",
    speech_mode_retry: "Erneut versuchen",
    speech_mode_didnt_catch: "Das habe ich nicht verstanden. Bitte versuchen Sie es erneut.",
    speech_mode_output_unavailable: "Die Sprachausgabe ist nicht verfügbar, die Antwort steht aber im Chat.",
    speech_mode_error_insecure: "Mikrofonzugriff erfordert HTTPS oder localhost.",
    speech_mode_error_permission: "Der Mikrofonzugriff wurde verweigert. Erlauben Sie ihn und versuchen Sie es erneut.",
    speech_mode_error_no_microphone: "Es wurde kein Mikrofon gefunden.",
    speech_mode_error_microphone: "Das Mikrofon konnte nicht gestartet werden.",
    speech_mode_error_timeout: "Die Antwort hat zu lange gedauert. Bitte versuchen Sie es erneut.",
    speech_mode_error_conversation: "Diese Unterhaltung ist nicht mehr verfügbar.",
    prompt: {
      placeholder: "Frag mich",
      attach: "Datei anhängen",
      attach_device: "Vom Gerät",
      attach_workspace: "Aus dem Arbeitsbereich",
      attach_media: "Medien anhängen",
      attachments: "Anhänge",
      clear_attachments: "Alle löschen",
    },
    attachment: {
      image_unsupported: "Modell wechseln, um Bilder zu verarbeiten",
      audio_unsupported: "Modell wechseln, um Audio zu verarbeiten",
      file_unsupported: "Nur mit {{filetype}}-Modell nutzbar",
      unprocessed: "Unverarbeitete Datei",
      transcript_of: "Transkript von {{name}}",
      converting: "Wird konvertiert…",
      transcribing: "Wird transkribiert…",
      process_browser: "Im Browser verarbeiten",
      process_server: "Auf dem Server verarbeiten",
      must_process: "Datei muss verarbeitet werden",
      optional_process: "Optional: in Text umwandeln",
    },
    reasoning: "Denkprozess",
    code: "Code",
    code_lines: "{{count}} Zeilen",
    show_code: "Code anzeigen",
    hide_code: "Code ausblenden",
    copy_reasoning: "Denkprozess kopieren",
    reasoning_streaming: "Denkprozess läuft",
    reasoning_streaming_label: "Denke noch",
    reasoning_received_words_one: "{{count}} Wort empfangen",
    reasoning_received_words_other: "{{count}} Wörter empfangen",
    action: "Aktion",
    download_rendered: "Gerendertes Dokument herunterladen",
    html_block: {
      render: "HTML rendern",
      show_code: "Code anzeigen",
    },
    typst_block: {
      render: "Als Typst rendern",
      show_code: "Code anzeigen",
    },
    graphviz_block: {
      render: "Als Graphviz rendern",
      show_code: "Code anzeigen",
    },
    vega_block: {
      render: "Als Vega-Lite rendern",
      show_code: "Code anzeigen",
    },
    chartjs_block: {
      render: "Als Chart.js rendern",
      show_code: "Code anzeigen",
    },
    latex_block: {
      render: "Als LaTeX rendern",
      show_code: "Code anzeigen",
    },
    sources: "Quellen und Referenzen",
    references: "Referenzen",
    empty_message:
      "Ihre Gespräche werden niemals auf unseren Servern gespeichert.",
    fork_empty: "Keine Nachrichten zum Kopieren gefunden.",
    fork_created: "Neue Unterhaltung erstellt.",
    fork_failed: "Unterhaltung konnte nicht kopiert werden.",
    untitled: "Unbenannter Chat",
  },
  // Footer
  footer: {
    sitemap: "Sitemap",
    help: "Hilfe",
    offline_notice:
      "Du bist offline. Lernseiten, Kursmaterial und das lokale Quiz funktionieren weiter; adaptive Empfehlungen und Lehrenden-Analytics brauchen den Fortschrittsdienst.",
    imprint: "Impressum",
    terms: "Nutzungsbedingungen",
    docs: "Doku",
    privacy: "Datenschutz",
    faq: "FAQ",
    contact: "Kontakt",
    about: "Über uns",
    copyright: "{{year}} GWDG © Alle Rechte vorbehalten",
    iso_certified: "ISO 27001 Zertifiziert",
  },
  // User Settings Modal
  user_settings: {
    title: "Benutzereinstellungen",
    search: {
      label: "Einstellungen durchsuchen",
      placeholder: "Einstellungen durchsuchen",
      clear: "Suche löschen",
      results_label: "Gefundene Einstellungen",
      no_results: "Keine Einstellung passt zu „{{query}}“.",
      hidden_at_level: "Ab {{level}}",
      level_hint:
        "Dieser Teil der Einstellungen ist bei Ihrer Erfahrungsstufe ({{level}}) ausgeblendet. Ändern Sie die Stufe unter Erfahrungsstufe, um ihn wieder einzublenden.",
    },
    tabs: {
      navigation_label: "Bereiche der Profileinstellungen",
      profile: {
        label: "Profil",
        title: "Profil",
        description: "Überblick über Ihre Kontodaten.",
      },
      usage: {
        label: "Nutzung",
      },
      advanced: {
        label: "Erfahrungsstufe",
        title: "Erfahrungsstufe",
        description:
          "Legt fest, wie viel vom Produkt sichtbar ist und welche Bereiche Sie bearbeiten dürfen. Integrationsbereiche erscheinen ab Fortgeschritten und bleiben schreibgeschützt, bis Sie die Bearbeitung erlauben.",
      },
      chat: {
        label: "Chat",
        title: "Chat-Einstellungen",
        description:
          "Legen Sie Standards für alle Unterhaltungen auf diesem Gerät fest.",
      },
      privacy: {
        label: "Datenschutz",
        title: "Datenschutz",
        description:
          "Steuern Sie die Datenschutz-Optionen Ihrer Chats und prüfen Sie die freiwilligen Einwilligungen dieses Dienstes.",
      },
      memories: {
        label: "Erinnerungen",
        title: "Gespeicherte Erinnerungen",
        description:
          "Prüfen und verwalten Sie die von Chat AI gespeicherten Details.",
      },
      encryption: {
        label: "Verschlüsselung",
        title: "Ende-zu-Ende-Verschlüsselung",
        description:
          "Verwalten Sie die Public Keys verschlüsselungsfähiger Modelle und wählen Sie, welche Modelle sie nutzen.",
      },
      data: {
        label: "Daten",
        title: "Daten",
        description:
          "Verwalten Sie lokale Daten, laden Sie eine verschlüsselte Sicherung herunter und halten Sie Ihre Geräte mit verschlüsselter Serversynchronisierung aktuell.",
      },
    },
    profile: {
      sections: {
        label: "Profilbereiche",
        user: "Benutzer",
        institution: "Einrichtung",
        feedback: "Feedback",
        consents: "Einwilligungen",
      },
      feedback: {
        label: "Feedback dieses Kontos",
        description:
          "Sehen Sie die Bewertungen, Berichte und Chats, die dieses Konto an den Feedback-Dienst gesendet hat, und löschen Sie sie.",
        open: "Gesammeltes Feedback ansehen",
        modal_title: "Gesammeltes Feedback",
        modal_intro:
          "Alles, was dieses Konto an den Feedback-Dienst gesendet hat, neueste zuerst. Es werden nur Ihre eigenen Einsendungen aufgelistet.",
        loading: "Feedback wird geladen…",
        load_failed: "Das Feedback konnte nicht geladen werden.",
        retry: "Erneut versuchen",
        empty: "Dieses Konto hat noch kein Feedback gesendet.",
        count: "{{count}} Einträge",
        kind_report: "Bericht",
        kind_rating: "Bewertung",
        type_bug: "Fehler",
        type_feedback: "Rückmeldung",
        type_accessibility: "Barrierefreiheit",
        type_other: "Sonstiges",
        rating_up: "Daumen hoch",
        rating_down: "Daumen runter",
        delete_all: "Alles Feedback löschen",
        delete_confirm:
          "Alle {{count}} Einträge löschen? Bewertungen, Berichte und die zur Auswertung gesendeten Chats werden dauerhaft entfernt.",
        delete_confirm_action: "Dauerhaft löschen",
        deleting: "Wird gelöscht…",
        deleted: "{{count}} Einträge gelöscht.",
        delete_failed: "Das Feedback konnte nicht gelöscht werden: {{error}}",
      },
    },
    account: {
      username: "Benutzername",
      email: "E-Mail-Adresse",
      institute: {
        title: "Einrichtung",
        description:
          "Diese Chat-AI-Installation wird von Ihrer Einrichtung bereitgestellt, die die hier verfügbaren Optionen einschränken kann.",
        limitations: "Einschränkungen für diese Einrichtung",
        links: "Links",
        contact: "Kontakt",
        model: "Modellauswahl",
        model_fixed: "Festgelegt auf {{model}}",
        model_allowed: "Beschränkt auf {{models}}",
        modules_label: "Deaktivierte Module",
        features_label: "Deaktivierte Funktionen",
        external_label: "Blockierte externe Kommunikation",
        locks_label: "Fest vorgegebene Einstellungen",
        ui_label: "Ausgeblendete Bedienelemente",
        modules: {
          tools: "Werkzeuge",
          feedback: "Feedback",
          choices: "Antwortvorschläge",
          agent: "Browser-Agent",
          agents: "Agenten",
          arcanas: "Arcana-Werkzeuge",
          speech: "Sprachausgabe",
          sync: "Server-Synchronisierung",
        },
        features: {
          meta_chat: "Meta-Chat",
          workspaces: "Arbeitsbereiche",
          mcp_servers: "MCP-Server",
          e2ee: "Ende-zu-Ende-Verschlüsselung",
          tutorials: "Tutorials",
          import_git: "Klonen von Git-Repositories",
        },
        external: {
          web_search: "Websuche",
          external_models: "Externe Modelle",
          mcp: "MCP-Server",
          external_references: "Externe Verweise in gerenderten Inhalten",
        },
        locks: {
          model: "Modellauswahl",
          tools: "GWDG-Werkzeuge",
          chat_settings: "Chat-Einstellungen",
          html_rendering: "HTML-Darstellung",
        },
        ui: {
          model_selector: "Modellname",
          external_warning: "Datenschutz-Hinweis",
        },
      },
    },
    usage: {
      title: "Nutzung",
      description:
        "Überblick über Ihre monatliche Nutzung und das Organisationsbudget.",
      empty: "Für dieses Konto sind keine Nutzungsgrenzen hinterlegt.",
      monthly: "Monatlich",
      total: "Gesamt",
      expand: "Details anzeigen",
      personal: "Persönlich",
      organization: "Organisation",
      personal_monthly: "Persönlich monatlich",
      personal_total: "Persönlich gesamt",
      organization_monthly: "Organisation monatlich",
      organization_total: "Organisation gesamt",
      resets_at: "Zurücksetzung {{time}}",
      rate_limits: {
        "10s": "10 s",
        hourly: "Stündlich",
        daily: "Täglich",
        monthly: "Monatlich",
      },
      sections: {
        budget: "Budget",
        rate_limits: "Ratenlimits",
        requests: "Anfragen",
      },
      scopes: {
        external: "Extern",
        internal: "Intern",
      },
    },
    monthly_usage: "Monatliche Nutzung",
    total_usage: "Gesamtnutzung",
    org_usage: "Nutzung des Organisationsbudgets",
    org_total_usage: "Gesamtnutzung der Organisation",
    sidebar_usage: {
      label: "Nutzung in der Seitenleiste anzeigen",
      description:
        "Ihre aktuelle Nutzung bleibt beim Chatten in der Seitenleiste sichtbar.",
    },
    experience: {
      title: "Erfahrungsstufe",
      description:
        "Legt fest, wie viel vom Produkt sichtbar ist. Integrationsbereiche erscheinen ab Fortgeschritten und bleiben schreibgeschützt, bis Sie die Bearbeitung erlauben.",
      capped: "Ihre Einrichtung begrenzt die Erfahrungsstufe auf {{level}}.",
      manage_title: "Erweiterte Funktionen",
      manage_description:
        "Bearbeitungsschalter betreffen nur sichtbare Bereiche. Ausgeschaltet wird der Bereich schreibgeschützt; es wird nichts gelöscht.",
      manage_role_restricted: "Ihre Kursrolle hält diesen Bereich schreibgeschützt.",
      manage_brand_restricted: "Ihre Einrichtung erlaubt das Bearbeiten dieses Bereichs nicht.",
      manage_from_advanced:
        "Das Bearbeiten von Arcanas und Agenten sowie das Verwalten von MCP-Servern beginnt bei Profi. Fortgeschritten ist schreibgeschützt.",
      ui_title: "Sichtbare Oberfläche",
      ui_description:
        "Blenden Sie Teile der Oberfläche aus, die Sie nicht verwenden. Das entfernt sie nur aus Ihrer Ansicht; es löscht keine Daten und ändert keine Berechtigungen.",
      ui_reset: "Alle wieder einblenden",
      model_locked: "Die Modellauswahl ist in Ihrer Oberfläche ausgeblendet.",
      compare_levels: "Stufen vergleichen",
      read_only_until_advanced: "Schreibgeschützt bis Profi",
      open_settings: "Erfahrungsstufe öffnen",
      ui: {
        workspaces: "Bereich Arbeitsbereiche",
        arcanas: "Bereich Arcanas",
        mcp_servers: "Bereich MCP-Server",
        agents: "Bereich Agenten",
        tools: "Werkzeug-Schaltfläche",
        model_selector: "Modellauswahl",
        files: "Dateibereich im Chat",
        pinned: "Bereich Angeheftet",
      },
      levels: {
        beginner: {
          label: "Einfach",
          description: "Nur Chats und Themen; erweiterte Einstellungen bleiben ausgeblendet.",
        },
        intermediate: {
          label: "Fortgeschritten",
          description:
            "Zeigt Arbeitsbereiche, Darstellung, Verschlüsselung sowie Arcanas und MCP-Server schreibgeschützt.",
        },
        advanced: {
          label: "Profi",
          description:
            "Zeigt Agenten, Bearbeitungsschalter, den Agentenmodus, Temperatur und die Oberflächenauswahl.",
        },
      },
      manage: {
        arcanas: {
          label: "Arcanas bearbeiten",
          description: "Hochladen, löschen, teilen und verschlagworten.",
        },
        mcp_servers: {
          label: "MCP-Server konfigurieren",
          description: "Server hinzufügen, bearbeiten, anmelden oder entfernen.",
        },
        agents: {
          label: "Agenten hinzufügen und bearbeiten",
          description: "Server hinzufügen, Einstellungen ändern oder Agenten entfernen.",
        },
      },
    },
    chat_preferences: {
      title: "Chat-Einstellungen",
      description:
        "Diese Einstellungen gelten für alle Unterhaltungen auf diesem Gerät.",
      memory: {
        label: "Erinnerungen",
        description:
          "Legen Sie fest, wie Chat AI Ihre gespeicherten Erinnerungen verwendet.",
        help_label: "Mehr über Erinnerungen erfahren",
        options: {
          none: {
            label: "Keine",
            description: "Gespeicherte Erinnerungen werden nicht verwendet.",
          },
          recall: {
            label: "Abrufen",
            description:
              "Gespeicherte Erinnerungen werden für persönlichere Antworten verwendet.",
          },
          learn: {
            label: "Lernen",
            description:
              "Erinnerungen werden verwendet und um relevante neue Details ergänzt.",
          },
        },
      },
      suggestions: {
        label: "Folgevorschläge anzeigen",
        description:
          "Zeigt nach jeder Antwort passende Vorschläge zum Fortsetzen des Chats.",
        title_once: {
          label: "Titel nur bei der ersten Anfrage festlegen",
          description:
            "Den Gesprächstitel nur einmal, aus der ersten Anfrage, generieren.",
        },
      },
      summaries: {
        label: "Zusammenfassungen beim Darüberfahren anzeigen",
        description:
          "Beim Verlassen eines Chats wird eine kurze Zusammenfassung erstellt und beim Darüberfahren mit der Maus in der Seitenleiste angezeigt.",
      },
      mcp_tools: {
        label: "MCP-Werkzeugaufrufe in Chats",
        description:
          "Legt fest, ob der Assistent Werkzeuge der von Ihnen hinzugefügten MCP-Server aufrufen darf. Die eigenen Datei-, Arbeitsbereichs- und Agentenwerkzeuge der App sind nicht betroffen.",
        note: "Diese Einstellung betrifft nur Ihre MCP-Server; die Lese-, Schreib- und Arbeitsbereichswerkzeuge von Chat AI bleiben immer verfügbar.",
        options: {
          ask: {
            label: "Fragen",
            description:
              "Vor jedem MCP-Werkzeugaufruf nachfragen. Ein Werkzeug kann für den aktuellen Chat erlaubt werden.",
          },
          always: {
            label: "Immer",
            description:
              "MCP-Werkzeuge ohne Nachfrage ausführen. Nur bei Servern verwenden, denen Sie vertrauen.",
          },
          never: {
            label: "Nie",
            description:
              "Werkzeuge Ihrer MCP-Server in Chats nicht anbieten. Die eigenen Werkzeuge der App bleiben verfügbar.",
          },
        },
      },
      messages: {
        timestamps: {
          label: "Zeitstempel für Nachrichten anzeigen",
          description:
            "Zeigt Datum und Uhrzeit unter jeder Nachricht an, zu der sie gesendet wurde.",
        },
      },
      data_classification: {
        label: "Datenklassifizierungs-Schalter anzeigen",
        description:
          "Zeigt den Schalter für vertrauliche/öffentliche Daten oben in jedem Chat. Deployment oder Brand entscheiden, ob der Schalter existiert und ob er umgestellt werden kann. Ein bereits vertraulicher Chat behält den Schalter immer sichtbar.",
      },
      feedback: {
        label: "Antwort-Feedback an den Betrieb senden",
        description:
          "Zeigt unter jeder Antwort Daumen hoch/runter. Der Feedback-Dienst des Betriebs speichert die Bewertung und Ihren Kommentar; solange unten „Chatverläufe senden“ aktiv ist, erhält er zusätzlich die letzten beiden Nachrichten des Chats. Ausgeschaltet verschwinden die Schaltflächen und es werden keine Chatverläufe mehr gesendet. Vertrauliche Chats senden niemals Feedback.",
        transcript: {
          label: "Chatverläufe senden",
          description:
            "Sendet den Chat bei jeder Änderung zur Auswertung, und zwar nur die neuen Nachrichten, die der Feedback-Dienst an den gespeicherten Chat anhängt. Ausgeschaltet übertragen Bewertungen keinen Chattext, nur den Daumenwert und Ihren Kommentar.",
          consent_required:
            "Chatverläufe setzen die Einwilligung „Inhalte von Chats und Dokumenten“ voraus. Erteilen Sie sie zuerst unter Datenschutz → Einwilligungen.",
        },
      },
      submission: {
        label: "Nachricht senden mit",
        options: {
          enter: {
            label: "Enter",
            description:
              "Enter sendet die Nachricht. Umschalt+Enter fügt einen Zeilenumbruch ein.",
          },
          shift_enter: {
            label: "Umschalt+Enter",
            description:
              "Umschalt+Enter sendet die Nachricht. Enter fügt einen Zeilenumbruch ein. Dies ist die Standardeinstellung auf mobilen Geräten.",
          },
        },
      },
      html_render: {
        label: "HTML-Blöcke rendern",
        description:
          "Legt fest, wie HTML-Blöcke in Antworten standardmäßig angezeigt werden.",
        options: {
          render: {
            label: "Rendern",
            description:
              "HTML-Blöcke als Live-Inhalt rendern. Pro Block kann weiterhin auf den Code gewechselt werden.",
          },
          code: {
            label: "Code",
            description:
              "HTML-Blöcke standardmäßig als Code anzeigen. Pro Block kann weiterhin gerendert werden.",
          },
          off: {
            label: "Aus",
            description:
              "HTML-Blöcke nicht automatisch rendern. Sie werden zunächst als Code angezeigt; pro Block kann weiterhin gerendert werden.",
          },
        },
        external_references: {
          label: "Externe Referenzen laden",
          description:
            "Erlaubt HTML-Blöcken, Bilder und Links von externen Hosts zu laden. Standardmäßig aus: Ist die Option deaktiviert, werden externe Referenzen entfernt, sodass der Browser nur diesen Server kontaktiert.",
        },
        sanitization: {
          label: "Bereinigung",
          description:
            "Legt fest, wie streng HTML-Blöcke vor dem Rendern bereinigt werden.",
          options: {
            strict: {
              label: "Streng",
              description:
                "Blockiert interaktive und scriptfähige HTML-Elemente (Buttons, Formulare, Iframes, Skripte, Inline-Styles). Am sichersten für unvertraute Inhalte.",
            },
            relaxed: {
              label: "Gelockert",
              description:
                "Erlaubt interaktives HTML mit JavaScript (Buttons, Formulare, Iframes, Skripte, Inline-Styles). Warnung: Modellausgaben können Code ausführen – nur aktivieren, wenn die Quelle vertrauenswürdig ist.",
            },
          },
        },
      },
      rendering: {
        label: "Darstellung",
      },
      typst: {
        label: "Typst-Blöcke rendern",
        description:
          "Legt fest, ob Typst-Codeblöcke standardmäßig gerendert werden. Pro Block kann weiterhin zwischen Darstellung und Code gewechselt werden.",
      },
      latex: {
        label: "LaTeX-Blöcke rendern",
        description:
          "Legt fest, ob LaTeX-Codeblöcke standardmäßig gerendert werden. Pro Block kann weiterhin zwischen Darstellung und Code gewechselt werden.",
      },
      graphviz: {
        label: "Graphviz-Diagramme rendern",
        description:
          "Rendert ```dot- und ```graphviz-Blöcke lokal. Beim ersten Rendern wird die Graphviz-Engine (etwa 1,4 MB) nach Ihrer Bestätigung heruntergeladen.",
      },
      vega: {
        label: "Vega-Lite-Diagramme rendern",
        description:
          "Rendert ```vega-lite- und ```vega-Blöcke lokal. Externe Daten-URLs bleiben blockiert, solange externe Referenzen nicht aktiviert sind.",
      },
      chartjs: {
        label: "Chart.js-Diagramme rendern",
        description:
          "Rendert ```chart- und ```chartjs-Blöcke lokal aus einer Chart.js-JSON-Konfiguration.",
      },
      reasoning_streaming: {
        label: "Denkprozess beim Streamen geschlossen halten",
        description:
          "Hält die Denkprozess-Box während des Streamings geschlossen und zeigt stattdessen einen kleinen bewegten Aktivitätspunkt. Klicken Sie auf die Kopfzeile, um sie während des Streamings zu öffnen; nach der Antwort können Sie sie ebenfalls öffnen.",
      },
      document_conversion: {
        label: "Dokumentkonvertierung",
        options: {
          server: {
            label: "Nur Server",
            description:
              "Angehängte PDF- und DOCX-Dateien immer auf dem Server verarbeiten.",
          },
          browser: {
            label: "Nur Browser",
            description:
              "Angehängte PDF- und DOCX-Dateien immer lokal im Browser verarbeiten.",
          },
          choice: {
            label: "Nach Wahl",
            description:
              "Legen Sie für jedes Dokument fest, ob es im Browser oder auf dem Server verarbeitet wird.",
          },
        },
      },
    },
    chat_settings_presets: {
      search_label: "Gespeicherte Einstellungen nach Namen suchen",
      search_placeholder: "Gespeicherte Einstellungen suchen",
      no_matches: "Keine gespeicherten Einstellungen passen zu diesem Namen",
      saved_title: "Gespeicherte Chat-Einstellungen",
      edit_named: "Vorlage bearbeiten",
      model_label: "Modell",
      title: "Standard-Chat-Einstellungen",
      description: "Wähle gespeicherte Einstellungen aus, um Modell, Werkzeuge und Chat-Einstellungen zu bearbeiten.",
      standard: "Standard",
      standard_not_set: "Noch kein Standard gespeichert",
      saved_at: "Gespeichert am {{date}}",
      named: "Benannte Vorlagen",
      none: "Noch keine Vorlagen gespeichert",
      remove: "Entfernen",
      delete_named: "Vorlage {{name}} löschen",
      field_label: "Chat-Einstellungen (laden oder speichern)",
      controls_title: "Standard-Chat-Einstellungen",
      controls_description: "Gespeicherte Einstellungen laden oder die des aktuellen Chats speichern.",
      load_label: "Zu ladende Chat-Einstellungen",
      load: "In diesen Chat laden",
      loaded: "Einstellungen geladen",
      name_label: "Chat-Einstellungen speichern als",
      name_placeholder: "Name",
      save: "Aktuelle Einstellungen speichern",
      saved: "Einstellungen gespeichert",
      overwrite: "Überschreiben",
      overwrite_confirm: "Bestehende Einstellung \"{{name}}\" überschreiben?",
    },
    default_model: {
      title: "Standardmodell",
      current: "Aktuell: {{currentModel}}",
      description: "Wählen Sie das Standardmodell für neue Gespräche aus.",
      list_label: "Verfügbare Standardmodelle",
    },
    timeout: {
      title: "Wartezeit für Antworten",
      description: "Bestimmen Sie, wie lange auf KI-Antworten gewartet wird.",
      seconds: "Wartezeit (Sekunden)",
      seconds_short: "Sek.",
      range: "Bereich: 5-900 Sekunden",
    },
    data: {
      title: "Daten verwalten",
      description:
        "Exportieren Sie eine Kopie Ihrer lokalen Daten oder entfernen Sie Unterhaltungen, Erinnerungen, Einstellungen und Anhänge dauerhaft aus diesem Browser.",
      sections: {
        label: "Datenbereiche",
        manage: "Daten verwalten",
        backup: "Verschlüsselte Sicherung",
        sync: "Serversynchronisierung",
      },
      export_success: "Lokale Daten wurden erfolgreich exportiert.",
      export_error: "Lokale Daten konnten nicht exportiert werden.",
      storage_title: "Browserspeicher",
      storage_unavailable: "Speicherinformationen sind in diesem Browser nicht verfügbar.",
      storage_persisted:
        "Dauerhafter Speicher ist aktiviert. Der Browser sollte Ihre Chats bei knappem Speicher behalten.",
      storage_not_persisted:
        "Dauerhafter Speicher ist nicht aktiviert. Der Browser kann lokale Chats bei knappem Speicher oder längerer Inaktivität entfernen. Exportieren Sie regelmäßig eine Sicherung.",
      storage_usage: "{{used}} von {{quota}} belegt.",
      storage_request: "Dauerhaften Speicher anfordern",
      storage_requesting: "Wird angefordert…",
      storage_request_granted:
        "Dauerhafter Speicher wurde gewährt. Der Browser sollte Ihre Chats bei knappem Speicher behalten.",
      storage_request_denied:
        "Der Browser hat dauerhaften Speicher nicht aktiviert. Chrome gewährt dies nur installierten Apps oder regelmäßig genutzten Seiten; Firefox fragt möglicherweise nach einer Berechtigung. Details stehen in der Browserkonsole.",
      storage_request_unsupported:
        "Dieser Browser unterstützt das Anfordern dauerhaften Speichers nicht.",
      storage_request_failed: "Anfordern von dauerhaftem Speicher fehlgeschlagen: {{error}}",
      backup: {
        title: "Verschlüsselte Sicherung",
        description:
          "Laden Sie eine verschlüsselte Datei mit allen Chats, Themen, Einstellungen, Workspaces und Agenten herunter und stellen Sie sie später mit derselben Passphrase wieder her.",
        notice:
          "Die Sicherung wird in diesem Browser verschlüsselt, bevor sie heruntergeladen wird. Die Passphrase wird nie gespeichert und kann nicht wiederhergestellt werden; ohne sie lässt sich die Datei nicht öffnen. Bewahren Sie Datei und Passphrase sicher auf.",
        create_title: "Sicherung erstellen",
        create_description:
          "Die Datei wird mit dem aktuellen Datum und der Uhrzeit versehen. Dateien über 8 MB werden ausgelassen und gemeldet.",
        passphrase: "Passphrase",
        passphrase_confirm: "Passphrase wiederholen",
        passphrase_hint: "Mindestens {{count}} Zeichen.",
        create_button: "Sicherung erstellen und herunterladen",
        creating: "Sicherung wird erstellt…",
        created: "Sicherung {{file}} heruntergeladen ({{records}} Einträge).",
        missing_passphrase: "Geben Sie eine Passphrase ein.",
        mismatch: "Die Passphrasen stimmen nicht überein.",
        create_error: "Die Sicherung konnte nicht erstellt werden: {{error}}",
        restore_title: "Sicherung wiederherstellen",
        restore_description:
          "Wählen Sie eine Sicherungsdatei und geben Sie ihre Passphrase ein. Die Sicherung wird in diesen Browser eingefügt: Einträge mit derselben ID werden überschrieben, nichts wird gelöscht.",
        choose_file: "Sicherungsdatei",
        choose_file_first: "Wählen Sie zuerst eine Sicherungsdatei.",
        file_summary: "Sicherung vom {{date}} · {{records}} Einträge",
        inspect_error: "Dies ist keine lesbare Chat-AI-Sicherung: {{error}}",
        restore_passphrase: "Passphrase der Sicherung",
        restore_confirm:
          "Mir ist klar, dass passende Chats, Themen, Workspaces, Agenten und Einstellungen überschrieben werden.",
        confirm_required: "Bestätigen Sie, dass passende Einträge überschrieben werden dürfen.",
        restore_button: "Sicherung wiederherstellen",
        restoring: "Sicherung wird wiederhergestellt…",
        restored: "Sicherung wiederhergestellt: {{records}} Einträge.",
        restore_error: "Die Sicherung konnte nicht wiederhergestellt werden: {{error}}",
        unknown_namespaces: "Daten aus einer neueren Version wurden übersprungen: {{namespaces}}.",
      },
      sync: {
        title: "Verschlüsselte Serversynchronisierung",
        description:
          "Halten Sie Unterhaltungen, Einstellungen, Workspaces und Agenten auf Ihren Geräten aktuell, indem Sie eine verschlüsselte Kopie in Ihrem SAIA-Dateisystem speichern.",
        notice:
          "Alles wird in diesem Browser verschlüsselt, bevor es hochgeladen wird. Die Passphrase verlässt Ihr Gerät nie, der Server kann die Kopie nicht lesen, und ohne die Passphrase sind die Daten nicht wiederherstellbar. Verwenden Sie eine Passphrase, die Sie sich merken können, und bewahren Sie sie sicher auf.",
        enable_label: "Verschlüsselte Kopie in meinem SAIA-Dateisystem speichern",
        enable_description:
          "Standardmäßig aus. Es wird nichts hochgeladen, bis Sie unten die Kopie erstellen oder entsperren.",
        create_title: "Verschlüsselte Kopie erstellen",
        create_description:
          "Die Passphrase schützt den Schlüssel, der das Archiv verschlüsselt. Ohne sie ist die Kopie nicht mehr zugänglich.",
        unlock_title: "Vorhandene Kopie entsperren",
        unlock_description:
          "Ein anderes Gerät hat für dieses Konto bereits eine Kopie erstellt. Geben Sie deren Passphrase ein, um sie hier zu verwenden.",
        passphrase: "Passphrase",
        passphrase_confirm: "Passphrase wiederholen",
        passphrase_hint: "Mindestens {{count}} Zeichen.",
        create_button: "Verschlüsselte Kopie erstellen",
        unlock_button: "Entsperren",
        checking: "Server wird geprüft…",
        check_again: "Erneut prüfen",
        exists_hint:
          "Es existiert bereits eine Kopie. Entsperren Sie sie oder ersetzen Sie sie durch einen neuen Tresor und laden Sie alles erneut hoch.",
        replace_warning:
          "Beim Ersetzen des Tresors wird jede hochgeladene Datei unlesbar. Dieses Gerät lädt seine Daten erneut hoch.",
        replace_button: "Tresor ersetzen",
        unlocked_title: "Verbunden",
        vault: "Tresor",
        device: "Dieses Gerät",
        last_sync: "Letzte Synchronisierung",
        never: "Noch nicht synchronisiert",
        conflicts: "Konflikte",
        skipped: "Übersprungene Dateien",
        skipped_hint:
          "Dateien über 8 MB werden nicht hochgeladen. Der Chat oder Workspace behält einen Platzhalter.",
        conflict_hint:
          "Bei Konflikten bleiben beide Versionen erhalten. Eine Unterhaltung wird als „ (conflict copy)“ im Titel kopiert.",
        sync_now: "Jetzt synchronisieren",
        syncing: "Synchronisierung…",
        lock: "Tresor sperren",
        auto_label: "Automatisch synchronisieren",
        auto_description:
          "Läuft alle fünf Minuten, solange dieser Tab offen und der Tresor entsperrt ist.",
        change_title: "Passphrase ändern",
        change_button: "Passphrase ändern",
        changed: "Die Passphrase wurde geändert. Das Archiv wurde nicht neu verschlüsselt.",
        rotate_title: "Tresor ersetzen",
        rotate_description:
          "Erzeugt einen neuen Tresorschlüssel und ein neues Salz für die Schlüsselableitung. Jede hochgeladene Datei wird unlesbar; anschließend lädt dieses Gerät seine Daten erneut hoch. Damit können Sie ein Gerät aussperren.",
        rotate_button: "Tresor ersetzen und erneut hochladen",
        rotated: "Der Tresor wurde ersetzt. Führen Sie eine Synchronisierung aus, um dieses Gerät erneut hochzuladen.",
        cleanup: "Remote-Dateien aufräumen",
        cleanup_description:
          "Löscht Revisionen und Anhänge, auf die kein Geräteindex mehr verweist.",
        cleanup_done: "{{records}} Revisionen und {{assets}} Anhänge entfernt.",
        disable_hint:
          "Wenn Sie die Serversynchronisierung ausschalten, stoppt die Synchronisierung und der Tresor wird gesperrt. Die verschlüsselten Dateien bleiben in Ihrem Dateisystem, bis Sie sie aufräumen oder dort löschen.",
        passkey_title: "Passkey auf diesem Gerät",
        passkey_description:
          "Hält den Tresor über ein Neuladen hinweg entsperrt, ohne die Passphrase zu speichern. Der Passkey speichert nur eine verschlüsselte Kopie des Tresorschlüssels; der Schlüssel selbst bleibt nur im Arbeitsspeicher des Browsers.",
        passkey_add: "Passkey hinzufügen",
        passkey_default_label: "Sync-Tresor",
        passkey_label: "Name des Passkeys",
        passkey_label_placeholder: "z. B. Arbeitslaptop",
        passkey_enrolled: "Hinterlegt: {{label}}",
        passkey_forget: "Diesen Passkey entfernen",
        passkey_unlock: "Mit Passkey entsperren",
        passkey_unlock_hint:
          "Der Browser fragt nach dem Passkey (Fingerabdruck, Gesicht oder Geräte-PIN); der Tresor öffnet sich ohne Passphrase.",
        passkey_session_hint:
          "Diese Sitzung wurde mit einem Passkey entsperrt. Nach dem Neuladen wird er automatisch angefragt; der Browser braucht dafür eventuell zuerst einen Klick.",
        passkey_click_hint:
          "Browser zeigen die Passkey-Abfrage möglicherweise erst nach einem Klick.",
        passkey_added:
          "Der Passkey wurde hinzugefügt. Dieses Gerät kann den Tresor nach dem Neuladen entsperren.",
        passkey_unlocked: "Mit dem Passkey entsperrt.",
        passkey_forgotten:
          "Der Passkey wurde entfernt. Die Passphrase öffnet den Tresor weiterhin.",
        passkey_unsupported:
          "Dieser Browser kann keine Passkeys verwenden. Die Passphrase bleibt hier der einzige Weg zum Entsperren.",
        onboarding_title: "Chats auf allen Geräten aktuell halten",
        onboarding_intro:
          "Chat AI kann eine verschlüsselte Kopie Ihrer Unterhaltungen, Themen, Einstellungen, Workspaces und Agenten in Ihrem SAIA-Dateisystem speichern. Ihre anderen Geräte lesen diese Kopie, sodass ein hier begonnener Chat dort weitergeht.",
        onboarding_point_encrypted:
          "Vor dem Hochladen verschlüsselt: Alles wird in diesem Browser verschlüsselt, die Passphrase verlässt Ihr Gerät nie, und der Server kann die Kopie nicht lesen.",
        onboarding_point_passphrase:
          "Eine Passphrase schützt den Schlüssel. Ohne sie lässt sich die Kopie nicht wiederherstellen; verwenden Sie daher eine Passphrase, die Sie sich merken können und sicher aufbewahren (mindestens {{min}} Zeichen).",
        onboarding_point_passkey:
          "Optionaler Passkey: Sobald die Kopie offen ist, öffnet ein Passkey auf diesem Gerät (Fingerabdruck, Gesicht oder Geräte-PIN) sie nach einem Neuladen erneut, ohne nach der Passphrase zu fragen. In diesem Browser wird nur eine verschlüsselte Kopie des Tresorschlüssels gespeichert.",
        onboarding_point_nothing:
          "Nichts wird hochgeladen, bevor Sie die Kopie erstellen, und Sie können die Synchronisierung jederzeit wieder ausschalten.",
        onboarding_where:
          "Die Kopie liegt im Kontoordner Ihres SAIA-Dateisystems. Hat ein anderes Gerät für dieses Konto bereits eine Kopie erstellt, entsperren Sie diese, statt eine zweite anzulegen.",
        onboarding_privacy:
          "Die Passphrase und der Tresorschlüssel werden nie gespeichert. Der Meta-Chat kann sie weder lesen noch die Kopie erstellen oder entsperren; das bleibt in den Daten-Einstellungen.",
        onboarding_setup: "Synchronisierung einrichten",
        onboarding_existing_title:
          "Für dieses Konto existiert bereits eine verschlüsselte Synchronisierung",
        onboarding_existing_intro:
          "Ein anderes Gerät speichert bereits eine verschlüsselte Kopie Ihrer Unterhaltungen, Themen, Einstellungen, Workspaces und Agenten in Ihrem SAIA-Dateisystem. Richten Sie diese Kopie auf diesem Gerät ein, um sie zu lesen — Sie benötigen die Passphrase, mit der sie erstellt wurde.",
        onboarding_existing_point_passphrase:
          "Geben Sie die Passphrase ein, mit der die Kopie auf dem anderen Gerät erstellt wurde. Ohne sie lässt sich die Kopie hier nicht lesen, und es gibt keine Wiederherstellung.",
        onboarding_existing_point_nothing:
          "Von diesem Gerät wird nichts hochgeladen, bis Sie diese Kopie entsperrt haben, und Sie können die Synchronisierung jederzeit ausschalten.",
        onboarding_existing_setup: "Auf diesem Gerät einrichten",
        onboarding_later: "Jetzt nicht",
        onboarding_footer:
          "Sie finden dies später unter Benutzereinstellungen → Daten → Serversynchronisierung.",
        missing_passphrase: "Geben Sie die Passphrase ein.",
        mismatch: "Die Passphrasen stimmen nicht überein.",
        session_expired: "Der Tresor wurde gesperrt. Geben Sie die Passphrase erneut ein.",
        error: "Synchronisierung fehlgeschlagen: {{error}}",
      },
    },
    clear_data_button: "Alle lokalen Daten löschen",
    import_data_button: "Daten importieren",
    export_data_button: "Daten exportieren",
    memory: {
      title: "Erinnerungen",
      description:
        "Verwalten Sie Ihre persönlichen Erinnerungen, die der KI helfen, wichtige Details über Sie zu behalten. Sie haben derzeit {{count}} Erinnerungen gespeichert.",
      manage: "Erinnerungen verwalten",
      groups: {
        title: "Erinnerungsgruppen",
        description:
          "Gruppieren Sie Erinnerungen wie Ordner. Die Standardgruppe wird verwendet, sofern in einem Chat keine andere Gruppe ausgewählt ist.",
        default_name: "Standard",
        default_label: "Standardgruppe",
        default_badge: "Standard",
        name_placeholder: "Name der neuen Gruppe",
        add: "Hinzufügen",
        rename: "Gruppe umbenennen",
        delete: "Gruppe löschen",
      },
    },
    logout: "Abmelden",
  },
  // Import Persona Modal
  persona: {
    selectPersona: "Persona auswählen",
    browsePersonas: "KI-Personas durchsuchen und importieren",
    personas: "Personas",
    back: "Zurück",
    errorLoading: "Fehler beim Laden der Personas",
    retry: "Erneut versuchen",
    noPersonas: "Keine Personas in diesem Ordner gefunden",
    configuration: "Persona-Konfiguration",
    folder: "Ordner",
    createOwn: "Eigene erstellen",
    importFromClipboard: "Aus Zwischenablage",
    importFromClipboardErrorInvalidJson:
      "Import aus Zwischenablage fehlgeschlagen. Kein gültiges JSON gefunden.",
    importFromClipboardErrorInvalidPersona:
      "Import aus Zwischenablage fehlgeschlagen. Ungültige Persona-Daten.",
    personaLibrary: "Persona-Bibliothek",
    categories: "Kategorien",
    quickImport: "Schnellimport",
    selectFolder: "Keine Kategorie ausgewählt",
    selectFolderDescription:
      "Wählen Sie eine Kategorie aus der Seitenleiste, um Personas anzuzeigen",
    emptyFolder: "Dieser Ordner ist leer",
    workspaceSources: "Aus Workspaces",
    workspace_origin: "Aus Workspace: {{name}}",
    workspaceSourcesEmpty: "Lege in einem Workspace den Ordner personas/ an und darin eine JSON-Persona-Datei mit einem messages-Array sowie optional title, model und Tool-Einstellungen. Sie erscheint hier automatisch. Eine Workspace- oder Chat-AGENTS.md wird ebenfalls angeboten.",
    categoryCount: "{{folders}} Kategorien • {{files}} Personas",
    chat_label: "Persona-Chat",
    category_label: "Kategorie",
    startChat: "Chat starten",
    startChatWith: "Chat mit {{title}} starten",
    startingChat: "Wird gestartet…",
    startError: "Diese Persona konnte nicht geladen werden. Bitte versuchen Sie es erneut.",
  },
  course: {
    title: "Kurs",
    help: "Hilfe",
    badge: "Kurs",
    open_course: "Kurs öffnen",
    open_named: "Kurs {{title}} öffnen",
    banner_label: "Kurs-Chat",
    loading: "Kurs wird geladen…",
    load_error: "Der Kurs konnte nicht geladen werden.",
    load_error_detail: "Details:",
    not_a_course: "Diese Persona ist kein Kurs.",
    retry: "Erneut versuchen",
    chat_error: "Der Kurs-Chat konnte nicht gestartet werden.",
    start_chat: "Kurs-Chat starten",
    starting_chat: "Wird gestartet…",
    mode_label: "Ansicht",
    mode_learn: "Lernen",
    mode_review: "Prüfen",
    role_label: "Ansicht als",
    role_student: "Studierendensicht",
    role_trainer: "Lehrendensicht",
    role_student_hint: "Lernansicht: Skills, Quiz und Lernseiten.",
    tabs_label: "Kursbereiche",
    tab_skills: "Skills",
    tab_tree: "Skillbaum",
    tab_path: "Lernpfad",
    tab_session: "Üben",
    tab_mistakes: "Fehlernotizbuch",
    tab_quiz: "Quiz",
    tab_lernseiten: "Lernseiten",
    tab_material: "Kursmaterial",
    tab_analytics: "Auswertung",
    tab_skills_review: "Skills (Prüfansicht)",
    tab_quiz_review: "Quiz (Prüfansicht)",
    tab_lernseiten_review: "Lernseiten (Prüfansicht)",
    stat_topics: "{{n}} Themen",
    stat_skills: "{{n}} Skills",
    stat_questions: "{{n}} Fragen",
    stat_lernseiten: "{{n}} Lernseiten",
    skills: {
      search: "Skills durchsuchen",
      empty: "Keine Skills gefunden.",
      questions: "{{n}} Fragen",
      needs: "Braucht: {{names}}",
      lernseite: "Lernseite",
      open_lernseite: "Lernseite öffnen",
      quiz: "Üben",
      chat: "Fragen",
      chat_about: "Den Kurs-Tutor zu diesem Skill fragen",
      chat_prompt:
        "Erkläre mir den Skill „{{name}}“ aus diesem Kurs.\n\n{{description}}",
      level_unavailable: "Kein Niveau verfügbar",
    },
    learning_review: {
      title: "Lernseiten",
      description:
        "Klicken Sie auf eine Lernseite, um sie in der Vorschau zu öffnen. Die Spalten zeigen, wie oft und von wie vielen Lernenden sie geöffnet wurde.",
      stats_unavailable: "Die Nutzungsstatistik ist derzeit nicht verfügbar.",
      page: "Seite",
      material_usage: "Nutzung des Kursmaterials",
      views_learners: "{{views}} Aufrufe · {{learners}} Lernende",
      preview_hint: "Wählen Sie eine Lernseite, um sie hier anzuzeigen.",
    },
    gaps: {
      title: "Inhaltslücken",
      description:
        "{{pages}} Skills brauchen noch eine Lernseite, {{questions}} eine Quizfrage. Die Liste lässt sich für das Kursteam exportieren.",
      export: "CSV exportieren",
      none: "Jeder Skill hat eine Lernseite und mindestens eine Frage.",
      page: "Keine Lernseite",
      questions: "Keine Frage",
    },
    planner: {
      title: "Kursplaner",
      description:
        "Prüfungen und nächste Schritte über alle Kurse. Liegt in diesem Browser; der Kurs-Meta-Chat liest und schreibt dieselben Einträge.",
      notes: "Notiz",
      notes_placeholder: "Fokus, Prüfungsform, offene Fragen…",
      add_exam: "Prüfung eintragen",
      exam_title: "Prüfung oder Frist",
      date: "Datum",
      add_action: "What's next",
      action_text: "Nächster Schritt",
      due: "Fällig",
      course: "Kurs",
      all_courses: "Alle Kurse",
      add: "Hinzufügen",
      upcoming: "Demnächst",
      empty: "Noch nichts geplant.",
      mark_done: "Als erledigt markieren",
      remove: "Entfernen",
      no_date: "ohne Datum",
      days_left: "{{n}} Tage",
      overdue: "{{n}} Tage überfällig",
      exam_row: "Prüfung: {{title}}",
    },
    meta: {
      title: "Kurs-Meta",
      subtitle: "Plan über alle Kurse",
      banner_description:
        "Frag über alle Kurse gemeinsam: was jetzt dran ist, wie ein Prüfungstermin passt, welcher Kurs Aufmerksamkeit braucht. Prüfungen und nächste Schritte trägst du hier oder im Planer ein; alles bleibt in diesem Browser.",
      open_planner: "Planer",
      no_model: "Für den Kurs-Meta-Chat ist kein Modell konfiguriert.",
      error: "Der Kurs-Meta-Chat konnte nicht antworten.",
      saved: "Kursplaner aktualisiert.",
      suggestion_course_fallback: "meinen Kursen",
      suggestion_progress: "Was kann ich schon bei {{course}}?",
      suggestion_progress_prompt:
        "Was kann ich bei {{course}} schon? Nenne mir die Skills mit meinem Niveau.",
      suggestion_week: "Was ist diese Woche dran?",
      suggestion_week_prompt:
        "Was ist diese Woche über meine Kurse hinweg fällig? Nutze den Planer und die Fristen.",
      suggestion_attention: "Welcher Kurs braucht Aufmerksamkeit?",
      suggestion_attention_prompt:
        "Welcher meiner Kurse braucht gerade Aufmerksamkeit, und was sollte ich zuerst tun?",
    },
    plan: {
      goal: "Prüfungs-/Zieldatum",
      weekly: "Sessions / Woche",
      days_left: "Noch {{n}} Tage",
      goal_passed: "Zieldatum vorbei",
      continue: "Weiterlernen",
      last_session: "Letzte Session: {{date}}",
    },
    session: {
      title: "Adaptive Übung",
      description:
        "Fünf Fragen aus Ihrem Profil: schwache und fällige Skills zuerst, dann neues Material.",
      description_skill: "Fünf Fragen zu {{skill}}, aus Ihrem Profil gewählt.",
      close: "Zurück",
      start: "{{n}} Fragen starten",
      size: "Fragen",
      confidence: "Wie sicher bist du?",
      confidence_sure: "Sicher",
      confidence_unsure: "Unsicher",
      loading: "Nächste Frage wird gewählt…",
      progress: "Frage {{current}} von {{total}}",
      next: "Nächste Frage",
      finish: "Beenden",
      summary: "{{correct}} von {{total}} richtig",
      wrong_hint:
        "Falsche Antworten liegen im Fehlernotizbuch; dort können Sie sie wiederholen.",
      again: "Noch einmal üben",
      empty: "Für diese Auswahl ist keine Frage verfügbar.",
    },
    mistakes: {
      title: "Fehlernotizbuch",
      description:
        "Falsch beantwortete Fragen aus diesem Browser. Wiederholen Sie sie hier; „Erledigt“ entfernt eine Frage.",
      retry_all: "Alle wiederholen ({{n}})",
      retry_due: "Jetzt fällig ({{n}})",
      due_now: "jetzt fällig",
      scheduled: "nächste Wiederholung {{date}}",
      retry_one: "Wiederholen",
      resolve: "Erledigt",
      clear: "Notizbuch leeren",
      empty: "Keine falschen Antworten gespeichert. Gut so.",
      no_skill: "Kein Skill zugeordnet",
    },
    skill_detail: {
      material_title: "Kursmaterial zu diesem Skill",
      all_material: "Alles Kursmaterial",
      material_loading: "Material wird geladen…",
      material_error: "Das Material konnte nicht geladen werden.",
      material_empty: "Zu diesem Skill ist noch kein Material verschlagwortet.",
      focus: "An diesem Skill arbeiten",
    },
    path: {
      title: "Lernpfad",
      description:
        "Aus Ihren Niveaus und dem Voraussetzungsgraphen: neues Material erst nach seinen Voraussetzungen, fällige Wiederholungen zuerst und ein Skill, den Sie selbst wählen.",
      intent_label: "Was möchten Sie tun?",
      intent_auto: "Empfehlung",
      intent_weak: "An Schwächen arbeiten",
      intent_new: "Neues lernen",
      intent_strengthen: "Festigen",
      intent_focus: "Skill wählen",
      choose_skill: "Skill, an dem Sie arbeiten möchten",
      choose_skill_empty: "Skill wählen",
      empty:
        "Gerade ist nichts bereit. Üben Sie einen Skill oder lassen Sie sich einen vom Tutor erklären.",
      start: "Starten",
      details: "Details",
      reason_new: "Neuer Skill in {{topic}}; die Voraussetzungen sind bereit.",
      reason_review_due: "Zur Wiederholung fällig in {{topic}}.",
      reason_weak: "Diesen {{topic}}-Skill festigen.",
      reason_practice: "Diesen {{topic}}-Skill üben.",
      reason_prerequisite: "Voraussetzung für den gewählten Skill.",
      reason_chosen: "Ihr gewählter Skill.",
    },
    tree: {
      topic_filter: "Thema",
      all_topics: "Alle Themen",
      legend: "{{nodes}} Skills · {{edges}} Voraussetzungen",
      hint: "Wählen Sie einen Skill, um seine Voraussetzungen und die verfügbaren Aktionen zu sehen.",
      legend_strong: "Stark",
      legend_progress: "In Arbeit",
      legend_weak: "Übungsbedarf",
      legend_not_started: "Nicht begonnen",
      show_all: "Alle Skills zeigen",
      view_tree: "Baum",
      view_list: "Liste",
      aria_node: "{{name}}, {{level}}",
      unlocked: "{{n}} von {{total}} Skills freigeschaltet",
      locked_hint: "{{n}} weitere werden bei 4/10 in ihren Voraussetzungen freigeschaltet.",
      clear: "Auswahl aufheben",
      empty: "Für diesen Kurs sind noch keine Skills zum Darstellen hinterlegt.",
    },
    quiz: {
      empty: "Für diesen Filter sind keine Fragen vorhanden.",
      filter_label: "Skill:",
      all_skills: "Alle Skills",
      progress: "Frage {{current}} von {{total}}",
      question_label: "Antwort",
      sample_answer: "Musterantwort",
      open_note:
        "Offene Fragen werden nicht automatisch bewertet. Vergleichen Sie Ihre Antwort mit der Musterantwort.",
      correct: "Richtig.",
      incorrect: "Noch nicht richtig.",
      explanation: "Erklärung",
      check: "Prüfen",
      show_solution: "Lösung zeigen",
      reset: "Zurücksetzen",
      previous: "Zurück",
      next: "Weiter",
      type_single: "Eine Antwort",
      type_multiple: "Mehrere Antworten",
      type_open: "Offene Frage",
    },
    material_chat: {
      suggestion_progress: "Was kann ich schon?",
      suggestion_progress_prompt:
        "Was kann ich in diesem Kurs schon? Nenne mir die Skills mit meinem Niveau.",
      suggestion_next: "Was als Nächstes?",
      suggestion_next_prompt:
        "Was sollte ich in diesem Kurs als Nächstes lernen, und warum?",
      suggestion_explain: "Offenes Thema erklären",
      suggestion_explain_prompt:
        "Erklär mir ein Thema aus diesem Kurs, das ich noch nicht sicher beherrsche, in drei Sätzen.",
    },
    quiz_chat: {
      button: "Nach einer Quizfrage fragen",
      prompt: "Gib mir bitte eine Beispiel-Quizfrage aus diesem Kurs zum Üben.",
      block_error: "Diese Quizfrage konnte nicht geladen werden.",
      block_missing: "Diese Frage gehört nicht mehr zum Kurs.",
      block_loading: "Quizfrage wird geladen…",
    },
    page_chat: {
      button: "Lernseite anzeigen",
      prompt: "Zeig mir bitte eine Beispiel-Lernseite aus diesem Kurs.",
      block_loading: "Lernseite wird geladen…",
      block_error: "Diese Lernseite konnte nicht geladen werden.",
      block_missing: "Diese Lernseite gehört nicht mehr zum Kurs.",
    },
    lernseiten: {
      title: "Lernseiten",
      description:
        "Interaktive Erklärungen, die einen Skill Schritt für Schritt aufbauen.",
      empty: "Für diesen Kurs sind noch keine Lernseiten hinterlegt.",
      loading: "Lernseite wird geladen…",
      load_error: "Die Lernseite konnte nicht geladen werden.",
      belongs_to: "Gehört zu: {{name}}",
      unknown_skill: "Kein Skill zugeordnet",
      close: "Schließen",
      complete: "Als gelesen markieren",
      pick: "Wählen Sie oben eine Lernseite aus.",
    },
    progress: {
      title: "Kompetenzen",
      overall: "Gesamtniveau",
      loading: "Niveaus werden geladen…",
      load_error: "Der Lernfortschritt konnte nicht geladen werden.",
      retry: "Niveaus neu laden",
      range: "{{min}}–{{max}}",
      not_started: "noch nicht begonnen",
      range_label:
        "Kompetenzspanne {{range}}; {{practiced}} von {{total}} Skills geübt",
      range_hint:
        "Spanne der Unterkompetenzen: {{range}}. {{practiced}} von {{total}} geübt.",
      consent_required:
        "Für Skill-Niveaus ist die Einwilligung „Inhalte von Chats und Dokumenten“ nötig. Sie lässt sich unter Datenschutz → Einwilligungen erteilen; der Kurs funktioniert auch ohne.",
    },
    material: {
      title: "Kursmaterial",
      description:
        "Die Dateien der mit diesem Kurs verlinkten Arcanas mit ihren Tags. Öffnen Sie eine Sammlung, um eine Datei zu lesen oder herunterzuladen.",
      empty: "Dieser Kurs ist mit keiner Arcana für Kursmaterial verlinkt.",
      loading: "Kursmaterial wird geladen…",
      load_error: "Das Kursmaterial konnte nicht geladen werden.",
      not_available: "Diese Arcana ist im Dokumentendienst nicht verfügbar.",
      no_files: "Diese Arcana enthält keine Dateien.",
      no_tags: "Keine Tags",
      open_collection: "Sammlung öffnen",
      retry: "Neu laden",
      preview: "Datei ansehen",
      preview_error: "Die Datei konnte nicht geöffnet werden: {{reason}}",
    },
    analytics: {
      description:
        "Aggregierte Teilnahme, Bewertung und Fragenqualität aus saia-gaia. Es werden keine Identitäten von Lernenden angezeigt.",
      loading: "Kursauswertung wird geladen…",
      load_error: "Die Auswertung konnte nicht geladen werden.",
      retry: "Erneut laden",
      participants: "Teilnehmende",
      attempts: "Versuche",
      correct_rate: "Richtig",
      average_level: "Ø Niveau",
      skills: "Skills",
      heatmap_title: "Themen-Heatmap",
      heatmap_description:
        "Ø-Niveau, Richtigquote und Materialnutzung je Thema; schwächste Themen zuerst.",
      export_csv: "CSV exportieren",
      score_bands: "Niveauverteilung",
      band: "{{min}}–{{max}}",
      no_participants: "Noch keine Teilnahme.",
      skills_title: "Kompetenzen",
      skills_description:
        "Nach schwächstem Durchschnitt sortiert; eine Kompetenz anklicken, um ihre Fragen zu filtern.",
      skill: "Kompetenz",
      students: "Lernende",
      clear_filter: "Filter löschen",
      filter_skill: "Fragen zu {{name}} filtern",
      questions_title: "Fragenqualität",
      questions_description:
        "Richtigquote und Nutzung je Frage. „Zu leicht“, „zu schwer“ und „gut“ beruhen auf der Richtigquote; bei wenigen Antworten ist noch keine Aussage möglich.",
      question: "Frage",
      served: "Ausgegeben",
      quality: "Qualität",
      quality_filter: "Qualität",
      quality_all: "Alle",
      quality_good: "Gut",
      quality_too_easy: "Zu leicht",
      quality_too_hard: "Zu schwer",
      quality_insufficient: "Zu wenige Antworten",
      sort: "Sortierung",
      sort_quality: "Auffällige zuerst",
      sort_attempts: "Meistgenutzt",
      sort_correct: "Niedrigste Richtigquote",
      search_questions: "Fragen durchsuchen",
      no_questions: "Keine Fragen für diesen Filter.",
      served_attempts: "{{served}} ausgegeben · {{attempts}} beantwortet",
      correct_answer: "richtig",
      answer_distribution: "Wo Lernende klicken",
      selected_share: "{{count}}× gewählt ({{percent}} %)",
      close: "Schließen",
      practice_skill: "Kompetenz üben",
      small_cohort:
        "Es haben weniger als fünf Lernende teilgenommen. Zählwerte werden gezeigt, Quoten und Korrelationen zum Schutz Einzelner zurückgehalten.",
      distractor_hint:
        "Antwort {{letter}} ist die meistgewählte falsche Option ({{percent}} % der Versuche).",
      review_label: "Prüfung",
      review_open: "Offen",
      review_ok: "In Ordnung",
      review_rewrite: "Überarbeiten",
      review_retire: "Ausmustern",
      review_note: "Notiz für das Kursteam",
      review_save: "Prüfung speichern",
      review_saved: "Gespeichert",
      material_usage_title: "Lernseiten- und Materialnutzung",
      material_usage_description:
        "Wie oft Lernende eine Lernseite oder eine Kursmaterialdatei geöffnet haben. Gezählt werden nur Aufrufe, nie der Inhalt.",
      material_item: "Eintrag",
      material_kind: "Art",
      material_kind_lernseite: "Lernseite",
      material_kind_material: "Kursmaterial",
      views: "Aufrufe",
      completed: "Abgeschlossen",
      learners: "Lernende",
      last_viewed: "Zuletzt geöffnet",
      no_usage: "Noch keine Nutzung erfasst.",
      correlation_title: "Lernpfad, Material und Ergebnisse",
      correlation_description:
        "Je Skill in der Reihenfolge des Lernpfads: Materialnutzung, Quizergebnisse und die Richtigquote von Lernenden mit Material gegenüber denen ohne. Die Korrelation ist ein Hinweis, kein Beweis.",
      correlation_value: "Material ↔ Richtigquote: r = {{value}}",
      correlation_not_enough: "Noch zu wenige Daten für eine Korrelation",
      path_position: "Pfad",
      material_views_short: "Aufrufe / Lernende",
      viewer_rate: "Mit Material",
      non_viewer_rate: "Ohne Material",
      lift: "Unterschied",
    },
    review: {
      description:
        "Die Prüfansicht zeigt die Lösungen und die Abdeckung des Kurses. Sie ist für Lehrende gedacht, nicht zum Üben.",
      coverage: "Abdeckung",
      skills_with_lernseite: "{{with}} von {{total}} Skills haben eine Lernseite.",
      questions_by_type:
        "{{single}} Einzelwahl, {{multiple}} Mehrfachwahl, {{open}} offene Fragen.",
      no_explanations:
        "Keine Frage hat eine Erklärung; nach dem Prüfen erscheint nur richtig/falsch.",
      missing: "Für diesen Kurs ist keine Prüfansicht hinterlegt.",
      loading: "Prüfansicht wird geladen…",
      load_error: "Die Prüfansicht konnte nicht geladen werden.",
    },
  },
  courses: {
    section_title: "Kurse",
    tooltip:
      "Deine abonnierten Kurse. Öffne einen Kurs, um mit seinen Skills, dem Quiz und den Lernseiten zu lernen. Mit + abonnierst du einen weiteren Kurs.",
    add: "Kurs abonnieren",
    add_empty: "Ersten Kurs abonnieren",
    loading: "Kurse werden geladen…",
    load_error: "Kurse konnten nicht geladen werden: {{error}}",
    retry: "Erneut versuchen",
    options: "Kursoptionen",
    open: "Kurs öffnen",
    collapse: "Kurs einklappen",
    expand: "Kurs ausklappen",
    unsubscribe: "Abo beenden",
    unsubscribe_warning:
      "Beim Beenden des Abos von „{{title}}“ werden alle Kurs-Chats dieses Kurses gelöscht. Das kann nicht rückgängig gemacht werden.",
    unsubscribe_confirm: "Abo beenden und Chats löschen",
    subscribe_title: "Kurs abonnieren",
    subscribe_hint:
      "Wähle einen Kurs aus der Persona-Bibliothek. Er erscheint in der Seitenleiste und öffnet sich auf seiner eigenen Kursseite.",
    search_placeholder: "Kurse durchsuchen",
    subscribe: "Abonnieren",
    subscribed: "Abonniert",
    no_results: "Kein Kurs passt zu deiner Suche.",
    none_available: "Zurzeit sind keine Kurse verfügbar.",
    subscribed_to: "Kurs „{{title}}“ abonniert.",
    unsubscribed_from: "Abo für „{{title}}“ beendet.",
    meta: "Kurs-Meta",
    meta_hint: "Plan über alle Kurse",
  },
  // Memory Modal
  memory: {
    userMemory: "Erinnerungen",
    userMemoryGroup: "Erinnerungen (Gruppe: {{group}})",
    memoryCount_one: "{{count}} Erinnerung gespeichert",
    memoryCount_other: "{{count}} Erinnerungen gespeichert",
    addNew: "Neue Erinnerung hinzufügen",
    add: "Hinzufügen",
    savedMemories: "Gespeicherte Erinnerungen",
    deleteAll: "Alle löschen",
    noMemories: "Noch keine Erinnerungen gespeichert.",
    addFirst: "Fügen Sie oben Ihre erste Erinnerung hinzu!",
    save: "Speichern",
    cancel: "Abbrechen",
    created: "Erstellt: {{date}}",
    edit: "Bearbeiten",
    delete: "Löschen",
    clearAllTitle: "Alle Erinnerungen löschen",
    clearAllWarning:
      "Sind Sie sicher, dass Sie alle {{count}} Erinnerungen löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden und entfernt dauerhaft alle Ihre gespeicherten Erinnerungen.",
    warningTitle: "Warnung",
    warningText:
      "Sie verlieren alle persönlichen Erinnerungen, die der KI helfen, Ihre Präferenzen und Ihren Kontext zu verstehen. Erwägen Sie, sie zuerst zu exportieren, falls erforderlich.",
    dontShowAgain: "Diese Warnung nicht mehr anzeigen",
    clearAll: "Alle Erinnerungen löschen ({{count}})",
  },
  // Export Conversation Modal
  export_conversation: {
    title: "Exportoptionen",
    json: "JSON-Datei",
    pdf: "PDF-Datei",
    text: "TXT-Datei",
    export: "Exportieren",
    export_settings: "Modell und Optionen einbeziehen",
    export_files: "Dateien einbeziehen",
    export_arcana: "Arcana-Details einbeziehen",
    export_mcp_servers: "MCP-Server einbeziehen",
  },
  // Rename Conversation Modal
  rename_conversation: {
    title: "Chat umbenennen",
    enter_name: "Chat-Titel eingeben",
    alert_empty: "Titel ist erforderlich",
  },
  // Delete Conversation Modal
  delete_conversation: {
    title: "Chat löschen",
    description: "Sind Sie sicher, dass Sie diesen Chat löschen möchten?",
  },
  // Share Settings Modal
  share_settings: {
    description:
      "Mit dieser Funktion wird ein Link erstellt, der Ihr Modell, den Systemprompt und Ihre Einstellungen (einschließlich Tool-Konfiguration) enthält. Jeder Benutzer, der diesen Link öffnet, kann dieselbe Konfiguration in seinen eigenen Unterhaltungen verwenden. Ihr Gesprächsverlauf wird nicht freigegeben.",
    warn_arcana:
      "Warnung: Die Weitergabe von arcana-Details kann die in arcana hochgeladenen Daten gefährden.",
    warn_mcp:
      "Warnung: Die Weitergabe eines MCP-Servers kann dazu führen, dass Eingaben oder Daten beim Einsatz von MCP an diesen Server gesendet werden.",
  },
  // Help modals
  onboarding: {
    experience: {
      title: "Wie viel möchten Sie sehen?",
      intro:
        "Chat AI kann einfach bleiben oder Arbeitsbereiche, Integrationen und Bearbeitungsfunktionen zeigen. Sie können dies jederzeit über das Stufen-Symbol in der Seitenleiste oder unter Einstellungen → Erfahrungsstufe ändern.",
      stay: "Bei Einfach bleiben",
      footer:
        "Ihre Wahl ändert nur die Sichtbarkeit. Eine Installation oder Einrichtung kann die Optionen weiterhin einschränken.",
    },
  },
  help: {
    experience: {
      title: "Was jede Erfahrungsstufe zeigt",
      intro:
        "Eine Stufe ist eine Ansichts-Voreinstellung. Sie ändert, was sichtbar ist und welche Bereiche bearbeitet werden dürfen; sie gewährt keine Rechte, und ein Modul, eine Marken-Einschränkung oder eine Kursrolle kann eine Option weiterhin entfernen.",
      beginner_chat: "Chats und Themen, ohne die Integrationsbereiche.",
      beginner_defaults:
        "Folgevorschläge und Zeitstempel sind an; die Standard-Erinnerungsgruppe ist fest.",
      beginner_hidden:
        "Keine Darstellung, Verschlüsselung, Daten, Werkzeuge, Dateien oder Agentenmodus.",
      intermediate_adds:
        "Ergänzt Arbeitsbereiche, Darstellung, Verschlüsselung, Daten, Werkzeuge und den Dateibereich.",
      intermediate_readonly:
        "Arcanas und MCP-Server sind sichtbar, aber schreibgeschützt; Agenten bleiben ausgeblendet.",
      intermediate_agentic:
        "Der Agentenmodus ist an und fest; Temperatur und Top-p bleiben ausgeblendet.",
      advanced_adds:
        "Ergänzt Agenten, die Bearbeitungsschalter und die Auswahl der sichtbaren Oberfläche.",
      advanced_edits:
        "Arcanas, MCP-Server und Agenten werden wieder bearbeitbar.",
      advanced_sampling:
        "Ergänzt den Agentenmodus-Schalter, Temperatur/Top-p und den Titel-Schalter.",
      footer:
        "Die Stufe blendet nur aus. Die Berechtigungen der Dienste und die Regeln der Installation bleiben maßgeblich.",
    },
    title: "Hilfe",
    choiceproposer:
      "Wenn diese Option aktiviert ist, zeigt Chat AI nach jeder Antwort passende Folgevorschläge an. Diese Einstellung gilt für alle Unterhaltungen auf diesem Gerät.",
    arcana:
      "Arcana ist eine einzigartige Funktion unseres Dienstes, die das LLM mit spezialisiertem Wissen ausstattet. Wenn Sie eine gültige Arcana-ID und den entsprechenden Schlüssel eingeben, erhält das LLM Zugriff auf das in dieser Arcana enthaltene Wissen. Dies ermöglicht es dem Modell, Antworten zu generieren, die besser informiert und relevanter für Ihre Bedürfnisse sind. Lassen Sie das Feld für die ID leer, um das Modell ohne spezialisiertes Wissen zu verwenden.",
    mcp: "Bitte geben Sie die URL Ihres MCP (Model Context Protocol) Servers ein (z. B. https://...). Der MCP-Server ist ein Dienst, der der Chat-AI zusätzliche Werkzeuge, Datenquellen oder Verarbeitungskapazitäten bereitstellen kann, die über ihr eingebautes Wissen hinausgehen. Durch die Verbindung mit dem angegebenen MCP-Server kann die KI mit externen Systemen interagieren, aktuelle oder spezialisierte Informationen abrufen und benutzerdefinierte Aufgaben entsprechend den angebotenen Funktionen ausführen.",
    models:
      "Chat AI bietet Zugriff auf eine Palette von state-of-the-art Large Language Models (LLMs), jedes mit eigenen Fähigkeiten und Leistungsmerkmalen. Dies ermöglicht es Ihnen, den Modelltyp auszuwählen, der am besten Ihren Forschungszielen und Anforderungen entspricht.\
      Größere Modelle bieten typischerweise höhere Antwortqualitäten, aber haben aufgrund ihrer erhöhten Komplexität längere Antwortzeiten. Umgekehrt bieten kleinere Modelle schnellere Antwortzeiten, mögen jedoch einige Genauigkeit und Tiefe opfern. Mit der Liste der verfügbaren Modelle können Sie Abwägungen zwischen Antwortqualität und Geschwindigkeit treffen, um Ihren spezifischen Bedürfnissen gerecht zu werden. Für weitere Einzelheiten",
    reasoning:
      "Die Reasoning-Einstellung bestimmt, wie tief das Modell Informationen verarbeitet und analysiert, bevor es eine Antwort generiert. Ein höherer Reasoning-Aufwand bedeutet, dass das Modell mehr Zeit darauf verwendet, den Kontext sorgfältig zu prüfen, mögliche Interpretationen abzuwägen und seinen internen Denkprozess zu verfeinern, um eine präzisere, differenziertere und besser strukturierte Antwort zu erzeugen. Ein niedrigerer Reasoning-Aufwand priorisiert Geschwindigkeit über Tiefe, was zu schnelleren, aber möglicherweise weniger gründlichen Antworten führt. Passen Sie diese Einstellung an, je nachdem, ob Sie schnelle Antworten oder sorgfältig ausgearbeitete, hochwertige Ergebnisse benötigen.",
    memory:
      "Erinnerungen sind eine globale Einstellung für alle Unterhaltungen auf diesem Gerät. 'Keine' verwendet keine gespeicherten Erinnerungen. 'Abrufen' nutzt gespeicherte Erinnerungen für persönlichere Antworten. 'Lernen' speichert zusätzlich relevante neue Details aus Ihren Unterhaltungen. Erinnerungen werden ausschließlich in Ihrem Browser gespeichert.",
    system_prompt:
      "Der Systemprompt ist ein spezieller Befehl oder eine Anweisung, die zu Beginn eines Gesprächs gegeben wird, um den Ton, den Kontext oder die Einschränkungen für unsere Interaktion festzulegen. Damit wird das Verhalten des Modells gelenkt und sichergestellt, dass es auf hilfreiche und angemessene Weise reagiert.",
    temperature:
      "Eine niedrige Temperatur (z. B. 0-1) erzeugt vorhersehbarere und logischere Antworten, während höhere Temperaturen (z. B. über 1) die Möglichkeit kreativerer und unkonventionellerer Antworten erhöhen. Sie können die Temperatureinstellung anpassen, um verschiedene Stufen der Vorhersagbarkeit und Kreativität zu erreichen.",
    tools:
      "Tools sind eine neue und experimentelle Funktion, die darauf ausgelegt ist, die Fähigkeiten von Chat-AI zu erweitern. Sie ermöglichen dem Modell, zusätzliche Aktionen auszuführen oder auf weitere Ressourcen zuzugreifen, um nützlichere, genauere oder spezialisierte Antworten zu liefern. Zu den aktuellen Tools gehören Arcana, Arcana Tools, Websuche, Bild- und Audioerzeugung und MCP-Server. Mit Arcana Tools kann der Assistent Arcana-Sammlungen, ihre Dateien, Indizes und Freigaben verwalten. Da sich diese Funktion noch in Entwicklung befindet, können sich Funktionsumfang und verfügbare Tools im Laufe der Zeit ändern.",
    web_search:
      "Das Websuche-Werkzeug ermöglicht es der KI, aktuelle Informationen aus dem Internet abzurufen, um ihre Antworten zu verbessern. Wenn es aktiviert ist, kann die KI auf Grundlage Ihrer Frage und des gesamten Gesprächsverlaufs Suchanfragen erstellen, diese an eine Suchmaschine (wie z. B. Google) senden und die erhaltenen Ergebnisse nutzen, um genauere und aktuellere Antworten zu geben. Dies ist besonders nützlich bei Themen, bei denen aktuelle oder sich schnell ändernde Informationen wichtig sind.",
    top_p:
      "top_p ist ein Schieberegler von 0 bis 1, der den Gesamtbestand der Wahrscheinlichkeiten anpasst, die für das nächste Token in Betracht gezogen werden. Ein top_p von 0,1 würde bedeuten, dass nur die oberen 10% der kumulativen Wahrscheinlichkeiten berücksichtigt werden. Die Variation von top_p hat einen ähnlichen Effekt auf Vorhersagbarkeit und Kreativität wie die Temperatur.",
  },
  model_selector: {
    change_model: "Modell wechseln",
    locked: "Das Modell wird von Ihrer Einrichtung vorgegeben",
    unavailable:
      "Das vorgegebene Modell ist auf diesem Server nicht verfügbar. Bitte wenden Sie sich an die Administration.",
    docs_hint_text: "Unsicher, welches Modell Sie wählen sollen?",
    docs_hint_link: "Lesen Sie die Modellübersicht.",
    scope_filter: "Modelle filtern",
    scope_all: "Alle Modelle",
    scope_internal: "Nur interne",
    scope_external: "Nur externe",
  },
  // Tour
  tour: {
    welcome_message: "Willkommen bei {{app}}",
    start_tour: "Tour starten",
    skip_tour: "Tour überspringen",
    description:
      "Klicken Sie auf die Schaltfläche unten, um die geführte Tour zu starten und die neue Benutzeroberfläche zu erkunden.",
    prompt: 
      "Geben Sie hier einfach Ihre Nachricht ein, um die Unterhaltung mit Chat AI zu starten. Sie können Dateien anhängen; das Modell wird sie verwenden, sofern der Dateityp unterstützt wird.",
    model:
      "Wählen Sie hier das Modell zum Chatten. Jedes Modell hat eigene Stärken, Geschwindigkeit und Denkoptionen.",
    sidebar:
      "Erstellen, durchsuchen und ordnen Sie hier Ihre Chats — mit Themen, Personas und Workspaces, die Chats, Agenten und Dateien an einem Ort bündeln.",
    sidebar_no_workspaces:
      "Erstellen, durchsuchen und ordnen Sie hier Ihre Chats — mit Themen und vordefinierten Personas.",
    chatty:
      "Chatty, der Hilfe-/Meta-Assistent, beantwortet Fragen zu Chat AI selbst: Funktionen, Einstellungen und Anleitungen.",
    settings:
      "Passen Sie hier die Unterhaltungseinstellungen an: System-Prompt, Temperatur, Top_p, Denkstufe und GWDG-Tools wie Arcana, Bildgenerierung und Websuche.",
    profile:
      "Öffnen Sie Ihr Profil, um Einstellungen festzulegen, gespeicherte Erinnerungen zu verwalten und Ihre Daten zu exportieren oder zu löschen.",
    interface:
      "In dieser Ecke können Sie das Design und die Sprache von Chat AI wechseln.",
    memory: {
      off: "Memory - None: Chat AI erinnert sich an nichts aus früheren Gesprächen, wie zuvor.",
      recall:
        "Recall: Chat AI kann relevante Erinnerungen über Sie aus früheren Gesprächen nutzen, erinnert sich aber an nichts aus dem aktuellen Gespräch.",
      on: "Learn: Chat AI lernt aktiv Dinge über Sie aus dem aktuellen Gespräch und ruft auch Erinnerungen ab, die sie zuvor gesammelt hat.",
      settings:
        "Sie können Erinnerungen jederzeit im Benutzerprofil-Panel in der oberen rechten Ecke ansehen, hinzufügen, bearbeiten und entfernen. Erinnerungen werden nur lokal in Ihrem Browser gespeichert.",
    },
    back: "Zurück",
    close: "Schließen",
    last: "Fertigstellen",
    next: "Weiter",
    skip: "Überspringen",
  },
  // Alerts and warnings
  alert: {
    mcp_unreachable: "Der MCP-Server {{url}} ist nicht erreichbar. Stellen Sie sicher, dass er läuft, oder schalten Sie ihn in den Werkzeugeinstellungen aus, um fortzufahren.",
    mcp_name_changed_title: "Name des MCP-Servers geändert",
    mcp_name_changed:
      "Der Server unter {{server}} meldet jetzt den Namen \"{{actualName}}\" statt \"{{previousName}}\". Verbinden und den gespeicherten Namen aktualisieren?",
    mcp_name_changed_connect: "Verbinden und aktualisieren",
    folder_access:
      "Der Assistent möchte den lokalen Ordner <strong>{{name}}</strong> wieder verwenden. Nach einem Neuladen muss der Zugriff erneut erlaubt werden.",
    title: "Warning",
    bad_request:
      "Fehlerhafte Anfrage wurde gesendet: Bitte löschen Sie die Konversation, versuchen Sie es innerhalb des Limits erneut, und speichern Sie Ihren Chatverlauf für spätere Zwecke.",
    clear_data:
      "Achtung! Dadurch werden alle Unterhaltungen, Anhänge und lokalen Einstellungen dauerhaft aus diesem Browser gelöscht. Exportieren Sie vorher eine Sicherung, wenn Sie sie noch benötigen. Fortfahren?",
    clear_messages:
      "Sind Sie sicher, dass alle Nachrichten gelöscht werden sollen?",
    clear_agent_history:
      "Verlauf dieses Agenten löschen? Dadurch wird die OpenCode-Sitzung gelöscht und eine neue ohne den bisherigen Kontext gestartet.",
    clear_agent_history_yes: "Verlauf löschen",
    close_chat:
      "Diesen Chat schließen? Er wird aus Ihren Unterhaltungen entfernt.",
    close_chat_yes: "Chat schließen",
    close_agent_session: "Diese Sitzung schließen? Sie wird aus OpenCode entfernt.",
    close_agent_session_yes: "Sitzung schließen",
    close_agent_group_sessions:
      "Alle {{count}} Sitzungen in „{{group}}“ schließen? Laufende Antworten werden unterbrochen und die Sitzungen aus OpenCode entfernt.",
    close_agent_group_sessions_yes: "Alle Sitzungen schließen",
    restore_agent_sessions:
      "Neue Sitzungen auf dem Agent-Server erstellen und den jeweiligen zwischengespeicherten Verlauf in ihre Anweisungen schreiben? Die alten Sitzungen werden nicht wiederhergestellt und der zwischengespeicherte Verlauf wird an den Server dieses Agenten gesendet.",
    restore_agent_sessions_yes: "Sitzungen wiederherstellen",
    regenerate_confirm:
      "Beim Regenerieren werden diese Antwort und alle nachfolgenden Nachrichten gelöscht und die aktuellen Einstellungen angewendet. Dies kann nicht rückgängig gemacht werden. Um diese Unterhaltung zu behalten, verwenden Sie stattdessen „In neuem Chat fortfahren“.",
    regenerate_yes: "Regenerieren",
    fork_confirm:
      "Die Unterhaltung wird bis zu dieser Nachricht in einen neuen Chat kopiert. Die aktuelle Unterhaltung bleibt unverändert, Sie können also eine andere Antwort oder andere Einstellungen ausprobieren, ohne etwas zu verlieren.",
    fork_yes: "Kopie erstellen",
    regenerate_fork: "Kopie",
    regenerate_fork_success: "Chat erfolgreich geforkt",
    regenerate_fork_fail: "Chat konnte nicht geforkt werden.",
    summarize_replace:
      "Dies erstellt einen neuen Chat mit einer Zusammenfassung. Ihr aktueller Chat bleibt unverändert. Fortfahren?",
    summarize_in_progress:
      "Ihre Unterhaltung wird zusammengefasst. Bitte warten Sie, während die Zusammenfassung erstellt wird.",
    no: "Nein, geh zurück",
    yes: "Ja, alles löschen",
    system_prompt_empty: "System-Prompt ist leer. Modell reagiert evtl. nicht.",
    data_security_warning: 
      "Sie verwenden ein externes Modell oder externe Tools. Ihre Nachrichten können außerhalb der GWDG verarbeitet werden. Benutzerdefinierte Einstellungen und GWDG-Tools sind möglicherweise nicht verfügbar. Bitte unterlassen Sie die Eingabe vertraulicher oder personenbezogener Daten.",
    data_security_warning_mpg:
      "Sie verwenden ein externes Modell oder externe Tools. Ihre Nachrichten können außerhalb der GWDG verarbeitet werden. Benutzerdefinierte Einstellungen und GWDG-Tools sind möglicherweise nicht verfügbar. Bitte unterlassen Sie die Eingabe vertraulicher oder personenbezogener Daten. Externe Modelle sind nur nutzbar für wissenschaftliche Beschäftigte für wissenschaftliche Arbeiten, sofern keine personenbezogenen Daten eingegeben werden.",
    data_security_notice: "Ihre Daten werden sicher innerhalb unserer Server verarbeitet. Es werden keine Informationen außerhalb der GWDG übertragen.",
    data_security_notice_e2ee:
      "Ihre Daten werden sicher innerhalb unserer Server verarbeitet. Es werden keine Informationen außerhalb der GWDG übertragen. Dieses Modell ist zusätzlich Ende-zu-Ende verschlüsselt: Ihre Nachrichten werden in diesem Browser versiegelt.",
    arcana_usage:
      "Halten Sie Temperatur auf 0 und top_p auf 0.05 für optimale Arcana-Ergebnisse",
    arcana_create_collection_prefix:
      "Erstellen Sie Ihre eigene Dokumentensammlung",
    arcana_create_collection_link: "hier",
    web_search_usage:
      "PRIVACY WARNUNG: Ihr Verlauf kann an eine Suchmaschine (z. B. Google) gesendet werden",
    mcp_usage:
      "PRIVACY WARNUNG: Ihre Daten können an externe Server gesendet werden.",
    arcana_export:
      "Warnung: Das Exportieren von Arcana-Details in eine Datei kann Ihre privaten Daten gefährden, da sie für andere zugänglich sind.",
    mcp_export:
      "Warnung: Das Exportieren von MCP-Serverdaten in eine Datei kann externe Endpunkte offenlegen und dazu führen, dass Daten an Drittanbieter-Server gesendet werden.",
    model_offline:
      "Das von Ihnen ausgewählte Modell ist derzeit offline. Durch das Anklicken von OK unten startet das Modell und wird in wenigen Minuten online sein. In der Zwischenzeit können Sie gerne ein anderes Modell auswählen.",
    session_expired:
      "Ihre Sitzung ist abgelaufen. Bitte aktualisieren Sie die Webseite.",
    unsent_files:
      "Sie haben Dateien angehängt, die verloren gehen werden. Sind Sie sicher, dass Sie gehen wollen?",
    unprocessed_files:
      "Sie haben eine unverarbeitete Datei. Bitte verarbeiten oder entfernen Sie sie zuerst.",
    migrate_data:
      "Es sieht so aus, als ob Sie eine ältere Version von Chat AI verwenden. Um fortzufahren, müssen Ihre vorherigen Gespräche und Daten aktualisiert werden. Bitte sichern Sie Ihre Daten zuerst, falls erforderlich, und drücken Sie dann auf 'Aktualisieren', um den Prozess zu starten.",
    // Hallucination warning
    hallucination: {
      note1: "Hinweis: Chatbots sind anfällig für",
      note2: "und ihre Antworten sollten nicht als korrekt angesehen werden.",
      note3: "Halluzination",
    },
    // External models
    settings_external:
      "Diese Einstellungen wirken sich nicht auf externe (OpenAI) Modelle aus.",
    import_settings_title: "Importierte Einstellungen prüfen",
    import_settings_intro:
      "Dieser geteilte Einstellungs-Link enthält Optionen, die Teile Ihrer Unterhaltung an externe Dienste senden können. Wählen Sie aus, was importiert werden soll.",
    import_web_search_disclaimer:
      `Wenn die Websuche aktiviert ist, kann die KI auf Grundlage Ihrer Nachricht und des Gesprächsverlaufs Suchanfragen erstellen und diese an eine Suchmaschine (z. B. Google) senden.\n\nErlauben Sie dies nur, wenn Sie damit einverstanden sind, dass Ihre Daten extern verarbeitet werden, und wenn Sie während der aktiven Websuche keine vertraulichen, persönlichen oder sensiblen Informationen teilen.`,
    import_mcp_disclaimer:
      `MCP-Server können außerhalb der GWDG betrieben werden. Wenn aktiviert, kann die KI Daten an konfigurierte MCP-Server senden, um Tool-Anfragen auszuführen.\n\nErlauben Sie dies nur, wenn Sie den konfigurierten MCP-Servern vertrauen und keine vertraulichen, persönlichen oder sensiblen Informationen mit ihnen teilen.`,
    web_search_disclaimer: `Wenn die Websuche aktiviert ist, kann die KI auf Grundlage Ihrer Nachricht und des gesamten Gesprächsverlaufs Suchanfragen erstellen und diese an eine Suchmaschine (z. B. Google) senden, um aktuelle Informationen abzurufen. Dies hilft, genauere und aktuellere Antworten bereitzustellen.\n\nDurch Klicken auf „Ich verstehe“ stimmen Sie zu, dass Ihre Eingaben auf diese Weise verarbeitet werden, und bestätigen, dass Sie während der aktiven Websuche keine vertraulichen, persönlichen oder sensiblen Informationen teilen.`,
  },
  document_panel: {
    resize: "Vorschau skalieren",
    back_to_chat: "Zurück",
  },
  arcanas: {
    section_title: "Arcanas",
    tooltip:
      "Arcanas sind deine Dokumentensammlungen in SAIA. Öffne eine, um Dateien hochzuladen, Tags pro Datei zu bearbeiten, die Indexierung zu starten und den Inhalt zu durchsuchen. Dateien werden auf dem Server gespeichert und indexiert, nicht in diesem Chat.",
    add: "Neue Arcana",
    add_empty: "Erste Arcana erstellen",
    no_collections: "Noch keine Sammlungen.",
    loading: "Arcanas werden geladen…",
    unavailable: "Keine Verbindung zum Arcana-Dienst.",
    retry: "Erneut versuchen",
    reload: "Neu laden",
    options: "Arcana-Optionen",
    open_files: "Dateien und Suche",
    add_files: "Dateien hinzufügen",
    search: "Suchen",
    delete: "Arcana löschen",
    delete_confirm:
      "Die Arcana „{{name}}“ mit allen Dateien löschen? Das kann nicht rückgängig gemacht werden.",
    delete_confirm_yes: "Arcana löschen",
    deleted: "Arcana „{{name}}“ gelöscht.",
    shared_by: "geteilt von {{owner}} · {{role}}",
    role_owner: "Eigentümer",
    role_editor: "Darf bearbeiten",
    role_reader: "Nur lesen",
    create_title: "Neue Arcana",
    create_hint:
      "Eine Arcana ist eine Dokumentensammlung in SAIA. Dateien und Tags kannst du nach dem Erstellen hinzufügen.",
    name_label: "Name",
    name_placeholder: "z. B. vorlesungsnotizen",
    description_label: "Beschreibung für den Agenten",
    description_hint:
      "Wird bei der Sammlung gespeichert. Die Arcana-Tools eines Chats zeigen sie dem Agenten, damit er die passende Sammlung wählt.",
    description_placeholder:
      "Wofür ist diese Sammlung gedacht? z. B. Begutachtete Aufsätze zur Suche.",
    description_empty:
      "Noch keine Beschreibung. Der Agent sieht sie, wenn er zwischen Sammlungen wählt.",
    description_edit: "Beschreibung bearbeiten",
    description_saved: "Beschreibung gespeichert.",
    create: "Erstellen",
    creating: "Wird erstellt…",
    created: "Arcana „{{name}}“ erstellt.",
    tab_files: "Dateien",
    tab_search: "Suche",
    refresh: "Aktualisieren",
    index: "Dateien indexieren",
    indexing: "Indexierung…",
    index_started:
      "Indexierung gestartet. Dieser Dialog aktualisiert sich, während die Dateien verarbeitet werden.",
    index_done: "Indexierung abgeschlossen.",
    index_still_running:
      "Die Indexierung läuft noch. Große Dokumente brauchen länger; die Dateiliste aktualisiert sich weiter, solange dieser Dialog geöffnet ist.",
    index_done_failed:
      "Die Indexierung ist abgeschlossen, aber {{count}} Datei(en) konnten nicht indexiert werden. Der Status der Datei nennt den Grund.",
    index_done_failed_one: "„{{name}}“ konnte nicht indexiert werden: {{reason}}",
    upload: "Hochladen",
    uploading: "Lädt hoch {{sent}}/{{total}}",
    uploading_progress: "Lädt hoch {{sent}}/{{total}} · {{percent}} %",
    uploading_name: "Lädt hoch: {{name}}",
    upload_done: "{{count}} Datei(en) gespeichert.",
    read_only_hint:
      "Du hast nur Lesezugriff auf diese Arcana, daher können Dateien nicht geändert werden.",
    pending_hint:
      "{{count}} gespeicherte Datei(en) sind noch nicht indexiert. Mit „Dateien indexieren“ werden sie konvertiert und indexiert; PDFs, Office-Dokumente und Bilder laufen zuerst über den Docling-Dienst.",
    filter_by_tag: "Nach diesem Tag filtern",
    remove_filter_tag: "Diesen Tag-Filter entfernen",
    clear_filter: "Zurücksetzen",
    filter_active:
      "{{shown}} von {{total}} Datei(en) entsprechen den gewählten Tags.",
    loading_files: "Dateien werden geladen…",
    no_files: "Noch keine Dateien. Lade eine Datei hoch, um zu beginnen.",
    no_tagged_files: "Keine Datei trägt die ausgewählten Tags.",
    chunks: "{{count}} Abschnitte",
    edit_tags: "Tags bearbeiten",
    download: "Herunterladen",
    download_markdown: "Indexiertes Markdown herunterladen",
    preview_file: "{{name}} in der Vorschau öffnen",
    preview_failed: "„{{name}}“ konnte nicht geöffnet werden: {{reason}}",
    edit_markdown: "Markdown bearbeiten",
    markdown_close: "Editor schließen",
    markdown_editor_label: "Markdown von {{name}}",
    markdown_loading: "Markdown wird geladen…",
    markdown_save: "Speichern und neu indexieren",
    markdown_saved: "{{name}} gespeichert und neu indexiert.",
    markdown_index_failed:
      "{{name}} gespeichert, aber der Index konnte nicht neu aufgebaut werden: {{reason}}",
    markdown_empty: "Das Markdown ist leer; es wurde nichts gespeichert.",
    markdown_reindex_hint:
      "Beim Speichern bleibt die gespeicherte Datei erhalten, das für den Index gelesene Markdown wird ersetzt und die Einträge werden neu aufgebaut, damit die Suche nicht mehr den alten Text liefert.",
    remove_file: "Datei entfernen",
    tags_placeholder: "tag-eins, tag-zwei",
    save_tags: "Tags speichern",
    remove_confirm:
      "„{{name}}“ aus dieser Arcana entfernen? Gespeicherte Bytes und Indexeinträge werden gelöscht.",
    remove: "Entfernen",
    file_removed: "„{{name}}“ entfernt.",
    status_stored: "Nicht indexiert",
    status_indexed: "Indexiert",
    status_failed: "Fehlgeschlagen",
    index_current: "Index aktuell",
    index_pending: "Noch nicht indexiert",
    index_partial: "Teilweise indexiert",
    index_unknown: "Indexstatus unbekannt",
    search_placeholder: "Diese Arcana durchsuchen",
    mode_previews: "Dokumentvorschauen",
    mode_documents: "Dokumentliste",
    mode_chunks: "Textabschnitte",
    result_count: "{{count}} Treffer",
    no_results: "Keine passenden Dokumente.",
    search_hint: "Gib eine Suchanfrage ein, um diese Arcana zu durchsuchen.",
    result: "Treffer",
    tab_share: "Teilen",
    share_public_title: "Öffentlich lesbar",
    share_public_hint:
      "Alle angemeldeten SAIA-Nutzerinnen und -Nutzer können diese Arcana lesen und durchsuchen. Der Chat-Link unten setzt das voraus, weil jemand außerhalb der Liste sonst keinen Zugang hat.",
    share_public_unavailable:
      "Dieser Arcana-Dienst kann eine Sammlung nicht öffentlich machen; nur die unten gelisteten Personen können sie öffnen.",
    share_public_badge: "Öffentlich lesbar",
    share_public_enabled: "„{{name}}“ ist jetzt öffentlich lesbar.",
    share_public_disabled: "„{{name}}“ ist nicht mehr öffentlich lesbar.",
    share_link_title: "Chat-Link",
    share_link_hint:
      "Alle angemeldeten Personen starten mit diesem Link einen Chat, dessen Arcana-Tools diese Arcana durchsuchen und daraus lesen.",
    share_link_needs_public:
      "Schalte „Öffentlich lesbar“ ein, um einen Link zu erhalten, der auch für Personen außerhalb der Liste unten funktioniert.",
    share_link_needs_members:
      "Dieser Arcana-Dienst kann eine Sammlung nicht öffentlich machen; der Link funktioniert daher nur für die unten gelisteten Personen.",
    share_link_copy: "Link kopieren",
    share_link_copied: "Kopiert",
    share_link_copy_failed: "Der Link konnte nicht kopiert werden.",
    share_link_open: "Chat öffnen",
    share_hint:
      "Alle Personen in dieser Liste können diese Arcana mit der angezeigten Rolle öffnen. Teile sie über einen Benutzernamen oder eine E-Mail-Adresse.",
    share_owner_only:
      "Diese Arcana wurde mit dir geteilt. Nur die Eigentümerin oder der Eigentümer kann den Zugriff ändern.",
    share_placeholder: "Benutzername oder E-Mail",
    share_role: "Rolle",
    share_add: "Teilen",
    share_loading: "Personen werden geladen…",
    share_empty: "Derzeit kannst nur du diese Arcana öffnen.",
    share_added: "Mit {{name}} geteilt.",
    share_removed: "{{name}} entfernt.",
    share_remove: "Entfernen",
    share_remove_confirm: "{{name}} aus dieser Arcana entfernen?",
    share_group: "Gruppe",
    page_kind: "Arcana",
    page_file_count: "{{count}} Datei(en)",
    page_missing_title: "Diese Arcana ist nicht verfügbar",
    page_missing_body:
      "Vielleicht wurde sie gelöscht, oder die Liste deiner Arcanas konnte nicht geladen werden.",
    page_unavailable_body:
      "Der Dienst hat nicht geantwortet. Vielleicht startet er noch, oder diese Installation bietet noch keine Arcanas an — lade neu, um es erneut zu versuchen.",
    page_back_to_chat: "Zurück zum Chat",
    page_editor: "Dateien und Einstellungen",
    page_editor_show: "Dateien und Einstellungen anzeigen",
    page_editor_hide: "Dateien und Einstellungen ausblenden",
    page_editor_resize: "Arcana-Bereich breiter oder schmaler ziehen",
  },
  arcana_chat: {
    subtitle:
      "Dieser Chat liest die Arcana über SAIA und schlägt Änderungen zur Bestätigung vor. Er wird nicht in deiner Chatliste gespeichert.",
    reset: "Neuer Chat",
    prompt_placeholder:
      "Frage zu dieser Arcana, lade eine Datei hoch oder teste eine Suche…",
    no_model: "Für diesen Chat ist kein Modell ausgewählt.",
    no_tools:
      "Dieser Chat braucht ein Modell, das Werkzeuge unterstützt. Wähle eines in den Chat-Einstellungen.",
    error: "Der Arcana-Chat konnte nicht antworten.",
    done: "Fertig.",
    action_title: "Vorgeschlagene Änderungen",
    action_warning:
      "Noch wurde nichts geändert. Der Arcana-Chat schlägt diese Änderungen nur vor; erst das Annehmen schreibt in die Sammlung.",
    action_upload: "„{{name}}“ ({{size}}) in „{{collection}}“ speichern",
    action_write: "„{{name}}“ ({{size}}) in diese Arcana schreiben",
    action_delete:
      "„{{name}}“ aus dieser Arcana löschen und die Indexeinträge entfernen",
    action_index: "Alle gespeicherten Dateien in „{{collection}}“ indexieren",
    action_tags: "Die Tags von „{{name}}“ setzen auf: {{tags}}",
    action_error: "Die Änderung konnte nicht angewendet werden: {{reason}}",
    action_partial:
      "{{applied}} von {{total}} Änderungen wurden angewendet. {{reason}}",
    sources: "Quellen",
    source_page: "Seite {{page}}",
    source_pages: "Seiten {{from}}–{{to}}",
    source_text: "Textdatei",
    source_open: "Das Dokument auf dieser Seite öffnen",
    source_markdown_open: "Die zitierten Seiten als Markdown öffnen",
    source_failed: "Das Dokument konnte nicht geöffnet werden: {{reason}}",
  },
  mcp: {
    section_title: "MCP-Server",
    tab_public: "Öffentliche Server",
    tab_manual: "Manueller Server",
    catalog_remove: "Löschen",
    catalog_removed_toast: "{{name}} wurde aus den MCP-Servern entfernt.",
    add: "MCP-Server hinzufügen",
    add_empty: "MCP-Server hinzufügen",
    no_servers: "Keine MCP-Server konfiguriert.",
    edit_title: "MCP-Server bearbeiten",
    empty: "Noch keine MCP-Server konfiguriert.",
    name_label: "Name",
    name_placeholder: "Mein Dateiserver",
    url_label: "Server-URL",
    auth_label: "Autorisierung (optional)",
    auth_bearer_hint:
      "Fügen Sie den vollständigen Header oder nur das Token ein – ein reines Token wird als „Bearer <token>“ gesendet.",
    custom_headers_title: "Zusätzliche Header",
    custom_headers_hint:
      "Optionale zusätzliche Anfrage-Header für diesen Server, zum Beispiel X-API-Key. Die Werte werden unverschlüsselt in diesem Browser gespeichert.",
    add_header: "Header hinzufügen",
    header_name: "Header-Name",
    header_value: "Header-Wert",
    remove_header: "Header entfernen",
    tool_filter_placeholder: "Werkzeuge filtern…",
    tool_filter_empty: "Keine Werkzeuge passen zu diesem Filter.",
    tool_permission_label: "Berechtigung",
    tool_never: "Deaktiviert",
    oauth_state_expired: "Anmeldung abgelaufen",
    oauth_expires_at: "Token läuft ab am {{date}}",
    oauth_sign_in_again: "Erneut anmelden",
    enable_server: "Server aktivieren",
    disable_server: "Server deaktivieren",
    server_disabled: "Server deaktiviert",
    test: "Verbindung testen",
    remove: "Entfernen",
    options: "MCP-Server-Optionen",
    tooltip: "MCP-Server stellen dem Assistenten über das Model Context Protocol zusätzliche Werkzeuge und Dateien bereit. Diese App verbindet sich direkt von diesem Gerät aus mit ihnen.",
    uses_credentials: "Verwendet gespeicherte Zugangsdaten",
    transport_https: "Verschlüsselte Verbindung (HTTPS)",
    transport_https_hint:
      "Die Verbindung zu diesem MCP-Server ist per HTTPS verschlüsselt.",
    transport_http_local:
      "Lokale HTTP-Verbindung (localhost ist von der HTTPS-Warnung ausgenommen)",
    transport_http_insecure: "Unverschlüsselte Verbindung (HTTP)",
    transport_http_insecure_hint:
      "Dieser Server verwendet unverschlüsseltes HTTP, daher werden Header, Zugangsdaten und Werkzeugdaten im Klartext übertragen. Verwenden Sie HTTPS, sofern der Server nicht auf localhost läuft.",
    transport_trusted: "Vertrauenswürdiger Server über HTTPS oder localhost",
    trusted_label: "Vertrauenswürdiger Server",
    trusted_requires_secure:
      "Der Vertrauensmodus ist nur für HTTPS-Server oder localhost verfügbar. Verwenden Sie HTTPS, um diesen Server als vertrauenswürdig zu markieren.",
    trusted_hint:
      "Alle Werkzeuge dieses Servers ohne Bestätigung ausführen. Für einzelne Werkzeuge unten können Sie weiterhin eine Bestätigung verlangen.",
    tool_permissions_title: "Werkzeug-Berechtigungen",
    tool_permissions_hint:
      "Legen Sie pro Werkzeug fest, was beim Aufruf durch das Modell passiert: zuerst fragen, direkt erlauben oder deaktivieren. Die Vertrauenseinstellung des Servers ist die Standardeinstellung.",
    tool_permissions_empty:
      "Laden Sie die Werkzeuge des Servers, um Bestätigungen pro Werkzeug einzustellen.",
    load_tools: "Werkzeuge laden",
    load_tools_loading: "Werkzeuge werden geladen…",
    load_tools_failed: "Werkzeuge konnten nicht geladen werden: {{error}}",
    confirm_required: "Nachfragen",
    confirm_auto: "Erlauben",
    configured: "Konfigurierte MCP-Server",
    policy_never_notice:
      "MCP-Werkzeugaufrufe in Chats stehen in Einstellungen → Erfahrungsstufe auf „Nie“, daher werden diese Server in Chats nicht verwendet. Ihre Auswahl bleibt gespeichert und gilt wieder, sobald Sie die Einstellung ändern. Die eigenen Datei- und Arbeitsbereichswerkzeuge von Chat AI bleiben verfügbar.",
    invalid_url: "Ungültige MCP-Server-URL. Bearbeiten Sie den Server, um sie zu korrigieren.",
    status_unchecked: "Nicht getestet – zum Testen klicken",
    status_checking: "Verbindung wird getestet",
    status_ready: "Verbunden",
    status_error: "Nicht erreichbar – zum Wiederholen klicken",
    details: "Details",
    details_title: "Details zum MCP-Server",
    details_name: "Konfiguriert als",
    details_server_name: "Servername",
    details_address: "Adresse",
    details_version: "Version",
    details_protocol: "Protokollversion",
    details_website: "Website",
    details_description: "Beschreibung",
    details_capabilities: "Fähigkeiten",
    details_tools: "Werkzeuge ({{count}})",
    details_no_tools: "Dieser Server stellt keine Werkzeuge bereit.",
    details_resources: "Ressourcen ({{count}})",
    details_no_resources: "Dieser Server stellt keine Ressourcen bereit.",
    details_prompts: "Prompts ({{count}})",
    details_no_prompts: "Dieser Server stellt keine Prompts bereit.",
    details_instructions: "Anweisungen",
    details_loading: "Die Angaben des Servers werden gelesen…",
    details_failed: "Die Serverdetails konnten nicht gelesen werden.",
    details_retry: "Erneut versuchen",
    details_none: "Nicht angegeben",
    none_configured: "Fügen Sie zuerst einen Server im Bereich MCP-Server hinzu.",
    catalog_title: "Öffentliche MCP-Server",
    catalog_warning:
      "Diese Server werden von Dritten betrieben, nicht von der GWDG. Das Modell entscheidet, wann es sie aufruft; Teile Ihrer Anfrage und die Werkzeug-Argumente verlassen die GWDG. Behandeln Sie die Antworten als nicht vertrauenswürdig. Fügen Sie nur Server hinzu, denen Sie vertrauen, und senden Sie keine vertraulichen Daten. Keys und OAuth-Tokens werden unverschlüsselt in diesem Browser gespeichert.",
    catalog_loading: "Öffentlicher Katalog wird geladen…",
    catalog_error: "Der öffentliche Katalog konnte nicht geladen werden.",
    catalog_retry: "Erneut versuchen",
    catalog_search: "Server durchsuchen",
    catalog_reload: "Katalog neu laden",
    catalog_partial:
      "Ein Teil des Katalogs konnte nicht geladen werden; die Einträge unten sind vollständig.",
    catalog_empty: "Kein Server passt zu diesem Filter.",
    catalog_no_servers:
      "Der öffentliche Katalog ist nicht verfügbar oder leer. Prüfen Sie die Verbindung und versuchen Sie es erneut.",
    catalog_source: "gwdg/chat-ai-personas",
    catalog_source_hint:
      "Kennen Sie einen guten öffentlichen Server? Tragen Sie ihn in die Liste ein:",
    catalog_filter_all: "Alle",
    catalog_filter_research: "Forschung",
    catalog_filter_teaching: "Lehre",
    catalog_filter_development: "Entwicklung",
    catalog_show: "Anzeigen",
    catalog_auth_filter_all: "Alle Anmeldearten",
    catalog_auth_filter_none: "Sofort nutzbar",
    catalog_auth_filter_api_key: "API-Key nötig",
    catalog_auth_filter_token: "Token nötig",
    catalog_auth_filter_oauth: "OAuth-Anmeldung",
    catalog_auth_none: "Ohne Konto",
    catalog_auth_none_hint: "sofort nutzbar",
    catalog_auth_api_key: "API-Key",
    catalog_auth_api_key_hint: "Key erforderlich",
    catalog_auth_token: "Persönlicher Token",
    catalog_auth_token_hint: "Token erforderlich",
    catalog_auth_oauth: "OAuth",
    catalog_added: "Hinzugefügt",
    catalog_add: "Hinzufügen",
    catalog_add_hint: "Diesen Server zur globalen Liste hinzufügen",
    catalog_use: "Eintragen",
    catalog_use_hint: "Formular ausfüllen, Key einfügen und speichern",
    catalog_external: "Externer Server",
    catalog_external_hint: "Von Dritten betrieben; Daten verlassen die GWDG.",
    catalog_website: "Website",
    catalog_get_key: "Key erstellen",
    catalog_verified: "erreichbar {{date}}",
    catalog_added_toast: "{{name}} wurde zu den MCP-Servern hinzugefügt.",
    catalog_auth_oauth_hint: "Anmeldung in einem Pop-up",
    catalog_oauth_providers: "Anmeldung über: {{providers}}",
    catalog_signed_in: "Angemeldet",
    catalog_sign_in: "Anmelden",
    catalog_add_oauth: "Hinzufügen & anmelden",
    catalog_oauth_action_hint: "Öffnet die Anmeldeseite des Servers in einem Pop-up",
    catalog_key_hint: "Key für {{name}} einfügen und speichern.",
    oauth_toggle: "OAuth-Anmeldung",
    oauth_toggle_hint:
      "Anmeldung über die Login-Seite des Servers statt über einen Authorization-Header. Die Tokens werden unverschlüsselt in diesem Browser gespeichert.",
    oauth_state_connected: "Angemeldet",
    oauth_state_signed_out: "Nicht angemeldet",
    oauth_state_hint:
      "Speichern legt den Server an und öffnet das Anmelde-Pop-up. Eine abgebrochene Anmeldung lässt den Server in der Liste, damit Sie es erneut versuchen können.",
    oauth_sign_in: "Anmelden",
    oauth_sign_out: "Abmelden",
    oauth_signed_out: "Vom MCP-Server abgemeldet.",
    oauth_sign_in_first: "Melden Sie sich zuerst bei diesem MCP-Server an.",
    oauth_pending: "Warte auf den Abschluss der Anmeldung…",
    oauth_check_provider: "Anbieter prüfen",
    oauth_provider_label: "OAuth-Anbieter: {{provider}}",
    oauth_provider_scopes: "Scopes: {{scopes}}",
    oauth_provider_no_registration:
      "Dieser Anbieter unterstützt keine Selbstregistrierung. Verwenden Sie stattdessen einen API-Key oder Token.",
    oauth_provider_not_found: "Für diese URL wurde kein OAuth-Anbieter gefunden.",
    oauth_provider_failed: "Der OAuth-Anbieter konnte nicht gelesen werden: {{error}}",
    oauth_connected: "Bei {{name}} angemeldet.",
    oauth_failed: "Die Anmeldung ist fehlgeschlagen.",
    oauth_failed_reason: "Die Anmeldung ist fehlgeschlagen: {{error}}",
    oauth_missing_code:
      "Die Antwort der Anmeldung enthielt keinen Autorisierungscode.",
    oauth_missing_verifier:
      "Die Anmeldeanfrage ist in diesem Tab nicht mehr vorhanden. Starten Sie die Anmeldung erneut.",
    oauth_popup_blocked:
      "Das Anmelde-Pop-up wurde blockiert. Erlauben Sie Pop-ups für diese Seite und versuchen Sie es erneut.",
    oauth_popup_title: "MCP-Anmeldung",
    oauth_popup_loading: "Die Anmeldeseite des Servers wird geöffnet…",
    oauth_cancelled: "Das Anmeldefenster wurde geschlossen.",
    oauth_timeout: "Die Anmeldung ist abgelaufen. Versuchen Sie es erneut.",
    scan_title: "Nach lokalen MCP-Servern suchen",
    scan_hint:
      "Prüft auf diesem Gerät alle Ports über 5000 auf einen /mcp-Endpunkt und fügt jeden gefundenen Server hinzu. Funktioniert nur, wenn diese App im Browser auf demselben Rechner geöffnet ist.",
    scan_action: "Suchen",
    scan_cancel: "Stopp",
    scan_progress:
      "{{scanned}} von {{total}} Ports geprüft · {{found}} gefunden",
    scan_server_name: "Lokaler MCP-Server (Port {{port}})",
    scan_done: "{{servers}} lokale MCP-Server hinzugefügt.",
    scan_empty: "Kein lokaler MCP-Server auf Ports über 5000 gefunden.",
    scan_failed: "Suche fehlgeschlagen: {{error}}",
  },
  agents: {
    section_title: "Agenten",
    no_agents: "Noch keine Agenten hinzugefügt.",
    sessions: "Sitzungen",
    new_session: "Neue Sitzung",
    no_sessions: "Noch keine Sitzungen.",
    no_workspace_sessions: "Diesem Arbeitsbereich sind noch keine Sitzungen zugeordnet.",
    unassigned_sessions: "Nicht zugeordnete Sitzungen",
    no_unassigned_sessions: "Jede Sitzung ist einem Arbeitsbereich zugeordnet.",
    sessions_in_workspace: "Sitzungen in {{workspace}}",
    detach_session: "Aus dem Arbeitsbereich entfernen",
    attach_to_workspace: "Einem Arbeitsbereich zuordnen",
    offline_cached:
      "Der Agent ist nicht erreichbar. Angezeigt wird der um {{time}} gespeicherte Verlauf.",
    offline_no_cache:
      "Der Agent ist nicht erreichbar und für diese Sitzung wurde noch kein Verlauf gespeichert.",
    sessions_cached:
      "Der Agent ist nicht erreichbar. Diese Sitzungen stammen aus dem lokalen Cache.",
    sessions_cached_short: "gespeichert",
    restore_sessions_banner_one:
      "Der Agent ist erreichbar, aber 1 zwischengespeicherte Sitzung existiert auf seinem Server nicht mehr. Aus dem lokalen Cache wiederherstellen?",
    restore_sessions_banner_other:
      "Der Agent ist erreichbar, aber {{count}} zwischengespeicherte Sitzungen existieren auf seinem Server nicht mehr. Aus dem lokalen Cache wiederherstellen?",
    restore_sessions_action: "Aus Cache wiederherstellen",
    restore_sessions_busy: "Wird wiederhergestellt…",
    restore_sessions_done_one:
      "{{count}} Sitzung aus dem lokalen Cache wiederhergestellt.",
    restore_sessions_done_other:
      "{{count}} Sitzungen aus dem lokalen Cache wiederhergestellt.",
    restore_sessions_none:
      "Es war kein zwischengespeicherter Verlauf zum Wiederherstellen vorhanden.",
    restored_history:
      "Dieser Verlauf wurde aus dem lokalen Cache in die Anweisungen der Sitzung wiederhergestellt. Der Agent-Server hat dafür noch keine Nachrichten.",
    restore_session_title: "{{name}} (wiederhergestellt)",
    session_missing:
      "Diese Sitzung existiert auf dem Agent-Server nicht mehr und es ist kein zwischengespeicherter Verlauf vorhanden. Löschen Sie den Verlauf, um eine neue Sitzung zu starten.",
    subagent_short: "Sub",
    rename_session: "Sitzung umbenennen",
    close_session: "Sitzung schließen",
    session_options: "Sitzungsoptionen",
    session_renamed: "Sitzung umbenannt",
    session_closed: "Sitzung geschlossen",
    close_group_sessions: "Alle Sitzungen dieser Gruppe schließen",
    group_sessions_closed_one: "1 Sitzung geschlossen.",
    group_sessions_closed_other: "{{count}} Sitzungen geschlossen.",
    group_sessions_failed_one:
      "1 Sitzung konnte nicht geschlossen werden: {{message}}",
    group_sessions_failed_other:
      "{{count}} Sitzungen konnten nicht geschlossen werden: {{message}}",
    session_name_placeholder: "Sitzungsname",
    tooltip: "Remote-Agenten, die auf der GWDG-Infrastruktur laufen.",
    slurm_expires_in: "Slurm endet in {{time}}",
    slurm_expired: "Slurm-Job abgelaufen",
    last_user_message: "Letzte Nutzernachricht",
    status_ready: "Verbunden und bereit",
    status_working: "Arbeitet",
    status_error: "Verbindungsproblem",
    status_checking: "Verbindung wird geprüft",
    bridge: {
      title: "Arbeitsbereich-Zugriff",
      none: "Keine Arbeitsbereich-Brücke",
      disabled_hint:
        "Aus. Der Agent sieht keine Dateien aus Arbeitsbereichen. Schalten Sie den Zugriff ein, um den Reverse-Proxy für diesen Agenten bereitzustellen.",
      use_workspace: "Für die Brücke verwenden",
      working: "Agenten-Brücke aktiv",
      connecting: "Agenten-Brücke verbindet …",
      not_working: "Agenten-Brücke funktioniert nicht",
      off: "Agenten-Brücke aus",
      unavailable: "Agenten-Brücke nicht verfügbar",
      unavailable_detail: "Kein Brücken-Endpunkt unter {{url}} (HTTP {{status}}).",
      disabled_by_server:
        "Ein älterer Backend-Dienst lehnt Brücken-Sitzungen ab, wenn kein gemeinsames Geheimnis konfiguriert ist (HTTP 503). Aktualisieren Sie ihn, oder setzen Sie bridgeSharedSecret in back.json (oder BRIDGE_SHARED_SECRET) und denselben Wert als bridgeKey in front.json und starten Sie beide Dienste neu.",
      key_rejected:
        "Der Backend-Dienst hat den Brücken-Schlüssel abgelehnt (HTTP 401). bridgeKey in front.json muss zu bridgeSharedSecret in back.json (oder BRIDGE_SHARED_SECRET) passen.",
      unreachable:
        "Der Browser konnte die Brücke unter {{url}} nicht erreichen. Prüfen Sie, ob der Dienst läuft und ob die App-Herkunft erlaubt ist: Ein Frontend auf einem anderen Port ist eine andere Herkunft; nennen Sie sie deshalb in corsOrigins in back.json (oder CORS_ORIGINS).",
      unavailable_hint:
        "Diese Installation bietet keine Agenten-Brücke. Sie wird vom Chat-AI-Dienst back (/bridge/*) oder vom SAIA-Agenten-Dienst (/agents/<id>/bridge) bereitgestellt.",
      offline_hint:
        "Der Browser hat die Verbindung zur Brücke verloren. Sie verbindet sich automatisch neu.",
      disabled_after_failure:
        "Der Zugriff wurde ausgeschaltet, weil die Brücke nicht starten konnte. Schalten Sie ihn wieder ein, um es erneut zu versuchen.",
      needs_workspace:
        "Verknüpfen Sie zuerst einen Arbeitsbereich. Die Brücke stellt nur verknüpfte Arbeitsbereiche bereit.",
      options: "Optionen",
      writable: "Schreiben erlauben",
      writable_hint:
        "Erlaubt dem Agenten, Dateien im verknüpften Arbeitsbereich zu erstellen, zu ändern und zu löschen. Ohne diese Option bleibt der Arbeitsbereich schreibgeschützt.",
      mcp: "MCP-Werkzeuge",
      mcp_hint:
        "Erlaubt dem Agenten, die konfigurierten MCP-Server über diese Browsersitzung aufzurufen; dafür muss der Arbeitsbereich-Zugriff eingeschaltet sein. Deren Ergebnisse und Daten verlassen die App über diese Server.",
      mcp_servers: "MCP-Server",
      inject: "Externe MCP-Werkzeuge einbinden",
      inject_hint:
        "OpenCode verbindet sich selbst mit den erreichbaren MCP-Servern, die kein Passwort benötigen; deren Werkzeuge funktionieren dann ohne diesen Tab und ohne Arbeitsbereich-Zugriff. Die übrigen bleiben an der lokalen MCP-Weiterleitung.",
      inject_running: "MCP-Server werden zu OpenCode hinzugefügt …",
      inject_summary: "Direkt in OpenCode: {{direct}} · über die Brücke: {{bridge}}",
      inject_fallback:
        "OpenCode konnte {{servers}} nicht verbinden, sie bleiben auf dem Relay",
      inject_relay_off_one:
        "Der Schalter „MCP-Werkzeuge“ oben ist aus, daher wird {{count}} Server in dieser Sitzung nicht durchgereicht.",
      inject_relay_off_other:
        "Der Schalter „MCP-Werkzeuge“ oben ist aus, daher werden {{count}} Server in dieser Sitzung nicht durchgereicht.",
      inject_none: "Es ist kein MCP-Server ohne Passwort konfiguriert.",
      inject_error:
        "Die MCP-Server konnten nicht zu OpenCode hinzugefügt werden: {{message}}",
      wrapped_summary:
        "MCP-Server mit gespeichertem Token als natives stdio: {{count}}",
      wrapped_failed:
        "Der stdio-Proxy für {{servers}} konnte nicht starten, daher bleiben sie an der Brücke",
      session_scope:
        "Beide Wege gelten nur für die gerade geöffnete Sitzung: Die Einträge tragen ihre Kennung, und jeder anderen Sitzung dieses Agenten wird der Zugriff verweigert.",
      rescope_failed:
        "Die Brücke konnte nicht auf diese Sitzung umgestellt werden: {{message}}",
      keep_open: "Lassen Sie diesen Tab geöffnet. Arbeitsbereichsdateien und die an der Brücke verbliebenen MCP-Server sind nur verfügbar, solange der Browser verbunden ist.",
      tab_warning: "Die Agenten-Brücke benötigt diesen Tab. Arbeitsbereichsdateien und die an der Brücke verbliebenen MCP-Server sind möglicherweise nicht verfügbar, bis Sie zurückkehren.",
      start_failed: "Die Arbeitsbereich-Brücke konnte nicht gestartet werden: {{message}}",
    },
    spawn: "Agent starten",
    add_empty: "Agent hinzufügen",
    add_title: "Agent hinzufügen",
    name_label: "Agentenname",
    name_placeholder: "z. B. Recherche-Assistent",
    edit_title: "Agent bearbeiten",
    options: "Agent-Optionen",
    pin_action: "Agenten anheften",
    unpin_action: "Agenten nicht mehr anheften",
    connection_label: "Verbindung",
    mode_service: "GWDG HPC-Agenten-Dienst",
    mode_external: "OpenCode-Server",
    hpc_projects_loading: "HPC-Projekte werden geladen…",
    hpc_project_hint: "Wählen Sie eines der HPC-Projekte aus, die Ihnen zur Verfügung stehen.",
    default_name: "OpenCode-Agent",
    service_hint:
      "Der Agenten-Dienst startet für diesen Agenten einen OpenCode-Container und beendet ihn, wenn Sie den Agenten entfernen. Eine Server-URL oder ein Passwort ist nicht nötig.",
    service_unavailable:
      "Der GWDG HPC-Agenten-Dienst ist für Ihr Konto nicht freigeschaltet.",
    service_request_access:
      "Wenn Sie für ein HPC-Konto berechtigt sind, können Sie den Zugang zu diesem Service per Anfrage an support@gwdg.de beantragen.",
    service_checking:
      "Es wird geprüft, ob der GWDG HPC-Agenten-Dienst für Ihr Konto verfügbar ist…",
    service_forced_hint:
      "Im Deployment laufen Agenten über den Agenten-Dienst (SAIA). Direkte OpenCode-Verbindungen sind nur möglich, wenn Chat AI lokal läuft.",
    workspace_up: "Eine Ebene nach oben",
    workspace_root: "Projektstamm",
    workspace_folder: "Arbeitsordner",
    new_folder: "Neuer Ordner",
    new_folder_prompt: "Ordnername",
    no_subfolders: "Keine Unterordner",
    workspace_overlap: 'Dieser Arbeitsordner überschneidet sich mit dem Arbeitsordner von Agent "{{name}}".',
    project_files: {
      title: "Projektdateien",
      upload: "Hochladen",
      hide_dotfiles: "Versteckte Dateien ausblenden",
      loading: "Wird geladen…",
      loading_more: "Weitere Dateien werden geladen…",
      empty: "Leerer Ordner",
      preview: "Datei ansehen",
      download: "Datei herunterladen",
      move: "Datei verschieben",
      open_root: "Projektstamm öffnen",
      move_to: "Verschieben nach",
      move_confirm: "Verschieben",
      move_prompt_hint: "Geben Sie ein Ziel relativ zu {{path}} ein. Der aktuelle Name ist vorausgefüllt.",
      move_placeholder: "Pfad relativ zu diesem Ordner",
      too_large: "{{name}} ist größer als 100 MB",
      transfer_limit: "Die Datei ist größer als 100 MB.",
      quota: "Projekt: {{used}} MB / {{limit}} MB",
      quota_unavailable: "Kontingent nicht verfügbar",
    },
    hpc_project_label: "HPC-Projekt",
    server_url_label: "opencode-Server",
    server_password_label: "Server-Passwort",
    connect_hint:
      "Der Agent verbindet sich mit diesen Zugangsdaten direkt mit Ihrer opencode-serve-Instanz.",
    connect_failed: "Verbindung zum opencode-Server fehlgeschlagen: {{error}}",
    connecting: "Verbinden…",
    add: "Agent hinzufügen",
    empty: "Noch keine Agenten.",
    not_found: "Agent nicht gefunden.",
    close_action: "Agenten schließen",
    start_action: "Agenten starten",
    remove: "Agent entfernen",
    clear_history: "Agent-Verlauf löschen",
    removed_locally: "Agent lokal entfernt; sein Server war nicht erreichbar oder die Anmeldung ist fehlgeschlagen.",
    service_conflict_removed:
      "Der Agent {{name}} wurde entfernt: Der Agent-Dienst kann ihn nicht mehr ausführen ({{status}}). Fügen Sie einen neuen Agenten hinzu, um fortzufahren.",
    service_conflict_unknown: "unbrauchbarer Zustand",
    workspaces: "Arbeitsbereich",
    workspaces_hint:
      "Verknüpfen Sie diesen Agenten mit Arbeitsbereichen. Der erste verknüpfte Arbeitsbereich wird aktiv, sofern kein anderer ausgewählt ist.",
    workspaces_empty: "Keine Arbeitsbereiche verfügbar.",
    workspace_active: "Aktiv",
    plan: "Plan",
    shell: "Shell",
    shell_tooltip: "Sendet diese Eingabe direkt an das Terminal. Die Ausgabe erscheint im Chat.",
    shell_placeholder: "Shell-Befehl eingeben…",
    shell_running: "Befehl wird ausgeführt…",
    shell_status_running: "Läuft",
    shell_status_done: "Fertig",
    shell_status_failed: "Fehlgeschlagen",
    shell_status_aborted: "Abgebrochen",
    shell_exit: "Exit-Code {{code}}",
    shell_timeout: "Der Shell-Befehl wurde nicht rechtzeitig beendet.",
    shell_copy: "Ausgabe kopieren",
    shell_copied: "Shell-Ausgabe kopiert.",
    shell_abort: "Shell-Befehl abbrechen",
    plan_tooltip: "Wechselt den OpenCode-Agenten zwischen dem Plan-Modus und dem normalen Build-Modus.",
    commands_tooltip: "Führt einen OpenCode-Befehl in dieser Sitzung aus.",
    tools: {
      title: "OpenCode-Werkzeuge",
      tabs: {
        changes: "Änderungen",
        permissions: "Berechtigungen",
        policies: "Richtlinien",
        stats: "Nutzung",
        mcp: "MCP",
        connection: "Verbindung",
        recovery: "Wiederherstellung",
      },
      workspace: "Arbeitsbereich / Git",
      tracked_files: "Verfolgte Dateien",
      export_md: "MD exportieren",
      export_json: "JSON exportieren",
      exported: "Agent-Verlauf exportiert.",
      exported_cached:
        "Agent-Server nicht erreichbar – zwischengespeicherter Verlauf exportiert.",
      export_no_cache:
        "Der Agent-Server ist nicht erreichbar und es ist kein zwischengespeicherter Verlauf vorhanden.",
      recovery_hint:
        "Exporte greifen auf den lokalen Cache zurück, wenn der Agent-Server nicht erreichbar ist. Ein zwischengespeicherter Verlauf kann auch in einer neuen Sitzung wiederhergestellt werden.",
      cache_messages: "Zwischengespeicherte Nachrichten: {{count}}",
      cache_synced: "Zuletzt gespeichert: {{date}}",
      cache_never: "Für diese Sitzung ist noch kein Verlauf gespeichert.",
      restore_action: "In neuer Sitzung wiederherstellen",
      restore_hint:
        "Schreibt den zwischengespeicherten Verlauf in die Anweisungen einer neuen Sitzung.",
      restore_confirm_title: "Neue Sitzung aus dem Cache erstellen?",
      restore_warning:
        "Dies erstellt eine neue Sitzung und schreibt {{size}} des zwischengespeicherten Verlaufs in ihre Anweisungen. Die aktuelle Sitzung bleibt unverändert. Chatdaten werden an den Server dieses Agenten gesendet.",
      restore_cancel: "Abbrechen",
      restore_confirm: "Sitzung erstellen",
      restore_created:
        "Der zwischengespeicherte Verlauf wurde in einer neuen Sitzung wiederhergestellt.",
      restore_empty:
        "Es ist kein zwischengespeicherter Verlauf zum Wiederherstellen vorhanden.",
      restore_session_title: "{{name}} (wiederhergestellter Verlauf)",
      restore_failed: "Die neue Sitzung konnte nicht erstellt werden.",
      policies_hint:
        "Richtlinien beantworten künftige Berechtigungsanfragen dieses Agenten automatisch. Verwenden Sie Platzhalter wie bash* oder * mit Bedacht.",
      policy_action: "Aktionsmuster",
      policy_decision: "Entscheidung",
      policy_once: "Einmal erlauben",
      policy_always: "Immer erlauben",
      policy_reject: "Ablehnen",
      policy_add: "Richtlinie hinzufügen",
      no_policies: "Keine Berechtigungsrichtlinien.",
      test_connection: "Verbindung testen",
      copy_diagnostics: "Diagnose kopieren",
      copied: "Kopiert.",
      no_diagnostics: "Keine Diagnose geladen.",
      mcp_reconnected: "MCP-Server neu verbunden.",
      reconnect: "Neu verbinden",
      unsupported_field: "Nicht unterstütztes Feld: {{field}}",
      working: "Arbeitet…",
      submit: "Senden",
      mcp_synced: "MCP-Server zu OpenCode hinzugefügt.",
      mcp_removed: "MCP-Server aus OpenCode entfernt.",
      reverted: "Sitzung zurückgesetzt.",
      revert: "Bis Nachricht zurücksetzen",
      revert_cleared: "Gestaffelte Rücksetzung verworfen.",
      clear_revert: "Rücksetzung verwerfen",
      no_changes: "Keine Dateiänderungen.",
      no_messages: "Keine Nachrichten verfügbar",
      no_saved_permissions: "Keine gespeicherten Berechtigungen.",
      permission_removed: "Berechtigung entfernt.",
      remove: "Entfernen",
      no_stats: "Keine Statistiken verfügbar.",
      opencode_mcp: "OpenCode-MCP-Server",
      no_mcp: "In OpenCode sind keine MCP-Server konfiguriert.",
      chatai_mcp: "Chat-AI-MCP-Server",
      no_chatai_mcp: "In Chat AI ist kein MCP-Server mit Adresse konfiguriert.",
      add_to_opencode: "Zu OpenCode hinzufügen",
      added: "Zu OpenCode hinzugefügt",
      mcp_transfer_hint:
        "Beim Hinzufügen werden Name, URL und konfigurierte Header (einschließlich Autorisierung) an den lokalen OpenCode-Server übertragen. Chatdaten werden nicht kopiert.",
    },
    hpc_project: "HPC-Projekt {{n}}",
    remote_hint: "Läuft auf der GWDG-Infrastruktur",
    chat_empty: "Noch keine Nachrichten. Fragen Sie den Agenten etwas.",
    form_result_title: "Formularergebnisse",
    form_submitted: "Gesendet",
    form_yes: "Ja",
    form_no: "Nein",
    form_not_answered: "Nicht beantwortet",
    form_custom_answer: "Eigene Antwort eingeben",
    tool_call: "Werkzeugaufruf",
    tool_input: "Eingabe",
    tool_output: "Ausgabe",
    open_preview: "Vorschau",
    open_preview_of: "Vorschau von {{name}}",
    reasoning: "Denkprozess",
    files: "Dateien",
    search_files: "Dateien durchsuchen",
    search: "Suchen",
    no_search_results: "Keine passenden Dateien.",
    send: "Senden",
    working: "Der Agent arbeitet…",
    package_message: "Nachricht vom Paketbesitzer",
    session_busy: "Dieser Agent arbeitet noch. Warten Sie, bis er fertig ist, oder stoppen Sie ihn, bevor Sie eine weitere Nachricht senden.",
    chat_timeout: "Der Agent hat nicht rechtzeitig geantwortet.",
    aborted_by_user: "Vom Benutzer abgebrochen",
    permission_title: "Berechtigung erforderlich",
    permission_once: "Einmal erlauben",
    permission_always: "Immer erlauben",
    permission_reject: "Ablehnen",
    commands: "Befehle",
    compact_command: "Unterhaltung komprimieren",
  },
  workspace_instructions: {
    title: "Workspace-Anweisungen",
    badge: "{{count}} Anweisungsdatei(en)",
    badge_attention: "Anweisungen",
    badge_title: "Die beim Start dieses Chats geladenen Anweisungen anzeigen",
    chat_folder: "Chat-Ordner",
    chat_source: "Chat-Datei",
    workspace_source: "Workspace-Datei",
    loaded: "Geladen",
    not_present: "Nicht vorhanden",
    too_large: "Zu groß",
    over_total_limit: "Gesamtlimit überschritten",
    unsupported: "Nicht unterstützt",
    error: "Konnte nicht gelesen werden",
    large_warning: "Groß",
    empty_file: "Die Datei ist leer.",
    missing_hint: "Beim Start dieses Chats wurde keine AGENTS.md gefunden.",
    too_large_hint: "Die Datei ist größer als 32 KiB und wurde nicht geladen.",
    over_total_limit_hint: "Die Datei passte nicht mehr in das verbleibende Budget und wurde nicht geladen.",
    unsupported_hint: "Es können nur UTF-8-Textdateien geladen werden.",
    error_hint: "Die Datei konnte beim Start dieses Chats nicht gelesen werden.",
    frozen_note: "Dies ist der Stand beim Start des Chats. Spätere Änderungen gelten nur für neue Chats, es sei denn, du lädst sie hier neu oder der Assistent liest die Datei selbst erneut.",
    not_loaded: "Noch nicht geladen",
    not_loaded_title: "AGENTS.md wurde gefunden, aber noch nicht in diesen Chat geladen.",
    not_loaded_hint: "Die Datei wird mit der ersten Nachricht oder über „Anweisungen neu laden“ geladen.",
    unload: "Entladen",
    load_saved: "Gespeicherte Anweisungen laden",
    unloaded: "Entladen",
    unloaded_note: "Die gespeicherten Anweisungen werden in diesem Chat nicht an das Modell gesendet. Lade sie wieder oder lies die aktuellen Dateien neu ein.",
    unloaded_title: "AGENTS.md ist für diesen Chat entladen",
    reload: "Anweisungen neu laden",
    reloading: "Wird neu geladen…",
    not_captured: "Anweisungen werden erfasst, sobald dieser Chat seine erste Nachricht sendet.",
    captured_at: "Erfasst am {{date}}",
  },
  prompt_trace: {
    button: "Angehängten Prompt anzeigen",
    title: "Angehängter System-Prompt",
    intro:
      "Nur lesbar: die Blöcke, die der letzte Aufruf dieses Chats an den System-Prompt angehängt hat, jeweils mit der Funktion, die sie beigesteuert hat.",
    readonly: "nur lesbar",
    empty:
      "In diesem Chat wurde noch nichts gesendet, es gibt also keinen zusammengesetzten Prompt.",
    other:
      "Der letzte Aufruf gehörte zu einem anderen Chat. Senden Sie hier eine Nachricht, um den Prompt dieses Chats zu sehen.",
    base: "Chat-Anweisungen",
    agent: "Agent und Werkzeuge",
    arcana: "Arcana-Werkzeuge",
    workspace: "Arbeitsbereich",
    team: "KI-Team im Raum",
    connected_agents: "Verbundene Agenten",
    mounts: "Eingebundene Ordner",
    write_access: "Schreibzugriff",
    date: "Datum",
    memory: "Erinnerungen",
    voice: "Sprachmodus",
  },

  team: {
    tab: "Team",
    title: "KI-Team",
    run: "Jetzt starten",
    run_hint:
      "Startet eine Runde zum aktuellen Gesprächsstand, ohne neue Nachricht",
    this_chat: "Dieser Chat",
    stop: "Stopp",
    consultation_title: "Beratung",
    challenge: "Hinterfragen",
    challenge_hint: "Nach dem stärksten Einwand gegen die aktuelle Antwort fragen",
    second_opinion: "Zweitmeinung",
    second_opinion_hint:
      "Ein anderes aktives Mitglied um eine unabhängige Zweitmeinung bitten",
    consultation_brief: "Beratungsmemo",
    consultation_brief_hint:
      "Das Gespräch in Empfehlung, Optionen, Annahmen und offene Fragen verdichten",
    consultation_hint:
      "Nur auf Abruf — das Team startet diese Schritte nicht automatisch.",
    devil_advocate_name: "Kritische Gegenstimme",
    consultation_lead_name: "Beratungsleitung",
    reason_dissent: "wurde gebeten, die aktuelle Antwort zu hinterfragen",
    "reason_second-opinion": "wurde um eine Zweitmeinung gebeten",
    reason_brief: "wurde um ein Beratungsmemo gebeten",
    consultation_badge_dissent: "Gegencheck",
    "consultation_badge_second-opinion": "Zweitmeinung",
    consultation_badge_brief: "Beratungsmemo",
    add: "Mitglied hinzufügen",
    suggest: "Mitglieder vorschlagen",
    empty:
      "Noch kein Team. Die Mitglieder teilen sich diesen Chat und den Arbeitsbereich und antworten nacheinander.",
    active_label: "Team aktiv",
    share_output_label: "Team-Ausgaben für das Chat-Modell freigeben",
    share_output_hint:
      "An: Frühere Antworten der Mitglieder stehen dem Chat-Modell in späteren Runden als Kontext zur Verfügung.",
    suggest_replies_label: "Antwortvorschläge für Charaktere",
    suggest_replies_hint:
      "An: Charaktere schlagen nach ihren Antworten automatisch anklickbare Antworten vor. Die Glühbirne bittet auch bei ausgeschalteter Option manuell einen Charakter um einen Antwortvorschlag.",
    paused_hint: "Team pausiert. Die Mitglieder behalten ihre eigenen Schalter.",
    language_label: "Antwortsprache",
    language_auto: "Automatisch ({{language}})",
    language_de: "Deutsch",
    language_en: "Englisch",
    paradigm_label: "Diskussionsparadigma",
    paradigm_memory: "Geteilt (Memory)",
    paradigm_memory_hint:
      "Der Vorsitz wählt, wer spricht; alle Mitglieder sehen den ganzen Gesprächsverlauf und die bisherigen Antworten.",
    paradigm_relay: "Staffel (Relay)",
    paradigm_relay_hint:
      "Die Mitglieder antworten in einer Kette; jedes sieht das Gespräch und nur die letzte Antwort.",
    paradigm_report: "Unabhängige Berichte (Report)",
    paradigm_report_hint:
      "Aktive Mitglieder berichten nacheinander, ohne die Antworten der anderen zu sehen; es gibt keinen Vorsitz-Aufruf.",
    paradigm_debate: "Debatte (Debate)",
    paradigm_debate_hint:
      "Der Vorsitz wechselt die Sprecher ab; jedes Mitglied reagiert auf die letzte Antwort und hinterfragt sie.",
    reason_report: "gibt einen unabhängigen Bericht",
    reason_debate_alternate: "wechselt die Debattenseite",
    max_turns_label: "Antworten pro Runde",
    round_cost: "Bis zu {{count}} Antworten pro Runde, dazu der Vorsitz-Aufruf.",
    round_cost_report:
      "Bis zu {{count}} unabhängige Berichte pro Runde, ohne Vorsitz-Aufrufe.",
    bundle_science: "Wissenschaft",
    bundle_teaching: "Lehre",
    bundle_data: "Daten",
    catalogue: "Mitglieder hinzufügen",
    catalogue_hint:
      "Katalog nach Typ durchsuchen und Mitglieder hinzufügen",
    catalogue_title: "Mitglieder hinzufügen",
    catalogue_intro:
      "Nach Typ filtern, suchen und die Mitglieder auswählen. Die Voreinstellungen wählen ein ganzes Team; jede Person wird ein eigenes Teammitglied mit eigenem Prompt.",
    catalogue_search: "Nach Name, Rolle oder Stichwort suchen",
    catalogue_kind_all: "Alle",
    catalogue_kind_named: "Benannt",
    catalogue_kind_role: "Rollen",
    catalogue_all: "Alle",
    catalogue_in_team: "Im Team",
    catalogue_add: "Auswahl hinzufügen ({{count}})",
    catalogue_tab_catalogue: "Katalog",
    catalogue_tab_free: "Freitext",
    catalogue_tab_suggest: "Vorschlag",
    catalogue_tab_character: "Berühmte Figur",
    famous_title: "Berühmte Figur erstellen",
    famous_intro:
      "Gib den Namen einer berühmten Person, historischen Figur oder fiktiven Figur ein. Das Vorschlagsmodell schreibt einen vollständigen System-Prompt, eine Rolle und einen Antwortvorschlags-Stil, den du vor dem Hinzufügen prüfen und bearbeiten kannst.",
    famous_name_label: "Name der Figur",
    famous_name_placeholder: "z. B. Albert Einstein, Hypatia, Gandalf",
    famous_name_hint:
      "Nutzt das Vorschlagsmodell, sonst das Chat- oder Standardmodell.",
    famous_generate: "Profil erstellen",
    famous_generating: "Profil wird geschrieben …",
    famous_failed: "Das Charakterprofil konnte nicht erstellt werden.",
    famous_preview_label: "System-Prompt",
    famous_another: "Anderen Namen versuchen",
    famous_add: "Zum Team hinzufügen",
    catalogue_added: "{{count}} Mitglieder hinzugefügt.",
    catalogue_empty: "Kein Eintrag passt zu diesem Filter.",
    catalogue_preset: "{{name}} ({{count}})",
    type_science: "Wissenschaft",
    type_teaching: "Lehre",
    type_data: "Daten",
    type_writing: "Text",
    type_advisory: "Beratung",
    type_characters: "Charaktere",
    model_label: "Modell",
    model_same_as_chat: "Wie im Chat",
    model_hint: "Ein Mitglied mit eigenem Modell folgt nicht dem Modell des Chats.",
    model_badge: "Modell: {{model}}",
    external_model_warning:
      "Dieses Mitglied nutzt ein externes Modell; Antworten und Prompts können GWDG verlassen.",
    reason_mentioned: "vom Nutzer genannt",
    reason_assistant: "vom Assistenten beauftragt",
    reason_teammate: "von einem Teammitglied genannt",
    reason_suggest_reply: "schlägt eine Antwort vor",
    reason_direct: "um eine Antwort gebeten",
    save_to_workspace: "Im Arbeitsbereich speichern",
    save_title: "Artefakt speichern",
    save_name_label: "Dateiname",
    save_folder_hint: "Wird unter design/ im Arbeitsbereich dieses Chats gespeichert.",
    save_confirm: "Speichern",
    save_done: "Gespeichert unter {{path}}.",
    save_failed: "Die Datei konnte nicht gespeichert werden.",
    save_no_workspace: "Dieser Chat hat keinen Arbeitsbereich zum Speichern.",
    add_starter: "Startteam hinzufügen ({{count}})",
    hint: "Die Mitglieder nutzen die Werkzeuge dieses Chats und arbeiten in diesem Arbeitsbereich.",
    speaking: "{{name}} antwortet ({{turn}})",
    choosing: "Nächste Sprecherin wird gewählt …",
    toggle_member: "{{name}} aktivieren",
    edit_member: "{{name}} bearbeiten",
    remove_member: "{{name}} entfernen",
    member_removed: "{{name}} entfernt.",
    duplicate_member: "{{name}} ist bereits in diesem Team.",
    member_run: "{{name}} um eine Antwort bitten",
    member_suggest: "{{name}} um einen Antwortvorschlag bitten",
    mention_hint: "Teammitglied erwähnen",
    members_partial: "{{added}} hinzugefügt; {{skipped}} waren schon im Team.",
    members_none: "Alle vorgeschlagenen Mitglieder sind schon im Team.",
    add_title: "Mitglied hinzufügen",
    edit_title: "Mitglied bearbeiten",
    name_label: "Name",
    name_placeholder: "z. B. Datenprüfung",
    prompt_label: "System-Prompt",
    prompt_placeholder:
      "# Name\n\nWas dieses Mitglied liefert …\n\n## Regeln\n- …",
    prompt_hint: "Wird beim Team dieses Arbeitsbereichs gespeichert, nicht als Datei im Arbeitsbereich.",
    save_failed: "Das Mitglied konnte nicht gespeichert werden.",
    save: "Speichern",
    suggest_title: "Vorgeschlagenes Team",
    suggest_intro:
      "Liest diesen Chat und den Dateibaum des Arbeitsbereichs und schlägt Mitglieder mit einem vollständigen System-Prompt vor.",
    suggest_loading: "Chat und Arbeitsbereich werden gelesen …",
    suggest_empty: "Noch kein passender Vorschlag für diesen Chat.",
    suggest_failed: "Der Vorschlag konnte nicht erzeugt werden.",
    suggest_preview: "System-Prompt anzeigen",
    suggest_accept: "Auswahl hinzufügen ({{count}})",
    suggest_added: "{{count}} Mitglieder hinzugefügt.",
    skipped_pass: "{{name}} hatte nichts Neues beizutragen (PASS) und wurde übersprungen.",
    skipped_empty: "{{name}} lieferte eine leere Antwort und wurde übersprungen.",
    follow_up_title: "Vorgeschlagene Anschlussfragen",
    follow_up_hint: "Anklicken, um dies in den Prompt zu übernehmen",
  },
  workspace: {
    new_folder: "Neuer Ordner",
    new_file: "Neue Datei",
    upload_file: "Datei hochladen",
    add_file: "Datei hinzufügen",
    upload_success: "{{count}} Datei(en) hochgeladen",
    upload_not_supported: "Diese Quelle unterstützt keine Uploads.",
    uploading_files: "Dateien werden hochgeladen…",
    uploading_name: "Lädt hoch: {{name}}…",
    uploading_progress: "Lädt hoch: {{name}} · {{percent}} %",
    drop_files_hint: "Dateien hier ablegen, um sie hochzuladen.",
    trash: "Papierkorb",
    trash_hint: "Dateien oder Ordner hierher ziehen, um sie zu löschen.",
    create_in: "In {{path}} erstellen",
    folder_name_placeholder: "Ordnername",
    file_name_placeholder: "Dateiname",
    entry_name_invalid: "Namen dürfen keine Schrägstriche enthalten.",
    rename_entry: "Eintrag umbenennen",
    rename_in: "In {{path}} umbenennen",
    rename_success: "Umbenannt in {{name}}.",
    git_log: "Git-Log",
    git_log_empty: "Keine Git-Log-Einträge gefunden.",
    root_empty_hint: "Erstellen Sie einen Ordner oder eine Datei oder hängen Sie einen Quellordner ein.",
    edit_title: "Arbeitsbereich verwalten",
    edit_storage: "Speicher bearbeiten",
    manage_workspace: "Arbeitsbereich verwalten",
    file_manager: "Dateimanager",
    resize_files_split: "Dateibaum und Vorschau skalieren",
    back_to_workspace: "Zurück zum Arbeitsbereich",
    edit_storage_hint:
      "Speicherorte von {{name}}. Jede Änderung wird sofort übernommen.",
    edit_storage_hint_no_name: "Jede Änderung wird sofort übernommen.",
    workspace_options: "Arbeitsbereich-Optionen",
    pin_action: "Arbeitsbereich anheften",
    unpin_action: "Arbeitsbereich nicht mehr anheften",
    workspace_root: "Arbeitsbereich-Stamm",
    tab_preview: "Vorschau",
    tab_agents: "Agenten",
    root_hint: "Dateien und Ordner in diesem Arbeitsbereich.",
    kind: "Arbeitsbereich",
    chat_count_one: "{{count}} Chat",
    chat_count_other: "{{count}} Chats",
    empty_title: "Noch keine Chats in diesem Arbeitsbereich",
    empty_body: "Schreiben Sie unten eine Eingabe, um den ersten Chat zu starten.",
    composer_placeholder: "Fragen Sie alles — startet einen neuen Chat in {{name}}",
    files_tab: "Dateien",
    preview_tab: "Vorschau",
    storage: "Speicher",
    available_storage: "Verfügbarer Speicher",
    add_folder: "Ordner hinzufügen",
    clone_repo_url: "URL des öffentlichen Repositories",
    clone_branch: "Branch oder Tag (optional)",
    clone_default_branch: "Standard-Branch",
    clone_folder: "Zielunterordner",
    clone_agent: "Agent für git clone",
    clone_agent_required: "Wählen Sie einen lokalen Agenten zum Klonen aus.",
    clone_configure_agent_soon: "Anderen Agenten konfigurieren (demnächst)",
    clone_remote_agent_soon: "Remote-Agent (demnächst)",
    clone_target: "In Speicher klonen",
    clone_target_browser: "Browser-Speicher",
    clone_target_local: "Lokalen Ordner wählen…",
    clone_target_agent: "Agentenspeicher ({{name}})",
    clone_target_agent_selected: "Agentenspeicher: {{name}}",
    clone_target_local_selected: "Lokaler Ordner: {{name}}",
    clone_target_required: "Wählen Sie einen beschreibbaren Speicher aus.",
    clone_target_missing: "Der gewählte Speicher ist nicht mehr verfügbar.",
    clone_target_exists: "Der Zielunterordner existiert bereits.",
    clone_no_agent: "Es ist kein lokaler OpenCode-Agent konfiguriert. Fügen Sie vor dem Klonen einen lokalen Agenten hinzu.",
    mount_local_hint: "Der gewählte Ordner wird beschreibbar unter seinem Ordnernamen eingebunden.",
    mount_local_action: "Ordner einbinden",
    choose_local_folder: "Lokalen Ordner wählen…",
    clone_prepare: "Klonen und prüfen",
    clone_preparing: "Klon wird vorbereitet…",
    clone_progress_clone: "Repository wird mit dem Agenten geklont…",
    clone_progress_manifest: "Manifest wird gelesen…",
    clone_progress_measure: "Repository wird vermessen…",
    clone_progress_copy: "Repository wird in den Speicher kopiert…",
    clone_progress_files: "{{files}} Dateien werden kopiert · {{size}}",
    clone_progress_agent_storage: "Klon wird im Agentenspeicher behalten…",
    clone_progress_agent: "Agent wird erstellt…",
    clone_progress_chats: "Chats werden erstellt…",
    clone_progress_mount: "Ordner wird eingebunden…",
    clone_applying: "Arbeitsbereich wird eingerichtet…",
    clone_confirm_title: "Repository-Import bestätigen",
    clone_confirm_intro: "Prüfen Sie, was erstellt wird. In Ihren Arbeitsbereich wurde noch nichts kopiert.",
    clone_summary_repo: "Repository",
    clone_summary_workspace: "Arbeitsbereich",
    clone_summary_agent: "Agent",
    clone_summary_chats: "Chats",
    clone_summary_files: "{{files}} Dateien{{size}}",
    clone_manifest_warning: "Das Manifest ist nicht vertrauenswürdiger Repository-Inhalt. Es kann Chats und einen Agenten konfigurieren, aber keine Befehle, Skripte, Zugangsdaten oder Server-URLs vorgeben.",
    clone_manifest_present: "Es wurde ein Arbeitsbereichs-Manifest gefunden. Dieser Klon kopiert nur Repository-Dateien; er erstellt keine Chats oder Agenten.",
    clone_manifest_none: "Es wurde kein Arbeitsbereichs-Manifest gefunden. Es werden nur Repository-Dateien kopiert.",
    clone_browser_hint: "Das Repository wird in den Browserspeicher dieses Arbeitsbereichs kopiert.",
    clone_review_action: "In den Arbeitsbereich kopieren",
    clone_confirm_action: "Arbeitsbereich erstellen",
    clone_new_session: "Neue Sitzung",
    clone_agent_connection: "Agent mit dieser lokalen Verbindung erstellen",
    clone_continue: "Weiter",
    clone_discard: "Verwerfen",
    clone_discarded: "Klonen verworfen.",
    kind_git: "Git-Repository",
    sources_included: "Enthalten",
    source_included_hint:
      "Wird automatisch mit dem Arbeitsbereich erstellt und kann hier nicht entfernt werden.",
    row_pending: "Ausstehend",
    row_working: "Wird ausgeführt…",
    row_done: "Fertig",
    row_failed: "Fehlgeschlagen · {{message}}",
    clone_row_remove: "Quelle entfernen",
    advanced: "Erweitert",
    create_applying: "Arbeitsbereich wird erstellt…",

    mounts: "Ordner",
    no_mounts: "Fügen Sie einen Ordner aus einer Quelle zu diesem Arbeitsbereich hinzu.",
    remove_mount: "Ordner entfernen",
    mount_source: "Quelle",
    mount_source_path: "Ordner in der Quelle",
    mount_parent: "Ordner im Arbeitsbereich",
    make_read_only: "Schreibgeschützt machen",
    make_writable: "Beschreibbar machen",
    make_source_read_only: "Quelle schreibgeschützt machen",
    make_source_writable: "Quelle beschreibbar machen",
    source_read_only_error: "Diese Quelle ist schreibgeschützt.",
    source_read_only: "Schreibgeschützte Quelle",
    source_unavailable: "Diese Quelle ist nicht verfügbar.",
    source_read_only_hint: "Schreib- und Löschvorgänge in dieser Quelle blockieren.",
    mount_read_only_error: "Dieser Einhängepunkt ist schreibgeschützt.",
    cannot_move_mount: "Eingehängte Ordner können nicht verschoben werden.",
    mount_read_only: "Nur lesen",
    mount_read_only_hint: "Keine Änderungen über diesen Einhängepunkt erlauben.",
    folder_picker_up: "Eine Ebene höher",
    folder_picker_loading: "Ordner werden geladen…",
    folder_picker_empty: "Keine Unterordner vorhanden.",
    folder_picker_result: "Wird unter {{path}} eingebunden",
    folder_picker_error: "Ordner konnten nicht geladen werden.",
    mount_source_required: "Wählen Sie eine Quelle.",
    mount_target_folder: "Im Arbeitsbereich gibt es bereits einen Ordner unter {{path}}.",
    mount_target_nonempty: "Der Ordner {{path}} enthält bereits Dateien.",
    mount_target_file: "Unter {{path}} gibt es bereits eine Datei.",
    mount_target_covers: "Der Ordner {{path}} enthält bereits einen eingebundenen Ordner.",
    mount_target_nested: "{{path}} liegt in dem eingebundenen Ordner {{mount}}.",
    mount_target_reserved: "Der Ordner {{path}} ist für Chat-Uploads reserviert.",
    attached_chats: "Chats",
    attached_items: "Verknüpfte Chats, Agenten und Sitzungen",
    no_attached_chats: "Noch keine Chats verknüpft.",
    attach_chat: "Chat verknüpfen",
    attach_chat_error:
      "Der Chat konnte nicht mit dem Arbeitsbereich verknüpft werden",
    attach_session_error:
      "Die Sitzung konnte nicht mit dem Arbeitsbereich verknüpft werden",
    new_chat: "Neuer Chat in diesem Arbeitsbereich (erbt dessen Einstellungen)",
    detach_chat: "Chat trennen",
    attach_chat_hint: "Verknüpfen Sie einen Chat mit diesem Arbeitsbereich.",
    attach_agent: "Agent verknüpfen",
    attach_agent_hint:
      "Verknüpfen Sie einen Agenten mit diesem Arbeitsbereich. Der Agent kann ihn anschließend als Brücken-Arbeitsbereich verwenden.",
    attach_agent_session: "Agentensitzung zuordnen",
    attach_agent_session_hint:
      "Wählen Sie die Sitzungen dieses Agenten, die zu diesem Arbeitsbereich gehören. Andere Arbeitsbereiche behalten ihre eigene Liste.",
    attach_agent_session_picker_hint:
      "Wählen Sie eine Sitzung für diesen Arbeitsbereich. Ihr Agent wird ebenfalls zugeordnet, falls er noch nicht im Arbeitsbereich ist.",
    no_unattached_sessions:
      "Jede Sitzung ist diesem Arbeitsbereich bereits zugeordnet.",
    session_attached: "{{name}} wurde diesem Arbeitsbereich zugeordnet.",
    no_available_agents: "Keine nicht verknüpften Agenten verfügbar.",
    agents: "Agenten",
    agent: {
      title: "Agent",
      current: "Aktuelle Auswahl: {{agent}}",
      read_only:
        "Agenten hinzufügen oder bearbeiten erfordert die Erfahrungsstufe Profi. Der aktuelle Agent bleibt verbunden.",
      browser_title: "Pi-Agent im Browser",
      browser_description:
        "Läuft im Browser. Keine Shell, kann aber Dateien im Arbeitsbereich lesen und schreiben.",
      opencode_title: "OpenCode-Server",
      opencode_description:
        "Verbinden Sie einen OpenCode-Server über seine Adresse und nutzen Sie ihn mit Chat AI.",
      remote_title: "Remote-Agent",
      remote_description:
        "Der Agent des GWDG-HPC-Agentendienstes, der auch in der Seitenleiste erscheint.",
      choose_existing: "Vorhandenen Agenten wählen",
      add_new: "Neuen Agenten hinzufügen",
      no_agents: "Noch keine Agenten dieser Art.",
      in_use: "In Verwendung",
      available: "Verfügbar",
      back: "Zurück",
    },
    no_attached_agents: "Noch keine Agenten verknüpft.",
    detach_agent: "Agent trennen",
    chat_workspaces: "Arbeitsbereich",
    chat_workspaces_attached_hint:
      "Dieser Chat ist mit {{names}} verknüpft und kann alle Dateien dort nutzen.",
    access_storage: "Auf Speicher zugreifen",
    access_storage_hint:
      "Das Modell darf die Dateien dieses Chats und seiner verknüpften Arbeitsbereiche lesen. In diesem Chat darf es immer schreiben; für einen verknüpften Arbeitsbereich gibt es den Schalter darunter.",
    access_storage_off_hint:
      "Das Modell erhält keine Dateiwerkzeuge. Anhänge werden weiterhin in die Nachricht aufgenommen, sofern ihr Text lesbar ist.",
    workspace_write_access_hint:
      "Das Modell darf Dateien in den verknüpften Arbeitsbereichen ändern.",
    memory_group_title: "Erinnerungen",
    memory_group_hint:
      "Neue Chats in diesem Arbeitsbereich erben diese Erinnerungsgruppe, sofern sie keine eigene Gruppe wählen.",
    memory_group_label_for: "Erinnerungsgruppe für {{workspace}}",
    settings_title: "Lokaler Agent",
    attach_from_workspace: "Aus Arbeitsbereich anhängen",
    attach_from_workspace_hint:
      "Wählen Sie eine Datei aus einem verknüpften Arbeitsbereich und fügen Sie sie dieser Nachricht hinzu.",
    attach_from_workspace_loading: "Dateien werden geladen…",
    sidebar_title: "Arbeitsbereiche",
    new_workspace: "Neuer Arbeitsbereich",
    empty_sidebar_title: "Arbeitsbereich erstellen",
    create_title: "Arbeitsbereich erstellen",
    name_label: "Name des Arbeitsbereichs",
    name_placeholder: "z. B. Recherche",
    create_workspace: "Arbeitsbereich erstellen",
    apply_changes: "Änderungen übernehmen",
    apply_applying: "Wird gespeichert…",
    create_tree_title: "Arbeitsbereich",
    create_add: "Zum Arbeitsbereich hinzufügen",
    create_empty_hint:
      "Noch nichts hinzugefügt – wähle links einen Ordner oder ein Repository.",
    create_sources_hint:
      "Wähle einen Ordner oder klone ein Repository – er erscheint im Arbeitsbereich.",
    name_required: "Geben Sie einen Namen ein",
    name_prompt: "Wählen Sie einen Namen für Ihren Arbeitsbereich",
    name_taken: "Ein Arbeitsbereich mit diesem Namen existiert bereits",
    create_error: "Der Arbeitsbereich konnte nicht erstellt werden",
    update_error: "Der Arbeitsbereich konnte nicht gespeichert werden",
    not_found: "Arbeitsbereich nicht gefunden",
    files_title: "Arbeitsbereich-Dateien",
    detach: "Abtrennen",
    detach_hint: "Diesen Ordner vom Arbeitsbereich trennen",
    detach_mount_only:
      "Nur ein in den Arbeitsbereich eingebundener Ordner kann abgetrennt werden",
    storage_browser_private: "Privat für diesen Arbeitsbereich",
    repositories: "Repositories",
    repositories_count_one: "{{count}} Repository",
    repositories_count_other: "{{count}} Repositories",
    storage_mcp_servers: "MCP-Server",
    connect_mcp: "MCP-Server verbinden",
    clone_repository: "Repository klonen",
    mcp_transport_streamable_http: "Streamable HTTP",
    mcp_transport_sse: "SSE",
    delete_workspace: "Arbeitsbereich löschen",
    delete_confirm:
      "Diesen Arbeitsbereich löschen? Quellenliste und Übertragungsverlauf werden entfernt. Gerätedateien bleiben auf diesem Gerät; Arcana-Dateien bleiben in ihrer Sammlung.",
    delete_error: "Der Arbeitsbereich konnte nicht gelöscht werden",
    sources: "Quellen",
    source_browser: {
      title: "Speicherorte",
      source_broken: "„{{name}}“ funktioniert gerade nicht.",
      source_needs_permission:
        "„{{name}}“ hat die Zugriffsberechtigung verloren — verbinde den Ordner neu und erlaube den Zugriff. Wähle nach einem Browser-Neustart „Bei jedem Besuch zulassen“, damit die Freigabe erhalten bleibt.",
      permission_expired_hint:
        "Die Browser-Berechtigung für diesen Ordner ist abgelaufen. Verbinde ihn neu und wähle im Browser-Dialog „Bei jedem Besuch zulassen“, damit er nach einem Neustart zugänglich bleibt.",
      reconnect: "Neu verbinden",
      source_unreachable:
        "„{{name}}“ ist nicht erreichbar — der Dienst antwortet gerade nicht.",
      source_error_detail: "„{{name}}“ konnte nicht geöffnet werden: {{detail}}",
      device: "Dieses Gerät",
      chats: "Browser",
      mcp: "MCP",
      saia_fs: "SAIA-FS",
      saia_hint: "Dein Cloud-HPC-Speicher",
      rag: "SAIA RAG",
      rag_hint: "Deine Dokumentensammlungen",
      rag_empty: "Noch keine Sammlungen",
      rag_new_collection: "Neue Sammlung",
      rag_new_collection_placeholder: "Name der Sammlung",
      rag_create: "Anlegen",
      rag_delete_confirm: "Sammlung mit allen Dateien löschen",
      rag_manage_members: "Freigabe / Zugriff verwalten",
      rag_role_owner: "Eigentümer",
      rag_role_editor: "Bearbeiter",
      rag_role_reader: "Leser",
      rag_kind_user: "Person",
      rag_kind_group: "Gruppe",
      rag_members_title: "Zugriff auf {{name}}",
      rag_members_hint:
        "Der Eigentümer kann Bearbeiter ernennen und die Sammlung für Gruppen freigeben.",
      rag_members_empty: "Bisher hast nur du Zugriff.",
      rag_add_member: "Person oder Gruppe hinzufügen",
      rag_member_placeholder: "Benutzername, E-Mail oder Gruppe",
      rag_member_kind: "Prinzipal",
      rag_member_role: "Rolle",
      rag_add_member_action: "Hinzufügen",
      rag_remove_member: "Zugriff entfernen",
      rag_members_close: "Schließen",
      add_to_workspace: "Zum Arbeitsbereich hinzufügen",
      add_to_workspace_count: "Zum Arbeitsbereich hinzufügen ({{count}})",
      unmount: "Aushängen",
      unmount_count: "Aushängen ({{count}})",
      unmount_hint:
        "Diesen Ordner vollständig aus Chat AI entfernen — alle Arbeitsbereiche nutzen ihn nicht mehr und er verschwindet aus dieser Liste. Du kannst ihn jederzeit wieder hinzufügen.",
      selected_one: "{{count}} ausgewählt",
      selected_many: "{{count}} ausgewählt",
      empty: "Hier ist noch nichts",
      add_current_folder: "Diesen Ordner zum Arbeitsbereich hinzufügen",
      add_current_dir: "Aktuellen Ordner zum Arbeitsbereich hinzufügen",
      empty_folder_hint:
        "Der Ordner ist gerade leer, bleibt aber verknüpft: Dateien, die du später hier anlegst oder hochlädst, erscheinen darin.",
      loading: "Wird geladen...",
      unavailable: "Diese Quelle ist nicht verfügbar.",
      back: "Zurück",
      select_all: "Alle auswählen",
      clear: "Auswahl aufheben",
      add_device_folder: "Ordner von diesem Gerät hinzufügen",
      device_empty_title: "Hier ist noch nichts.",
      device_empty_body:
        "Ziehe einen Ordner hierher oder klicke, um einen von diesem Gerät einzubinden.",
      device_drop_rejected:
        "Der abgelegte Eintrag war kein Ordner. Klicke, um einen Ordner von diesem Gerät einzubinden.",
      in_workspace: "Im Arbeitsbereich",
      untitled_chat: "Unbenannter Chat",
      pick_source: "Wählen Sie links eine Quelle, um ihre Dateien zu durchsuchen.",
      added: "{{count}} Elemente hinzugefügt",
      added_one: "{{count}} Element hinzugefügt",
      added_other: "{{count}} Elemente hinzugefügt",
      add_failed: "{{count}} Elemente konnten nicht hinzugefügt werden",
      add_failed_one: "{{count}} Element konnte nicht hinzugefügt werden",
      add_failed_other: "{{count}} Elemente konnten nicht hinzugefügt werden",
      adding_progress: "{{done}} von {{total}} werden hinzugefügt…",
      folders_one: "{{count}} Ordner",
      folders_other: "{{count}} Ordner",
      chats_count_one: "{{count}} Chat",
      chats_count_other: "{{count}} Chats",
      collections_one: "{{count}} Sammlung",
      collections_other: "{{count}} Sammlungen",
      servers_one: "{{count}} Server",
      servers_other: "{{count}} Server",
      usage: "{{used}} von {{quota}} belegt",
      chat_usage: "{{used}} von {{quota}} belegt — mit dieser App geteilt",
    },
    storage_badge_browser: "Browser",
    storage_badge_device: "Gerät",
    storage_badge_mcp: "MCP",
    storage_badge_agent: "Agent",
    storage_badge_saia: "SAIA",
    storage_badge_rag: "RAG",
    add_source: "Quelle hinzufügen",
    source_kind: "Quellentyp",
    choose_folder: "Ordner auswählen…",
    choose_folder_import: "Ordner importieren (Kopie)…",
    no_sources: "Fügen Sie einen lokalen Ordner, ein Git-Repository oder einen MCP-Server hinzu.",
    select_source: "Wählen Sie eine Quelle, um ihre Dateien zu durchsuchen.",
    source_label: "Bezeichnung",
    source_folder: "Ordner",
    choose_folder_required: "Wählen Sie zuerst einen Ordner.",
    no_folder_chosen: "Noch kein Ordner ausgewählt.",
    source_browser_label: "Browserspeicher",
    kind_browser: "Browser",
    kind_local: "Lokaler Ordner",
    kind_agent: "Agent-Dateisystem",
    kind_chat: "Chat-Ordner",
    "kind_arcana-filesystem": "Arcana-Dateisystem",
    kind_mcp: "MCP",
    "kind_saia-fs": "SAIA-Dateisystem",
    "kind_saia-rag": "SAIA-Dokumentensammlungen",
    local_hint:
      "Der Browser fragt nach Zugriff auf den Ordner. Der Ordner bleibt auf diesem Gerät und wird nie hochgeladen.",
    local_import_hint:
      "Firefox erlaubt keinen Live-Zugriff auf einen lokalen Ordner. Der Ordner wird in den Browserspeicher dieses Arbeitsbereichs kopiert; spätere Änderungen im Originalordner werden nicht zurückgeschrieben.",
    import_progress: "Dateien werden importiert… {{done}} / {{total}}",
    local_unsupported: "Dieser Browser kann keine lokalen Ordner öffnen.",
    local_insecure:
      "Lokale Ordner brauchen eine sichere Seite: https:// oder http://localhost.",
    local_aborted:
      "Kein Ordner übernommen. Falls kein Dialog erschien, hat Chrome den Ordner-Dialog blockiert oder der Datei-Dialog des Systems ließ sich nicht öffnen. Prüfe die Website-Berechtigung zum Bearbeiten von Dateien und wähle einen normalen Projektordner, nicht das gesamte Benutzer- oder Download-Verzeichnis.",
    mcp_endpoint: "MCP-Endpunkt",
    mcp_transport: "Transport",
    mcp_allowlist: "Tool-Allowlist (kommagetrennt, optional)",
    mcp_hint:
      "Verwenden Sie einen MCP-Server mit streamable-HTTP oder SSE und CORS-Headern. Es werden nur die angebotenen Datei-Tools genutzt.",
    mcp_required: "Geben Sie einen MCP-Endpunkt ein",
    device_only_hint: "Diese Quelle ist nur auf diesem Gerät verfügbar.",
    device_only: "Nur dieses Gerät",
    unavailable_on_device: "Auf diesem Gerät nicht verfügbar",
    reconnect: "Ordner neu verbinden",
    status_error: "Fehler",
    root: "Stamm",
    retry: "Erneut versuchen",
    refresh: "Aktualisieren",
    empty_folder: "Dieser Ordner ist leer.",
    folder_open_failed: "„{{name}}“ konnte nicht geöffnet werden",
    drop_hint: "Dateien hier ablegen, um sie in diese Quelle zu kopieren.",
    load_more: "Mehr laden",
    select_all: "Alle auswählen",
    clear_selection: "Auswahl aufheben",
    selected_count_one: "{{count}} Element ausgewählt",
    selected_count_other: "{{count}} Elemente ausgewählt",
    download: "Herunterladen",
    downloading: "Dateien werden gespeichert…",
    preview_too_large: "Diese Datei ist zu groß für die Vorschau.",
    preview_too_large_hint:
      "Die Vorschau ist auf {{limit}} begrenzt. Laden Sie die Datei herunter, um sie zu öffnen.",
    preview_unavailable: "Für diesen Dateityp gibt es keine Vorschau.",
    mode_preview: "Vorschau",
    mode_edit: "Bearbeiten",
    render_typst: "Typst rendern",
    show_source: "Quelltext anzeigen",
    unsaved_changes: "Ungespeicherte Änderungen",
    no_unsaved_changes: "Alle Änderungen gespeichert",
    revert_changes: "Änderungen verwerfen",
    read_only_file: "Diese Datei ist schreibgeschützt.",
    read_only_badge: "Schreibgeschützt",
    save_failed: "Speichern fehlgeschlagen: {{message}}",
    remove_source: "Quelle entfernen",
    remove_source_confirm:
      "Diese Quelle aus dem Arbeitsbereich entfernen? Die Dateien selbst werden nicht gelöscht.",
    transfer_title: "Dateien übertragen",
    transfer_summary:
      "{{strategy}} {{count}} Element(e) ({{size}}) von {{from}} nach {{to}}?",
    transfer_move_note:
      "Das Original wird erst gelöscht, nachdem die Kopie geprüft wurde.",
    transfer_copy_note: "Das Original bleibt in der Quelle.",
    transfer_move: "Verschieben",
    transfer_copy: "Kopieren",
    move_to: "Verschieben nach…",
    move_selection_hint_one:
      "Das ausgewählte Element in eine andere Quelle verschieben? Das Original wird erst nach der Prüfung der Kopie gelöscht.",
    move_selection_hint_other:
      "Die {{count}} ausgewählten Elemente in eine andere Quelle verschieben? Das Original wird erst nach der Prüfung der Kopie gelöscht.",
    delete_file_confirm:
      "Diese Datei löschen? Dies kann nicht rückgängig gemacht werden.",
    delete_folder_confirm:
      "Diesen Ordner mit dem gesamten Inhalt löschen? Dies kann nicht rückgängig gemacht werden.",
    delete_selection_confirm_one:
      "Das ausgewählte Element löschen? Dies kann nicht rückgängig gemacht werden.",
    delete_selection_confirm_other:
      "Die {{count}} ausgewählten Elemente löschen? Dies kann nicht rückgängig gemacht werden.",
    delete_success: "„{{name}}“ gelöscht.",
    delete_selection_success_one: "{{count}} Element gelöscht.",
    delete_selection_success_other: "{{count}} Elemente gelöscht.",
    move_to_hint: "„{{name}}“ in eine andere Quelle verschieben? Das Original wird erst nach der Prüfung der Kopie gelöscht.",
    move_to_target: "Zielquelle",
    move_to_no_targets: "Fügen Sie zuerst eine weitere Quelle hinzu.",
    transferring: "Übertrage…",
    transfer_success_one: "{{count}} Element übertragen.",
    transfer_success_other: "{{count}} Elemente übertragen.",
    transfer_blocked: "Diese Übertragung kann nicht gestartet werden.",
    transfer_conflict: "„{{name}}“ existiert am Ziel bereits.",
    transfer_conflict_many:
      "{{count}} Elemente existieren am Ziel bereits.",
    transfer_multiple_sources: "mehreren Quellen",
    git: {
      button: "Git",
      button_hint: "Git-Aktionen für {{path}}",
      button_unsupported:
        "Git braucht einen beschreibbaren Ordner im Browser, auf diesem Gerät oder im SAIA-Dateisystem.",
      menu_title: "Git",
      folder_label: "Ordner",
      reading_status: "Repository wird gelesen…",
      unsupported_source:
        "Git funktioniert im eigenen Speicher des Workspace, in einem Ordner dieses Geräts und im SAIA-Dateisystem.",
      not_a_repository: "Dieser Ordner ist noch kein Git-Repository.",
      changes: "Änderungen",
      changes_hint: "Stagen, verwerfen und committen",
      branches: "Branches",
      branches_hint: "Branches anlegen, wechseln und löschen",
      remote: "Remote",
      remote_hint: "URL, Zugangsdaten, Fetch, Pull und Push",
      history: "Verlauf",
      history_hint: "Commits dieses Branches",
      refresh: "Aktualisieren",
      refresh_hint: "Status neu lesen",
      init: "Repository initialisieren",
      init_hint: "Hier einen neuen .git-Ordner anlegen",
      init_done: "Repository initialisiert.",
      clone: "Repository klonen",
      clone_hint: "Ein vorhandenes Repository in diesen Ordner kopieren",
      clone_action: "Klonen",
      clone_done: "Repository geklont.",
      folder_scope:
        "Git wirkt auf den im Dateimanager ausgewählten Ordner, nicht auf eine einzelne Datei.",
      detached: "losgelöster HEAD",
      clean: "Nichts zu committen, Arbeitsbaum ist sauber.",
      change_count_one: "{{count}} Änderung",
      change_count_other: "{{count}} Änderungen",
      working: "Arbeitet…",
      staged_section_one: "Gestagt ({{count}})",
      staged_section_other: "Gestagt ({{count}})",
      unstaged_section_one: "Änderungen ({{count}})",
      unstaged_section_other: "Änderungen ({{count}})",
      stage: "Stagen",
      unstage: "Unstagen",
      stage_all: "Alle stagen",
      unstage_all: "Alle unstagen",
      nothing_staged: "Nichts gestagt.",
      nothing_unstaged: "Keine ungestagten Änderungen.",
      discard: "Verwerfen",
      discard_confirm: "Die Änderungen in „{{name}}“ verwerfen?",
      discard_untracked_confirm:
        "Die unversionierte Datei „{{name}}“ löschen? Das lässt sich nicht rückgängig machen.",
      commit_message: "Commit-Nachricht",
      commit_message_placeholder: "Die Änderung beschreiben",
      author_name: "Name des Autors",
      author_email: "E-Mail des Autors",
      commit: "{{count}} committen",
      commit_done: "Committet.",
      repository_url: "Repository-URL",
      branch_optional: "Branch (optional)",
      shallow: "Flacher Klon",
      credentials_optional: "Zugangsdaten (optional)",
      credentials_this_session: "Zugangsdaten für diese Sitzung",
      credentials_remembered:
        "Zugangsdaten bleiben im Speicher, bis du die App schließt.",
      forget_credentials: "Vergessen",
      credentials_memory_only:
        "Zugangsdaten bleiben nur für diese Sitzung im Speicher und werden nie gespeichert.",
      public_proxy_no_credentials:
        "Es ist ein öffentlicher CORS-Proxy eingestellt, daher können keine Zugangsdaten gesendet werden. Setze gitCorsProxy auf einen eigenen Proxy, um ein Token zu verwenden.",
      username: "Benutzername",
      token: "Token oder Passwort",
      current_branch: "Aktueller Branch:",
      local_branches: "Lokale Branches",
      remote_branches: "Remote-Branches",
      no_branches: "Noch keine lokalen Branches.",
      head: "aktuell",
      delete_branch: "Branch löschen",
      new_branch: "Branch anlegen",
      create_branch: "Anlegen",
      checkout_new_branch: "Direkt dorthin wechseln",
      branch_created: "Branch {{name}} angelegt.",
      branch_checked_out: "Zu {{name}} gewechselt.",
      branch_deleted: "Branch {{name}} gelöscht.",
      remote_url: "Remote-URL",
      remote_saved: "Remote gespeichert.",
      no_remote: "Lege eine Remote-URL an, um Fetch, Pull oder Push zu nutzen.",
      fetch: "Fetch",
      pull: "Pull",
      push: "Push",
      fetch_done: "Remote abgerufen.",
      pull_done: "Remote gepullt.",
      push_done: "Branch gepusht.",
      commit_total_one: "{{count}} Commit",
      commit_total_other: "{{count}} Commits",
      history_empty: "Dieser Branch hat noch keine Commits.",
      no_message: "(keine Nachricht)",
      unknown_author: "Unbekannter Autor",
      error: {
        generic: "Die Git-Operation ist fehlgeschlagen.",
        unsupported_provider: "Diese Quelle unterstützt kein Git.",
        read_only_provider:
          "Dieser Ordner ist schreibgeschützt, Git kann nicht hineinschreiben.",
        not_a_repository: "Dieser Ordner ist bereits ein Git-Repository.",
        empty_folder: "Klonen braucht einen leeren Ordner.",
        auth_required: "Das Remote hat die Zugangsdaten abgelehnt.",
        proxy_credentials:
          "Zugangsdaten werden nicht über den öffentlichen CORS-Proxy gesendet. Richte zuerst einen eigenen Proxy ein.",
        empty_commit: "Es ist nichts gestagt, was committet werden könnte.",
        provider_error: "Die Quelle hat einen Fehler gemeldet.",
        git_unavailable:
          "Der Git-Client lässt sich nicht laden: In diesem Frontend-Build fehlt die Git-Bibliothek. Nach dem Neubau der Bereitstellung neu laden.",
      },
    },
  },

  // Landing page
  landing: {
    title: "Sie sind nicht angemeldet",
    description: "Bitte melden Sie sich an, um Chat AI zu verwenden.",
    reasonsTitle: "Sie können sich anmelden, wenn Sie:",
    reasons: {
      deleted:
        "• Mitglied einer deutschen Universität oder Forschungseinrichtung sind",
      outdatedLink: "• Mitglied einer Organisation im DFN sind",
      incorrectId: "• ein registrierter Benutzer in AcademicCloud sind",
      historyCleared: "• von der GWDG Zugriff gewährt wurde",
    },
    reassurance: "Verwenden Sie einfach den Button unten, um sich anzumelden.",
    buttonText: "Anmelden mit AcademicCloud SSO",
  },
  not_found: {
    title: "404: Unterhaltung nicht gefunden",
    description:
      "Ups! Sie versuchen auf eine Unterhaltung zuzugreifen, die in Ihrem Chatverlauf nicht existiert.",
    reasonsTitle: "Dies kann folgende Gründe haben:",
    reasons: {
      deleted: "• Die Unterhaltung wurde gelöscht",
      outdatedLink: "• Sie verwenden einen veralteten oder ungültigen Link",
      incorrectId: "• Die Unterhaltungs-ID in der URL ist falsch",
      historyCleared: "• Ihr Chatverlauf wurde gelöscht",
    },
    reassurance:
      "Keine Sorge! Sie können eine neue Unterhaltung starten, indem Sie auf den Button unten klicken.",
    buttonText: "Zum Chat gehen",
  },
  file_preview: {
    no_file: "Keine Datei zur Vorschau",
    no_data: "Keine Daten verfügbar",
    no_content: "Kein Inhalt verfügbar",
    unsupported: "Nicht unterstützter Dateityp",
    error: "Fehler: {{message}}",
    error_display: "Fehler beim Anzeigen des Inhalts: {{message}}",
    csv_parse_failed: "CSV-Inhalt konnte nicht gelesen werden",
    image_failed: "Bild konnte nicht geladen werden",
    video_failed: "Video konnte nicht geladen werden",
    video_unsupported: "Ihr Browser unterstützt das Video-Element nicht.",
    show_source: "Quelltext anzeigen",
    show_preview: "Vorschau anzeigen",
    html_mode: "HTML-Darstellung",
    html_strict: "Streng",
    html_relaxed: "Gelockert",
    html_relaxed_hint:
      "Streng zeigt die Seite nur an; gelockert führt auch ihre Skripte aus. Der Netzwerkzugriff folgt der Einstellung \"Externe Referenzen laden\", wie bei gerenderten HTML-Blöcken.",
    html_relaxed_warning:
      "Diese Seite kann Skripte ausführen und externe Ressourcen laden.",
    pdf_failed: "PDF konnte nicht angezeigt werden",
    pdf_mobile_title: "Die PDF-Vorschau ist auf Mobilgeräten nicht verfügbar",
    pdf_mobile_hint: "Bitte nutzen Sie einen Desktop-Browser für die PDF-Vorschau",
    pdf_original_title: "Vorschau des Original-PDFs",
    pdf_page: "Geöffnet auf Seite {{page}}",
    pdf_original_hint: "Dieses PDF wurde noch nicht verarbeitet. Klicken Sie auf \"Verarbeiten\", um den Text zu extrahieren.",
    pdf_missing_title: "PDF-Inhalt nicht verfügbar",
    pdf_missing_hint: "Die Daten des Original-PDFs sind für die Vorschau nicht verfügbar",
    zoom_in: "Vergrößern",
    zoom_out: "Verkleinern",
    zoom_reset: "Zoom auf 100 % zurücksetzen",
    docx_failed: "Word-Dokument konnte nicht angezeigt werden",
    describe_image: "Bild beschreiben",
    describe_unavailable:
      "Für diese Installation ist kein Bildverständnis-Modell verfügbar",
    describe_byline: "Automatisch beschrieben mit {{model}}",
    describe_opened: "{{name}} geöffnet",
    describe_saved: "{{name}} gespeichert",
    describe_downloaded: "{{name}} heruntergeladen",
    describe_failed: "Das Bild konnte nicht beschrieben werden: {{message}}",
    save: "Auf Gerät speichern",
    save_failed: "Datei konnte nicht heruntergeladen werden",
    download_aria: "Datei herunterladen",
    close_aria: "Schließen",
  },
  typst: {
    rendering: "Typst-Dokument wird gerendert...",
    render_error:
      "Typst-Dokument konnte nicht gerendert werden. Quelle wird stattdessen angezeigt:",
    missing_files:
      "Diese referenzierten Dateien konnten nicht gelesen werden: {{files}}",
    files_truncated:
      "Einige referenzierte Dateien wurden übersprungen, weil das Dokument zu viele oder zu große Dateien lädt.",
  },
  latex: {
    download_failed: "Das LaTeX-Dokument konnte nicht heruntergeladen werden.",
    rendering: "LaTeX-Dokument wird gerendert...",
    render_error:
      "LaTeX-Dokument konnte nicht gerendert werden. Quelle wird stattdessen angezeigt:",
  },
  wasm_download: {
    title: "{{feature}}-Renderer herunterladen?",
    body: "Das Rendern dieses Blocks lädt beim ersten Mal WebAssembly und Schriftarten herunter. Danach bleiben sie im Browser-Cache.",
    size: "Etwa {{size}} MB",
    confirm: "Herunterladen und rendern",
    keep_code: "Als Code anzeigen",
    feature_typst: "Typst",
    feature_latex: "LaTeX",
    feature_tikz: "TikZ",
    feature_graphviz: "Graphviz",
  },
  graphviz: {
    rendering: "Graphviz-Diagramm wird gerendert...",
    render_error: "Graphviz-Diagramm konnte nicht gerendert werden.",
  },
  vega: {
    rendering: "Diagramm wird gerendert...",
    render_error: "Vega-Lite-Diagramm konnte nicht gerendert werden.",
    external_blocked: "Dieses Diagramm lädt externe Daten von {{url}}. Aktivieren Sie externe Referenzen, um es zu rendern.",
  },
  chartjs: {
    rendering: "Diagramm wird gerendert...",
    render_error: "Chart.js-Diagramm konnte nicht gerendert werden.",
  },
  // Announcement
  announcement: "",
  // Editierbare Tool-Formulare
  tool_form: {
    submit: "Tool ausführen",
    sending: "Wird ausgeführt...",
    reset: "Zurücksetzen",
    edit: "Bearbeiten",
    tool_call: "Tool-Aufruf",
    select_placeholder: "Auswählen…",
  },
  // Theme-Auswahl (Fußzeile): hell/dunkel plus zusätzliche Marken-Themes
  theme: {
    label: "Theme wechseln",
    light: "Hell",
    dark: "Dunkel",
    brand_themes: "Marken-Themes",
  },
  // Einwilligungsdialog der Marke und sein späterer Einstellungsbereich
  consent: {
    terms_checkbox: "Ich habe die Nutzungsbedingungen gelesen.",
    terms_required:
      "Bitte akzeptiere die Nutzungsbedingungen, um fortzufahren.",
    continue: "Weiter",
    back: "Zurück",
    save: "Speichern und fortfahren",
    settings_title: "Deine Einwilligungen",
    settings_intro:
      "Die Teilnahme ist freiwillig. Du kannst diese Auswahl jederzeit ändern.",
    accepted_on: "Akzeptiert am {{date}}.",
    not_accepted_yet: "Auf diesem Gerät noch nicht akzeptiert.",
  },
  // Nur für die Entwicklung: /dev/tool-form
  tool_form_demo: {
    title: "Tool-Formular testen",
    description:
      "Nur für die Entwicklung: Vorschau des Formulars, das Tool-Ergebnisse im Chat anzeigen. Beim Absenden werden die Werte hier angezeigt, statt eine Nachricht zu senden.",
    submitted: "Übermittelte Werte",
  },

  // Fußzeile: Sprachwahl, PWA-Installation, Fehlermeldung
  language: {
    label: "Sprache",
    automatic: "Automatisch (Browsersprache)",
    auto_short: "Auto",
    english: "Englisch",
    german: "Deutsch",
  },
  pwa: {
    install: "Diese App installieren",
  },
  // Informationen der Marke (/about, /accessibility) und die Sitemap
  info: {
    back_to_chat: "Zurück zum Chat",
    page_external: "Diese Seite wird von der Institution hinter dieser App bereitgestellt.",
    open_page: "Seite öffnen",
  },
  about: {
    title: "Über diese App",
  },
  accessibility: {
    title: "Barrierefreiheit",
  },
  sitemap: {
    title: "Sitemap",
    general: "Allgemein",
    pages: "Informationen",
  },
  bug_report: {
    title: "Problem melden",
    intro:
      "Beschreibe, was passiert ist. Die Meldung geht zusammen mit der Seitenadresse und deiner Browser-Version an den Betrieb dieser Anwendung.",
    type_label: "Typ",
    type_bug: "Fehler",
    type_feedback: "Rückmeldung",
    type_accessibility: "Barrierefreiheit",
    type_other: "Sonstiges",
    message_label: "Beschreibung",
    message_placeholder:
      "Was hast du getan, was hast du erwartet und was ist stattdessen passiert?",
    screenshot_label: "Screenshots (optional)",
    screenshot_hint: "Bis zu {{count}} Dateien mit je {{size}} (PNG, JPEG oder WebP).",
    email_label: "Kontaktadresse (optional)",
    email_placeholder: "du@example.org",
    diagnostics_label: "Diese Diagnosedaten werden mitgesendet",
    unavailable:
      "In dieser Installation gibt es keinen Empfänger für Rückmeldungen, daher kann die Meldung nicht gesendet werden. Du kannst sie kopieren und an den Betrieb weitergeben.",
    copy: "Meldung kopieren",
    copied: "Kopiert",
    sent: "Danke — die Meldung wurde gesendet.",
    success: "Meldung gesendet.",
    sending: "Wird gesendet…",
    submit: "Meldung senden",
    error_type: "Anhängen lassen sich nur PNG-, JPEG- und WebP-Bilder.",
    error_size: "Ein Screenshot darf höchstens {{size}} groß sein.",
    error_count: "Du kannst höchstens {{count}} Screenshots anhängen.",
    error_description: "Bitte beschreibe das Problem.",
    error_rejected:
      "Die Meldung wurde abgelehnt. Bitte kürze sie oder entferne einen Anhang.",
    error_failed: "Die Meldung konnte nicht gesendet werden. Bitte später erneut versuchen.",
  },
};
