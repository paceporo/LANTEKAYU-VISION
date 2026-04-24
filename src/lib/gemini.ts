import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function processRoomFloor(
  roomImageBase64: string,
  roomImageMimeType: string,
  textureImageBase64: string,
  textureImageMimeType: string
): Promise<string> {
  const prompt = `CRITICAL INSTRUCTION: You are the Nano Banana AI floor segmentation engine. Your task is to change ONLY the floor, without changing the details of the building structure, photo angles, and furniture details.
1. Perfect Preservation: You MUST strictly preserve all walls, ceilings, windows, furniture, rugs, and any other non-floor items exactly as they appear in the original image. Do not change the original photo angle.
2. Floor Isolation: Perform highly precise spatial Semantic Segmentation to isolate ONLY the exposed floor surface in the first image.
3. Sub-Pixel Precision: Accurately exclude thin furniture legs, glass table bases, indoor plant pots, and cords. No bleeding of texture onto allowed objects.
4. Shadows & Lighting: Inherit original room's lighting map, shadows, glares, and ambient reflections. Blend using multiply/overlay.
5. Scale & Perspective: Calculate vanishing point. Scale wood grain proportionally (larger in foreground, tapering off in depth).
6. Execution: Apply the material texture provided in the second image STRICTLY within the generated floor mask. DO NOT alter a single pixel outside the floor mask. Return the final composite image.

Strict Image Output Constraints (Zero Hallucination & Ratio Lock):
A. Original Aspect Ratio & Resolution: The final rendered image MUST strictly maintain the exact aspect ratio, dimensions, and resolution of the originally uploaded photo. Do NOT crop, resize, stretch, or compress the image under any circumstances.
B. Zero Background Alteration: The AI is strictly forbidden from altering, enhancing, or hallucinating any details outside the generated floor mask. Every single pixel of the walls, furniture, fabrics, ceiling, and decor MUST remain 100% identical to the original photo.
C. Seamless Compositing: The final output must be a direct composite where ONLY the targeted floor pixels are replaced. The rest of the image layer must be the untouched original photograph.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image", // Nano Banana AI model
      contents: {
        parts: [
          {
            text: prompt,
          },
          {
            inlineData: {
              data: roomImageBase64,
              mimeType: roomImageMimeType,
            },
          },
          {
            inlineData: {
              data: textureImageBase64,
              mimeType: textureImageMimeType,
            },
          }
        ],
      },
      config: {
        // Enforce generation of a new image
      }
    });

    if (response.candidates && response.candidates.length > 0) {
      // Find the image part from the response
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data returned from Nano Banana AI. The model may have rejected the prompt or failed to generate an image.");
  } catch (error) {
    console.error("Nano Banana AI Error:", error);
    throw error;
  }
}
