/**
 * ============================================================================
 * FILE LINGUA: ITALIANO (lang/it_it.js)
 * ============================================================================
 * Tutte le parole e frasi dell'interfaccia sono raccolte qui.
 * Per creare una nuova lingua, duplica questo file (es. lang/en_us.js),
 * cambia "it_it" qui sotto con il nuovo codice e aggiungi la lingua in config.js.
 */

window.I18N_DICTIONARIES = window.I18N_DICTIONARIES || {};

window.I18N_DICTIONARIES["it_it"] = {
  app_title: "Treni.Live",
  app_subtitle: "Monitoraggio circolazione ferroviaria in tempo reale",

  // Menu Hamburger (3 lineette)
  menu_title: "Menu Navigazione",
  menu_home: "Home & Ricerca",
  menu_news: "Infomobilità & Avvisi Linee",
  menu_legend: "Legenda Colori & Guida",
  menu_settings: "Impostazioni",

  // Stato API
  api_online: "API Online",
  api_offline: "API Offline",
  api_checking: "Verifica...",

  // Tab principali nella Home
  tab_board: "Tabellone Stazione",
  tab_route: "Tratta (Da → A)",
  tab_train: "Numero Treno",
  tab_news: "Avvisi & News",

  // Cronologia
  history_title: "Ultime ricerche",
  history_empty: "Nessuna ricerca salvata al momento.",
  history_disabled: "Salvataggio cronologia disattivato nelle impostazioni.",
  history_clear: "Svuota cronologia",

  // Ricerca Tabellone
  station_label: "Stazione o Fermata",
  station_placeholder: "Es. Milano Centrale, Roma Termini, Bologna...",
  date_label: "Data",
  time_label: "Ora",
  btn_now: "Adesso",
  btn_today: "Oggi",
  btn_tomorrow: "Domani",
  btn_search: "Cerca",
  dir_departures: "PARTENZE",
  dir_arrivals: "ARRIVI",
  col_train: "Treno",
  col_destination: "Destinazione",
  col_origin: "Provenienza",
  col_time: "Orario",
  col_delay: "Ritardo",
  col_platform: "Binario",
  col_status: "Stato / Info",
  filter_placeholder: "Filtra treno o destinazione...",
  last_update: "Ultimo aggiornamento",
  auto_refresh_on: "Live Auto ON",
  auto_refresh_off: "Live Auto OFF",

  // Ricerca Tratta
  route_title: "Cerca Treni tra Due Stazioni",
  route_from: "Stazione di Partenza",
  route_to: "Stazione di Arrivo",
  route_from_time: "Dalle ore",
  route_btn: "Cerca Soluzioni",
  route_direct_badge: "Treno Diretto",
  route_change_badge: "Cambio",

  // Ricerca Numero Treno & Dettaglio
  train_title: "Cerca Andamento Treno per Numero",
  train_placeholder: "Inserisci numero treno (es. 9615, 504, 2450)...",
  train_btn: "Cerca Treno",
  multi_train_title: "Trovati più treni con questo numero",
  multi_train_subtitle: "Seleziona la corsa che desideri monitorare:",
  countdown_next_stop: "Arrivo stimato alla prossima fermata",
  countdown_arrived: "Treno giunto a destinazione",
  countdown_not_departed: "Treno non ancora partito",
  countdown_in_station: "Treno attualmente fermo in stazione",
  last_detection: "Ultimo rilevamento",
  stops_timeline: "Fermate e Orari",
  scheduled_time: "Previsto",
  actual_time: "Effettivo / Stimato",
  platform_scheduled: "Previsto",
  platform_confirmed: "Confermato",
  platform_changed: "Variato",

  // Stato treno / ritardi
  on_time: "In orario",
  early_min: "min di anticipo",
  delay_min: "min di ritardo",
  cancelled: "SOPPRESSO",
  partial_cancel: "Soppresso parzialmente",

  // Sezione Infomobilità / News
  news_title: "Infomobilità, Lavori e Avvisi sulla Rete",
  news_subtitle: "Aggiornamenti ufficiali da ViaggiaTreno sulla circolazione ferroviaria",
  news_refresh: "Aggiorna notizie",
  news_empty: "Nessun avviso straordinario rilevato al momento.",

  // Legenda
  legend_title: "Legenda e Guida alla Lettura",
  legend_subtitle: "Come interpretare colori, orari, binari e sigle dei treni",

  // Impostazioni
  settings_title: "Impostazioni Applicazione",
  settings_api_url: "URL Base API / Proxy (es. IP locale o dominio VPS)",
  settings_api_url_hint: "Esempio locale: http://192.168.1.50:3000/api/viaggiatreno — Esempio VPS: https://tuosito.it/api/viaggiatreno",
  settings_save_api: "Salva URL API",
  settings_history_limit: "Numero massimo ricerche salvate (0 = disattivo, max 30)",
  settings_auto_refresh: "Aggiornamento automatico continuo",
  board_source_ti: "Trenitalia",
  board_source_rfi: "RFI",
  btn_refresh_board: "Aggiorna",
  setting_auto_live_sec: "Intervallo Live Auto globale (secondi)",
  setting_board_live_sec: "Intervallo Live tabellone Trenitalia (secondi)",
  settings_api_led: "Mostra indicatore stato API (puntino verde/rosso) in alto",
  settings_language: "Lingua interfaccia",
  settings_reset_btn: "Ripristina Impostazioni Predefinite e Cancella Cronologia",
  settings_reset_confirm: "Sei sicuro di voler cancellare tutta la cronologia e riportare ogni impostazione ai valori di fabbrica?",
  settings_saved_toast: "Impostazioni salvate!",
  settings_reset_toast: "Sistema ripristinato ai valori predefiniti.",

  // Aggiornamento modale treno e ultimo rilevamento
  btn_refresh_train: "Aggiorna",
  train_last_sync: "Agg.",
  last_detection_card_title: "Ultimo rilevamento in linea",
  last_detection_station: "Stazione / Località",
  last_detection_time: "Ora rilevamento",
  route_fallback_notice: "Soluzioni dirette/filtrate ricavate dai tabelloni di partenza (fallback API).",

  // Lavori programmati e notizie multi-regione
  tab_works: "Lavori Programmati",
  menu_works: "Lavori Programmati",
  tab_strikes: "Scioperi",
  menu_strikes: "Calendario Scioperi",
  works_title: "Lavori Programmati",
  works_subtitle: "Modifiche al servizio e interventi programmati sulla rete ferroviaria",
  works_refresh: "Aggiorna lavori",
  works_filter_region: "Regione",
  works_all_regions: "Tutte le regioni",
  works_date_from: "Data inizio ricerca",
  works_date_to: "Data fine ricerca",
  works_sort: "Ordina per",
  works_apply: "Applica filtri",
  works_reset: "Svuota filtri",
  news_regions_label: "Filtra per regioni (anche più di una)",
  news_clear_regions: "Tutte le regioni",
  last_sync_prefix: "Ultimo aggiornamento:",

  // Modalità Live 5s sul tabellone
  btn_board_live: "Live",
  board_live_on: "Live 5s ON",
  board_live_off: "Live 5s OFF"
};
