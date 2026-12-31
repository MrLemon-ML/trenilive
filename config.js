/**
 * ============================================================================
 * FILE DI CONFIGURAZIONE GLOBALE (config.js)
 * ============================================================================
 * Modifica queste variabili per personalizzare il comportamento del sito al volo
 * senza dover toccare il codice principale dell'applicazione.
 */

window.APP_CONFIG = {
  // 1. ENDPOINT API BASE
  // Fisso e same-origin: https://treni.live/api/viaggiatreno (via reverse proxy Nginx).
  // Non è modificabile dagli utenti dalla UI.
  DEFAULT_API_BASE_URL: "/api/viaggiatreno",

  // 2. STAZIONE INIZIALE DI DEFAULT AL CARICAMENTO
  DEFAULT_STATION_CODE: "S05043",
  DEFAULT_STATION_NAME: "BOLOGNA CENTRALE",

  // 3. AGGIORNAMENTO AUTOMATICO & HEALTH CHECK API
  DEFAULT_AUTO_REFRESH: true,       // Attivo di default (true / false)
  AUTO_REFRESH_SECONDS: 25,         // Ogni quanti secondi aggiornare tabellone e treno aperto
  DEFAULT_SHOW_API_LED: true,       // Mostra il puntino verde/rosso stato API nella barra superiore
  API_HEALTH_CHECK_SECONDS: 30,     // Ogni quanti secondi verificare il puntino stato API
  REQUEST_TIMEOUT_MS: 8000,         // Timeout massimo per ogni chiamata API (in millisecondi)

  // 4. CRONOLOGIA RICERCHE SALVATE
  DEFAULT_HISTORY_LIMIT: 5,         // Valore iniziale (come da tua richiesta: 5)
  MIN_HISTORY_LIMIT: 0,             // 0 = disattiva salvataggio cronologia
  MAX_HISTORY_LIMIT: 30,            // Massimo 30 ricerche salvate

  // 5. LINGUE DISPONIBILI
  // Per aggiungere una nuova lingua:
  // a) Crea il file nella cartella lang/ (es. lang/en_us.js) copiando lang/it_it.js
  // b) Aggiungi la voce qui sotto nell'array AVAILABLE_LANGUAGES
  DEFAULT_LANGUAGE: "it_it",
  AVAILABLE_LANGUAGES: [
    { code: "it_it", label: "Italiano (IT)", file: "lang/it_it.js" }
    // Esempio futura lingua:
    // { code: "en_us", label: "English (EN)", file: "lang/en_us.js" }
  ],

  // 6. COLORI E SIGLE CATEGORIE TRENO (Badge grafici)
  TRAIN_CATEGORIES: {
    FR:  { label: "Frecciarossa",   bg: "#C8102E", text: "#FFFFFF", border: "#9E0B22" },
    FA:  { label: "Frecciargento",  bg: "#E2E8F0", text: "#C8102E", border: "#CBD5E1" },
    FB:  { label: "Frecciabianca",  bg: "#FFFFFF", text: "#0F172A", border: "#94A3B8" },
    EC:  { label: "EuroCity",       bg: "#1D4ED8", text: "#FFFFFF", border: "#1E40AF" },
    EN:  { label: "EuroNight",      bg: "#312E81", text: "#FFFFFF", border: "#1E1B4B" },
    IC:  { label: "Intercity",      bg: "#0284C7", text: "#FFFFFF", border: "#0369A1" },
    ICN: { label: "Intercity Notte",bg: "#1E3A8A", text: "#FFFFFF", border: "#172554" },
    ITV: { label: "Italo",          bg: "#8B1A1A", text: "#FFFFFF", border: "#5E1010" },
    RV:  { label: "Regionale Veloce",bg: "#006847", text: "#FFFFFF", border: "#064E3B" },
    REG: { label: "Regionale",      bg: "#15803D", text: "#FFFFFF", border: "#166534" },
    MET: { label: "Metropolitano",  bg: "#0D9488", text: "#FFFFFF", border: "#115E59" },
    SFM: { label: "Servizio Ferrov. Metropolitano", bg: "#0F766E", text: "#FFFFFF", border: "#134E4A" },
    DEFAULT: { label: "Treno",      bg: "#475569", text: "#FFFFFF", border: "#334155" }
  },

  // 7. SEO E ICONE DEL SITO (meta description, titolo e favicon per Google)
  // Le icone devono essere file reali raggiungibili pubblicamente (non data URL).
  seo: {
    title: "Treni.Live — Monitoraggio circolazione ferroviaria in tempo reale",
    description: "Tabelloni arrivi e partenze, ritardi, binari e stato dei treni in tempo reale in tutte le stazioni italiane. Cerca una tratta e segui il tuo treno.",
    faviconUrl: "/favicon.svg",
    appleTouchIconUrl: "/apple-touch-icon.png"
  }
};
