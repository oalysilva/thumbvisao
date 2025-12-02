import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the script and image to generate a magnetic title.
 * Uses gemini-3-pro-preview (Gemini 3) for superior reasoning and multimodal capabilities.
 */
export const generateMagneticTitle = async (
  script: string,
  imageBase64: string
): Promise<string> => {
  try {
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            text: `
            Você é um especialista em Marketing Digital e Social Media para a área da saúde.
            
            Tarefa: Crie um título "magnético" (curto, impactante e estilo click-bait ético) para um thumbnail de Instagram Reels do "Laboratório Visão".
            
            Contexto Visual: A imagem fornecida é um frame do vídeo.
            Roteiro do Vídeo: "${script}"
            
            Requisitos do Título:
            1. Deve ser curto (máximo 12 palavras).
            2. Deve gerar curiosidade ou urgência.
            3. Deve estar em Português do Brasil.
            4. NÃO use aspas no output final.
            5. O foco é saúde, exames, bem-estar ou prevenção.
            6. IMPORTANTE: Identifique 1 ou 2 palavras-chave mais impactantes e coloque-as entre asteriscos (*) para destaque visual. Exemplo: "O perigo *silencioso* da *diabetes*".
            
            Retorne APENAS o texto do título formatado. Nada mais.
            `
          },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          }
        ]
      },
      config: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
      }
    });

    return response.text?.trim() || "Título não gerado";
  } catch (error) {
    console.error("Erro ao gerar título:", error);
    throw new Error("Falha ao conectar com o Gemini 3.");
  }
};

/**
 * Enhances the image using Nano Banana (gemini-2.5-flash-image).
 * Applies a "professional retouch" look.
 */
export const enhanceImageWithAI = async (
  imageBase64: string
): Promise<string> => {
  try {
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;

    // Switched to gemini-2.5-flash-image (Nano Banana) for better availability/compatibility
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            text: "Professional photo retouch for a medical social media thumbnail. Improve lighting, clarity, skin texture, and color balance to look like a high-end 4K advertisement. Ensure the image is sharp and high resolution. Keep the person's face and identity exactly the same, just improve the image quality significantly."
          },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          }
        ]
      },
      config: {
         imageConfig: {
           aspectRatio: "9:16"
         }
      }
    });

    // Extract image from response
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
           return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("Nenhuma imagem retornada pelo Nano Banana.");

  } catch (error) {
    console.error("Erro ao otimizar imagem:", error);
    throw new Error("Falha na otimização com Nano Banana (2.5 Flash Image).");
  }
};

/**
 * Uses Generative AI to fill the borders/background of the image.
 */
export const expandImageBackground = async (
  imageBase64: string
): Promise<string> => {
  try {
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            text: "The provided image has blank/white borders or is cropped. Generate a new version of this image that seamlessly fills the entire 9:16 frame. Extend the background naturally matching the existing environment (blur, wall, office). High resolution, sharp details. Do NOT change the person's face or position, just extend the background to fill the empty space."
          },
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64
            }
          }
        ]
      },
      config: {
        imageConfig: {
           aspectRatio: "9:16"
        }
      }
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
           return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("Falha ao gerar preenchimento.");
  } catch (error) {
    console.error("Erro no preenchimento generativo:", error);
    throw new Error("Falha ao expandir imagem com IA.");
  }
};
