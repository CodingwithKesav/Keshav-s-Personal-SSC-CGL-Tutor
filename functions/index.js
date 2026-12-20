import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import OpenAI from "openai";

initializeApp();
const OPENAI_API_KEY = defineSecret("OPENAI_API_KEY");
const OWNER_EMAIL = "codingwithkesav@gmail.com";

export const studyTutor = onRequest(
  { cors: true, secrets: [OPENAI_API_KEY], maxInstances: 5 },
  async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

    try {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : "";
      if (!token) return res.status(401).json({ error: "Sign in required." });

      const decoded = await getAuth().verifyIdToken(token);
      if (!decoded.email_verified ||
          decoded.email?.toLowerCase() !== OWNER_EMAIL.toLowerCase()) {
        return res.status(403).json({ error: "This tutor is private to its owner." });
      }

      const { message, context } = req.body || {};
      if (typeof message !== "string" || !message.trim() || message.length > 8000) {
        return res.status(400).json({ error: "Enter a message (maximum 8,000 characters)." });
      }

      const openai = new OpenAI({ apiKey: OPENAI_API_KEY.value() });
      const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        instructions: `You are the user's personal SSC CGL tutor. Teach from absolute basics, explain in simple Indian English, use small steps and examples, then give a short practice question. Be accurate about SSC CGL and distinguish Tier I from Tier II. Use the learner data as context, not as verified exam rules. Identify weak topics and suggest a focused next step. Never claim to have saved data; the website saves it.`,
        input: `LEARNER CONTEXT:\n${JSON.stringify(context || {}).slice(0, 12000)}\n\nQUESTION:\n${message}`
      });
      return res.status(200).json({ answer: response.output_text || "I couldn't form an answer. Please try again." });
    } catch (err) {
      console.error("studyTutor error", err);
      return res.status(500).json({ error: "AI tutor request failed. Check function logs and API configuration." });
    }
  }
);