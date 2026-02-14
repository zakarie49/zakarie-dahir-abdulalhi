
import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY || "";

/**
 * SAVEBOOK AI: Nidaamka fahamka luuqadda iyo sawirka.
 */
export const editImageWithGemini = async (base64Image: string, prompt: string, otherImages: string[] = []): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const cleanedBase64 = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, "");

  // System Instruction aad u xooggan oo fahamka Soomaaliga ku dhisan
  const systemContext = `STRICT OPERATING PROTOCOL for SaveBook Pro AI:
  
  LANGUAGE & CONTEXT:
  - The user will likely prompt in Somali. You must accurately translate and interpret Somali visual terms.
  - "Tarexad": A traditional Somali headscarf that drapes over the head and shoulders. It is distinct from a tight hijab; it is more flowy and elegant.
  - "Jaakad/Vest": Professional media vest, often with text like 'HogolDigital' or 'SAVEBOOK'.
  - "Baddal/Iga dhig/Ka dhig": Direct instructions to modify, change, or transform.
  
  EDITING RULES:
  1. PRESERVATION FIRST: Do NOT change the person's face, identity, or body structure unless explicitly asked ("baddal wejiga").
  2. CLOTHING LOGIC: If asked to add a Tarexad, place it naturally over the head. If the person is wearing a professional vest/jacket, keep the vest visible and sharp.
  3. LIGHTING: Ensure the new elements (like the Tarexad) have the exact same lighting and shadows as the original photo.
  4. NO DISTORTION: Keep the photo realistic. No cartoonish effects unless requested.
  
  USER REQUEST: ${prompt}`;

  try {
    const parts: any[] = [
      {
        inlineData: {
          data: cleanedBase64,
          mimeType: 'image/jpeg',
        },
      }
    ];

    // Reference images for style or character consistency
    otherImages.forEach(img => {
      parts.push({
        inlineData: {
          data: img.replace(/^data:image\/(png|jpeg|webp);base64,/, ""),
          mimeType: 'image/jpeg',
        }
      });
    });

    parts.push({ text: systemContext });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("Ma jiro sawir laga helay model-ka. Fadlan hubi tilmaantaada.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const generateImageWithGemini = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });

  const creationContext = `Create an ultra-realistic 8K image.
  Understand Somali cultural requests:
  - "Tarexad": Somali traditional headscarf/hijab draping over shoulders.
  - "Gabar Soomaali ah": Somali woman with authentic features.
  - "Media Photographer": Professional with camera and branded vest.
  Prompt: ${prompt}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: creationContext }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("Ma jiro sawir laga helay model-ka.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
