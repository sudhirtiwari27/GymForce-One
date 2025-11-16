import { GoogleGenAI } from "@google/genai";

/**
 * Factory function to create a new GoogleGenAI instance.
 * It's crucial to create a new instance for each API call to ensure the most
 * up-to-date API key from the environment is used, especially in contexts
 * where the key might be updated dynamically (like in a multi-user environment).
 * @returns A configured GoogleGenAI instance.
 * @throws {Error} if the API_KEY environment variable is not set.
 */
const getAi = () => {
    // We must create a new instance each time to ensure the most up-to-date API key is used.
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API_KEY environment variable not set");
    }
    return new GoogleGenAI({ apiKey });
}

/**
 * Fetches a random, motivating workout tip from the Gemini API.
 * @returns A promise that resolves to a string containing the workout tip.
 *          Returns a fallback message if the API call fails.
 */
export const getWorkoutTip = async (): Promise<string> => {
  try {
    const ai = getAi();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Give me a concise and motivating workout tip for today. Be creative and inspiring.',
      config: {
        // A higher temperature (closer to 1.0) results in more creative and varied responses.
        // A lower temperature results in more deterministic, less random responses.
        temperature: 0.8,
        maxOutputTokens: 100,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Error fetching workout tip:", error);
    return "Could not fetch a workout tip. Remember: consistency is key to results!";
  }
};

/**
 * Generates a workout plan for the day based on the user's last workout.
 * It asks the Gemini API to suggest a complementary workout focusing on a different muscle group.
 * @param lastWorkout A string describing the last workout (e.g., "chest day", "legs").
 * @returns A promise that resolves to a Markdown-formatted string with the workout plan.
 *          Returns a fallback message if the API call fails.
 */
export const getTodaysWorkoutPlan = async (lastWorkout: string): Promise<string> => {
  try {
    const ai = getAi();
    const prompt = `My last workout was focused on ${lastWorkout}. Recommend a balanced workout plan for today that complements that. Focus on a different major muscle group. Provide 4-5 key exercises, including the number of sets and reps for each. Format the response clearly using Markdown.`;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
       config: {
        temperature: 0.7,
        maxOutputTokens: 500,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Error fetching workout plan:", error);
    return "Could not generate a workout plan. A great default is a full-body workout or some light cardio!";
  }
};
