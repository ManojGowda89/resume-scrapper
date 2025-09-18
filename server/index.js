// index.js
const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();
const upload = multer();

app.use(cors());
app.use(express.json());

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

if (!PERPLEXITY_API_KEY) {
  console.error("Error: PERPLEXITY_API_KEY not set in environment variables.");
  process.exit(1);
}

// Call Perplexity AI API
async function callPerplexityChat(resumeText) {
  const prompt = `You are an AI career assistant. 
Analyze the following resume text and return a JSON object with at least 5 job recommendations and 5 upskilling video/course suggestions. 

Resume:
${resumeText}

⚠️ Rules:
- Return strictly valid JSON.
- Always include a "jobs" array with **minimum 5 job roles** (include title, company, location).
- Always include an "upskills" array with **minimum 5 items** (include title, url, provider).
- Do not include extra commentary, only JSON.

Example format:
{
  "jobs": [
    { "title": "Frontend Developer", "company": "Tech Co", "location": "Remote" },
    { "title": "Backend Developer", "company": "Innotech", "location": "Bengaluru" },
    { "title": "Full Stack Engineer", "company": "StartUp Hub", "location": "Remote" },
    { "title": "DevOps Engineer", "company": "Cloudify", "location": "Hyderabad" },
    { "title": "Software Engineer", "company": "GlobalSoft", "location": "Remote" }
  ],
  "upskills": [
    { "title": "React JS Full Course", "url": "https://youtube.com/...", "provider": "YouTube" },
    { "title": "Node.js Masterclass", "url": "https://youtube.com/...", "provider": "YouTube" },
    { "title": "AWS DevOps Crash Course", "url": "https://udemy.com/...", "provider": "Udemy" },
    { "title": "System Design Basics", "url": "https://youtube.com/...", "provider": "YouTube" },
    { "title": "MongoDB for Developers", "url": "https://coursera.org/...", "provider": "Coursera" }
  ]
}
`;

  try {
    const response = await axios.post(
      "https://api.perplexity.ai/chat/completions",
      {
        model: "sonar-pro",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error(
      "Perplexity API error:",
      error.response?.data || error.message || error.toString()
    );
    throw new Error("AI parsing failed");
  }
}

app.post("/api/parseResume", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No resume file uploaded" });
    }

    // Extract text from uploaded PDF buffer
    const pdfData = await pdfParse(req.file.buffer);
    const resumeText = pdfData.text;

    if (!resumeText || resumeText.trim().length === 0) {
      return res
        .status(422)
        .json({ error: "Uploaded PDF contains no readable text" });
    }

    // Call Perplexity AI with extracted resume text
    const aiResponse = await callPerplexityChat(resumeText);

    // Try to parse AI response JSON
    let parsedResult;
    try {
      parsedResult = JSON.parse(aiResponse);
    } catch {
      return res.json({
        rawAIResponse: aiResponse,
        message:
          "Failed to parse AI response as JSON. Returning raw response text.",
      });
    }

    res.json(parsedResult);
  } catch (error) {
    console.error("Error processing request:", error);
    res
      .status(500)
      .json({ error: error.message || "Internal server error occurred" });
  }
});

const PORT = process.env.PORT || 7000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
