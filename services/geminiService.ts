
import { GoogleGenAI } from "@google/genai";

export const getSubnetExplanation = async (ip: string, prefix: number, result: any): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Explain in simple terms (as if teaching a TJKT high school student) how the subnetting for ${ip}/${prefix} works.
      Context:
      - Network ID: ${result.networkId}
      - Subnet Mask: ${result.subnetMask}
      - Broadcast: ${result.broadcast}
      - Usable Range: ${result.firstHost} to ${result.lastHost}
      - Total Usable IPs: ${result.usableHosts}
      
      Give a step-by-step breakdown using binary logic if possible. Use Indonesian language (Bahasa Indonesia) as the primary language, but keep technical terms in English.`,
    });
    return response.text || "No explanation generated.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating explanation. System overloaded.";
  }
};
