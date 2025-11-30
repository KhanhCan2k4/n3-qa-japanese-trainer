import { GoogleGenAI, Schema, Type } from "@google/genai";
import { 
  SYSTEM_INSTRUCTION_GENERATOR, 
  SYSTEM_INSTRUCTION_TEXT_GRADER, 
  SYSTEM_INSTRUCTION_AUDIO_GRADER 
} from "../constants";
import { QuestionData, TextGradeResult, AudioGradeResult } from "../types";

const createClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Schemas ---

const GENERATOR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    vietnamese: { type: Type.STRING },
    topic: { type: Type.STRING },
    hints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          reading: { type: Type.STRING },
          meaning: { type: Type.STRING },
        }
      }
    }
  },
  required: ["vietnamese", "hints"]
};

const TEXT_GRADER_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER },
    isCorrect: { type: Type.BOOLEAN },
    correction: { type: Type.STRING },
    explanation: { type: Type.STRING },
    betterAlternative: { type: Type.STRING },
  },
  required: ["score", "isCorrect", "correction", "explanation"]
};

const AUDIO_GRADER_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER },
    transcription: { type: Type.STRING },
    feedback: { type: Type.STRING },
  },
  required: ["score", "feedback", "transcription"]
};

// --- Helpers ---

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result as string;
      // Remove data url prefix (e.g. "data:audio/wav;base64,")
      resolve(base64data.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// --- API Calls ---

export const generateQuestion = async (): Promise<QuestionData> => {
  const ai = createClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: "Generate a new exercise.",
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_GENERATOR,
      responseMimeType: "application/json",
      responseSchema: GENERATOR_SCHEMA,
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  return JSON.parse(text) as QuestionData;
};

export const gradeTextSubmission = async (
  question: string,
  userAnswer: string
): Promise<TextGradeResult> => {
  const ai = createClient();
  
  const prompt = `
    Vietnamese Source: ${question}
    Student Translation: ${userAnswer}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_TEXT_GRADER,
      responseMimeType: "application/json",
      responseSchema: TEXT_GRADER_SCHEMA,
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  return JSON.parse(text) as TextGradeResult;
};

export const gradeAudioSubmission = async (
  referenceText: string,
  audioBlob: Blob
): Promise<AudioGradeResult> => {
  const ai = createClient();
  const base64Audio = await blobToBase64(audioBlob);

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: {
      parts: [
        {
          text: `Reference Japanese Text: ${referenceText}\n\nPlease grade the pronunciation in the attached audio based on this reference text.`
        },
        {
          inlineData: {
            mimeType: audioBlob.type || 'audio/webm',
            data: base64Audio
          }
        }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_AUDIO_GRADER,
      responseMimeType: "application/json",
      responseSchema: AUDIO_GRADER_SCHEMA,
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  return JSON.parse(text) as AudioGradeResult;
};
