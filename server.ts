import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lazy-initialize GoogleGenAI to prevent startup crashes if GEMINI_API_KEY is not configured yet.
let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured. Please add it in your Secrets/Environment variables.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set body parser limits for selfie upload (base64 images)
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // API Route 1: Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // API Route 2: Face / Selfie Verification using Gemini
  app.post("/api/verify-selfie", async (req, res) => {
    try {
      const { image, employeeName } = req.body;
      if (!image) {
        res.status(400).json({ success: false, error: "Image data is required" });
        return;
      }

      // Convert base64 to parts for Gemini API
      // Format usually is: data:image/jpeg;base64,...
      const matches = image.match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (!matches) {
        res.status(400).json({ success: false, error: "Invalid image format. Must be base64 data URI." });
        return;
      }

      const mimeType = matches[1];
      const base64Data = matches[2];

      const ai = getAiClient();
      
      // Call Gemini 2.5 Flash to inspect the photo
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType
                }
              },
              {
                text: `You are a strict automated Face Verification agent for an office attendance system (Online Attendance System).
Verify if this photo uploaded by employee "${employeeName || "Employee"}" is a valid, high-quality, clear selfie of a human face taken in a professional or normal context.

Evaluate the image and output a JSON response with the following strictly structured fields:
{
  "is_valid": true or false (true if there is a clear human face, not dark, not empty, not a photo of a screen, and looks like a real person),
  "confidence_score": 0.0 to 1.0 (float reflecting face detection confidence),
  "feedback": "Short description in English about the photo quality (e.g. 'Face detected clearly and lighting is excellent' or 'Camera view is too dark, please retake')",
  "brightness_check": "good", "too_dark", or "too_bright",
  "face_detected": true or false
}

Respond ONLY with this JSON block. Do not wrap it in markdown code blocks or add extra conversational words.`
              }
            ]
          }
        ]
      });

      const responseText = response.text || "{}";
      // Clean up potential markdown formatting if returned
      const jsonText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      const analysisResult = JSON.parse(jsonText);

      res.json({
        success: true,
        verification: analysisResult
      });
    } catch (error: any) {
      console.error("Error verifying selfie:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to process photo verification."
      });
    }
  });

  // API Route 3: HR Attendance & Performance Insights (Gemini)
  app.post("/api/hr-insights", async (req, res) => {
    try {
      const { attendanceRecords, employeesList, month } = req.body;
      if (!attendanceRecords || !Array.isArray(attendanceRecords)) {
        res.status(400).json({ success: false, error: "Attendance records are required" });
        return;
      }

      const ai = getAiClient();
      const prompt = `You are an Expert HR Analyst in the "Online Attendance System".
Here is the employee attendance data for the month of ${month || "current month"}:

Registered Employees:
${JSON.stringify(employeesList || [])}

Attendance Records (Present, Late, Leave, Sick, Absent, including working hours):
${JSON.stringify(attendanceRecords)}

Provide a professional, deep analysis and recommendation report for HR in English. The analysis should cover:
1. **Attendance Summary**: Overall attendance percentage rate, average lateness duration, and who is the most disciplined.
2. **Issue/Trend Identification**: Employees who are frequently late or frequently request leaves, along with any lateness patterns (e.g., Monday trends).
3. **HR Action Recommendations**: Advice on improving discipline, reward systems, or personalized counseling approaches.

Provide the response in structured Markdown format with clear subheadings, bullet lists, and proper English grammar.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
      });

      res.json({
        success: true,
        insights: response.text || "Failed to retrieve AI insights."
      });
    } catch (error: any) {
      console.error("Error generating HR insights:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to generate HR insights."
      });
    }
  });

  // API Route 4: Interactive HR Assistant (Chatbot)
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, employeeProfile } = req.body;
      if (!message) {
        res.status(400).json({ success: false, error: "Message is required" });
        return;
      }

      const ai = getAiClient();
      
      const systemInstruction = `You are the "AI Attendance Assistant", a smart HR assistant system in English for the "Online Attendance System".
You help employees and HR understand work policies, provide advice, and analyze their attendance status in a friendly, professional, and accurate manner.

Here is the current user's profile:
${JSON.stringify(employeeProfile || { name: "Guest", role: "Employee" })}

Our office basic guidelines & policies:
- Regular check-in time: 08:00 AM (Lateness tolerance up to 15 minutes).
- Regular check-out time: 05:00 PM.
- Attendance clock-in/out requires a selfie photo and Geolocation within the designated office geofence area (radius of 150m).
- Leave, sick, or annual leave requests must be submitted at least one day prior (H-1) or on the day itself before the work check-in window ends.

Answer the user's questions politely, helpfully, and matching their profile. Use Markdown for text formatting.`;

      // Structure conversational history for Gemini API
      // Map general history [{role: 'user'|'model', text: '...'}] to Gemini contents format
      const contents = [];
      
      if (history && Array.isArray(history)) {
        for (const turn of history) {
          contents.push({
            role: turn.role === "assistant" ? "model" : "user",
            parts: [{ text: turn.text }]
          });
        }
      }
      
      // Add system instruction as part of current prompt context or via systemInstruction configuration if supported.
      // In @google/genai, systemInstruction can be passed in config.
      contents.push({
        role: "user",
        parts: [{ text: message }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction
        }
      });

      res.json({
        success: true,
        reply: response.text || "Sorry, I cannot respond at the moment."
      });
    } catch (error: any) {
      console.error("Error in chatbot api:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to process your message."
      });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
