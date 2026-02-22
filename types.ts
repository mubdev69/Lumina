
export enum Language {
  ENGLISH = 'English',
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  CHINESE = 'Chinese',
  JAPANESE = 'Japanese',
  KOREAN = 'Korean',
  PORTUGUESE = 'Portuguese',
  RUSSIAN = 'Russian',
  ITALIAN = 'Italian'
}

export enum Voice {
  KORE = 'Kore',
  PUCK = 'Puck',
  CHARON = 'Charon',
  FENRIR = 'Fenrir',
  ZEPHYR = 'Zephyr'
}

export interface TranslationResult {
  originalText: string;
  translatedText: string;
  language: Language;
}

export interface PDFMetadata {
  numPages: number;
  currentPage: number;
  title?: string;
}

export enum AppState {
  IDLE = 'idle',
  LOADING = 'loading',
  READING = 'reading',
  ERROR = 'error'
}

export interface SpeechController {
  stop: () => void;
  promise: Promise<void>;
}
