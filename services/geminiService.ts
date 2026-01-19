
import { GoogleGenAI } from "@google/genai";

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

const base64ToFile = (base64: string, filename: string, mimeType: string): File => {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return new File([blob], filename, { type: mimeType });
};


export const generateListing = async (files: File[]) => {
  // Ensure API_KEY is available
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not set. Please set it in your environment variables.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const imageParts = await Promise.all(
    files.map(fileToGenerativePart)
  );

  const prompt = `
Act as a professional E-commerce Strategist and Valuation Expert. Your task is to turn the raw photo(s) into a high-performing eBay and Facebook Marketplace listing. Analyze the provided image(s) and generate a complete report.

### WORKFLOW:
1.  **IMAGE ANALYSIS**: Identify the brand, specific model, and condition. Use your visual reasoning to spot flaws, wear, or unique selling points (e.g., "vintage label," "limited edition color").

2.  **AD TITLE**: Generate a 75-80 character title optimized for search. 
    Formula: [Brand] [Model/Series] [Main Benefit/Material] [Size/Specs] [Condition Tag].

3.  **ITEM DESCRIPTION**: 
    - Write a compelling 'hook' in the first 2 sentences.
    - Use a structured Markdown list for Features and Technical Specs. **Crucially, use the Google Search tool to find the official specifications for the identified product to ensure complete accuracy.**
    - Include a clear 'Condition Report' based on the photos. **For items that appear to be brand new, keep this section concise and professional. Avoid stating the obvious (e.g., "item has no scratches" for a new item in a box). For used items, be specific about any visible flaws.**

4.  **REAL-TIME VALUATION (CRITICAL)**:
    - Use the Google Search tool to find "Recently Sold" prices from the last 90 days on eBay Australia and local Facebook Marketplace trends for this exact item.
    - Provide a 'Suggested List Price' (to allow for negotiation) and a 'Firm Sale Price' in AUD.
    - State the 'Market Pulse' (e.g., "High demand, low supply").

5.  **PHOTO AUDIT & ENHANCEMENT**:
    - Briefly describe the quality of the original photos (e.g., lighting, focus).
    - State that the images have been automatically enhanced for a professional look by placing the product on a clean, studio background with soft lighting.

### FORMAT: 
Deliver the entire response in Markdown format. Use H2 (##) for each of the 5 main section titles (e.g., ## Ad Title, ## Item Description). This is a strict formatting requirement.
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [...imageParts, { text: prompt }] }],
      config: {
        tools: [{googleSearch: {}}],
      },
    });

    return {
        text: response.text,
        groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [],
    };
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to generate listing. The AI service may be unavailable or encountered an error.");
  }
};


export const generateStudioMockup = async (file: File): Promise<File> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const imagePart = await fileToGenerativePart(file);

  const prompt = `
    Analyze the product in the image.
    Your task is to place this exact product into a new, realistic studio mockup scene.
    Follow these rules strictly:
    1.  Create a consistent, professional studio environment with these exact specifications:
        - Surface: A clean, solid white surface with a very subtle, soft reflection of the product base.
        - Background: A seamless, curved cyclorama wall, transitioning smoothly from the surface. The background color should be a light, neutral gray with the hex code #f0f2f5.
        - Lighting: The main light source is a large, diffused softbox positioned high and to the top-left at a 45-degree angle. This should create soft, natural-looking shadows to the bottom-right of the product. A subtle fill light should be present from the right to minimize harsh shadow lines.
    2.  Match the product's lighting to the new scene to ensure it looks naturally placed. Shadows must be accurate.
    3.  Do NOT alter the product itself. Its shape, color, branding, labels, and any existing wear or imperfections must remain identical to the original.
    4.  The final output image should be a photorealistic composition, indistinguishable from a professional product shoot.
    5.  The product should be the central focus of the new image.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [imagePart, { text: prompt }],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64Data = part.inlineData.data;
        const mimeType = part.inlineData.mimeType;
        const newFilename = `studio_${Date.now()}_${file.name}`;
        return base64ToFile(base64Data, newFilename, mimeType);
      }
    }

    throw new Error("AI did not return an image. Please try again.");

  } catch (error) {
    console.error("Error generating studio mockup for file:", file.name, error);
    const errorMessage = error instanceof Error ? error.toString() : 'An unknown error occurred';
    if (errorMessage.includes('SAFETY')) {
         throw new Error(`Could not process one of the images due to safety restrictions. Please try a different image.`);
    }
    throw new Error("Failed to create studio mockup. The AI service may have encountered an error with one of the images.");
  }
};
