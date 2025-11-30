export enum AppState {
  IDLE = 'IDLE',
  GENERATING_QUESTION = 'GENERATING_QUESTION',
  INPUT_TEXT = 'INPUT_TEXT',
  GRADING_TEXT = 'GRADING_TEXT',
  TEXT_FEEDBACK = 'TEXT_FEEDBACK',
  RECORDING_AUDIO = 'RECORDING_AUDIO',
  GRADING_AUDIO = 'GRADING_AUDIO',
  FINAL_RESULT = 'FINAL_RESULT',
}

export interface Hint {
  word: string;
  reading: string;
  meaning: string;
}

export interface QuestionData {
  vietnamese: string;
  hints: Hint[];
  topic: string;
}

export interface TextGradeResult {
  score: number;
  isCorrect: boolean;
  correction: string; // Contains Kanji(Furigana) format
  explanation: string;
  betterAlternative?: string;
}

export interface AudioGradeResult {
  score: number;
  feedback: string;
  transcription: string;
}

export interface SessionData {
  question: QuestionData | null;
  userText: string;
  textGrade: TextGradeResult | null;
  attempts: number;
  userAudioBlob: Blob | null;
  audioGrade: AudioGradeResult | null;
}
