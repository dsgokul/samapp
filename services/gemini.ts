import { GoogleGenAI, Type } from "@google/genai";
import { Quiz, SearchResult, WritingAssistResult, Flashcard } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getGeminiClient = () => ai;

// --- Quiz Generation ---
export const generateQuiz = async (topic: string, difficulty: string): Promise<Quiz> => {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Generate a ${difficulty} difficulty quiz about "${topic}" with 5 multiple choice questions.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswerIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING }
              }
            }
          }
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text) as Quiz;
};

// --- Advanced Flashcard Generation ---
export const generateFlashcards = async (
    topic: string, 
    count: number = 8, 
    difficulty: string = 'Intermediate',
    context: string = ''
): Promise<Omit<Flashcard, 'id' | 'box' | 'nextReview'>[]> => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Create ${count} advanced study flashcards about "${topic}".
  Difficulty Level: ${difficulty}.
  Context/Focus: ${context || 'General academic focus'}.
  
  The front should be a concept, term, or challenging question. 
  The back should be a clear, precise definition or answer.
  Ensure the content is accurate for a university-level student.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING }
            }
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text) as Omit<Flashcard, 'id' | 'box' | 'nextReview'>[];
};

// --- Research with Grounding ---
export const researchTopic = async (query: string): Promise<SearchResult> => {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Research and explain the following topic for a university student: "${query}". Provide a comprehensive summary using the latest available information.`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  const text = response.text || "No information found.";
  // Extract sources safely
  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  const sources = rawChunks.map(chunk => ({
    web: chunk.web ? {
        uri: chunk.web.uri || '',
        title: chunk.web.title || ''
    } : undefined
  }));

  return {
    text,
    sources
  };
};

// --- Writing Assistant ---
export const assistWriting = async (prompt: string, mode: 'summarize' | 'expand' | 'fix'): Promise<WritingAssistResult> => {
  const model = "gemini-3-flash-preview";
  let userPrompt = "";

  switch (mode) {
    case 'summarize':
      userPrompt = `Summarize the following text concisely:\n\n${prompt}`;
      break;
    case 'expand':
      userPrompt = `Expand on the following concept with examples and details:\n\n${prompt}`;
      break;
    case 'fix':
      userPrompt = `Proofread and improve the grammar/clarity of this text:\n\n${prompt}`;
      break;
  }

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
        systemInstruction: "You are an expert academic editor and writing coach."
    }
  });

  return {
    content: response.text || ""
  };
};

// --- Complex Reasoning (Math/Code) ---
export const solveComplexProblem = async (problem: string): Promise<string> => {
    // Using Pro for better reasoning capabilities on complex tasks
    const model = "gemini-3-pro-preview";
    const response = await ai.models.generateContent({
        model,
        contents: `Solve this problem step-by-step. If it involves code, provide the code. If it involves math, show the working.\n\nProblem: ${problem}`,
        config: {
            thinkingConfig: { thinkingBudget: 2048 } // Allow some thinking time
        }
    });
    return response.text || "Could not solve the problem.";
};
