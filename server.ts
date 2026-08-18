import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

async function callDeepSeek(prompt: string, apiKey: string) {
  if (!apiKey) {
    throw new Error("DeepSeek API Key is missing. Please configure it in the Settings.");
  }

  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || "Failed to call DeepSeek API");
  }

  return data.choices[0].message.content;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Test Connection API
  app.post("/api/test-connection", async (req, res) => {
    try {
      const { apiKey } = req.body;
      if (!apiKey) return res.status(400).json({ error: "API Key is required for testing" });

      await callDeepSeek("Hi", apiKey);
      res.json({ success: true });
    } catch (error: any) {
      console.error(`Error testing connection:`, error);
      const msg = error.error?.message || error.message || "Connection failed";
      res.status(400).json({ error: msg });
    }
  });

  // Generate Story API
  app.post("/api/generate-story", async (req, res) => {
    try {
      const { grade, words } = req.body;
      const customKey = req.headers['x-api-key'] as string | undefined;
      const apiKey = customKey || process.env.DEEPSEEK_API_KEY;
      
      if (!apiKey) {
        return res.status(400).json({ error: `DeepSeek API Key is missing. Please configure it in the Settings.` });
      }

      if (!words || words.length === 0) {
        return res.status(400).json({ error: "Words are required" });
      }

      let gradeGuidelines = "";
      const g = parseInt(grade) || 3;
      if (g <= 2) {
        gradeGuidelines = `【1-2年级特别要求】：语言必须极度简练、充满童趣，像低幼绘本。多用叠词（如“红红的”、“蹦蹦跳跳”），句子极短，情节极其简单直接。总字数严格控制在80-100字左右。`;
      } else if (g <= 4) {
        gradeGuidelines = `【3-4年级特别要求】：语言生动通顺，可加入简单的对话和活泼的故事情节，适合中年级小学生的阅读习惯。总字数控制在150-200字左右。`;
      } else {
        gradeGuidelines = `【5-6年级特别要求】：语言可以更丰富优美，允许出现悬念、心理活动或科普探索元素。句子结构可稍微复杂，适合高年级。总字数控制在200-300字左右。`;
      }

      const prompt = `你是一个专业、富有创意的小学英语教师。
请根据以下提供的英语单词表，创作一个适合小学${grade}年级学生的【中文】短篇故事。
要求：
1. 故事内容必须生动有趣、富有想象力。
2. 中文故事必须巧妙地涵盖以下所有英语单词的核心意思（不要在故事中直接出现英文，全篇使用中文）。
3. ${gradeGuidelines}

英语单词表：${words.join(', ')}`;

      const storyText = await callDeepSeek(prompt, apiKey);

      res.json({ chineseStory: storyText });
    } catch (error: any) {
      console.error("Error generating story:", error);
      const msg = error.error?.message || error.message || "Failed to generate story";
      res.status(500).json({ error: msg });
    }
  });

  // Evaluate Writing API
  app.post("/api/evaluate-writing", async (req, res) => {
    try {
      const { grade, words, chineseStory, studentStory } = req.body;
      const customKey = req.headers['x-api-key'] as string | undefined;
      const apiKey = customKey || process.env.DEEPSEEK_API_KEY;
      
      if (!apiKey) {
        return res.status(400).json({ error: `DeepSeek API Key is missing. Please configure it in the Settings.` });
      }

      if (!studentStory) {
         return res.status(400).json({ error: "Student story is required" });
      }

      let evalGuidelines = "";
      const g = parseInt(grade) || 3;
      if (g <= 2) {
        evalGuidelines = `【1-2年级特别要求】：1-2年级的孩子词汇量很少，语法刚刚起步。请极其宽容，只纠正最基础的拼写错误。范文必须使用极其简单的单词和极短的简单句。`;
      } else if (g <= 4) {
        evalGuidelines = `【3-4年级特别要求】：3-4年级的孩子开始学习基础时态。可适度指出单复数、第三人称单数等基础语法错误。范文应包含自然流畅的简单句和少量连词。`;
      } else {
        evalGuidelines = `【5-6年级特别要求】：5-6年级的孩子已有一定基础。可以指出时态、介词等细节语法错误。范文可稍微地道一些，展现出高年级优秀作文水平。`;
      }

      const prompt = `你是一个专业、温和、极具鼓励性的小学英语教师。
你的学生（小学${grade}年级）根据以下中文故事，用英文进行了改写/翻译，并被要求使用特定的英语单词。

要求的英语单词：${words.join(', ')}

原版中文故事：
${chineseStory}

学生的英文作文：
${studentStory}

请直接从正文开始，**严禁输出任何开场白、寒暄或前言（例如：“好的，亲爱的宝贝……”等）**。
请在回复的【第一行】固定输出你的总评分，格式严格为：[SCORE: 具体数字] （例如：[SCORE: 88]）。
请在回复的【第二行】固定输出你的完成度，格式严格为：[COMPLETION_ARTICLE: 具体百分比] [COMPLETION_WORD: 具体百分比] （例如：[COMPLETION_ARTICLE: 100%] [COMPLETION_WORD: 75%]）。文章完成度 = 翻译的句子数 / 总句子数，单词完成度 = 使用的规定单词数 / 规定的总单词数。
从第三行开始给出排版极简、清晰的评价，使用适合小朋友的温和语气（使用Markdown格式）：
1. 📝 **单词检查**：简单用一句话确认要求的单词是否正确使用。
2. 🔍 **逐句拆解**：将学生的作文进行【每一句，每一句的拆解】。分别列出原句、正确的修改，并给出极其简短的点拨。在指出原文中的错误（无论是错误的单词还是句子）时，请务必使用Markdown删除线（例如：~~错误的单词或句子~~）来标记，这样前端才能将其显示为红色加粗中划线！
3. 🏆 **参考范文**：给出一篇符合${grade}年级水平的地道参考作文。
4. 💯 **最终评分**：放在最后，给出一个具体的得分。**强制计分规则：采用加分制！每翻译完成一句，加上 (100 / 中文故事总句子数) 的分数（即基础分 = 完成的句子数 × (100 / 总句子数)）。最终总评分 = 基础分 × 单词完成度。** 请简单列出得分明细与计算过程（例如：原文共4句，翻译了3句，基础分为 3 × 25 = 75分；单词完成度为 80% (使用了4个规定单词中的3个)，总评分 = 75 × 80% = 60分。如果有小数请四舍五入为整数），最后用极简的一句话总结鼓励。注意：请将计算出的最终总评分整数填写在第一行的 [SCORE: 数字] 中！

${evalGuidelines}`;

      const feedbackText = await callDeepSeek(prompt, apiKey);
      
      let finalScore = "";
      let articleCompletion = "";
      let wordCompletion = "";
      let cleanFeedback = feedbackText;
      const scoreMatch = cleanFeedback.match(/\[SCORE:\s*(\d+)\]/i);
      if (scoreMatch) {
        finalScore = scoreMatch[1];
        cleanFeedback = cleanFeedback.replace(/\[SCORE:\s*\d+\]\s*/i, '');
      }
      const articleMatch = cleanFeedback.match(/\[COMPLETION_ARTICLE:\s*([^\]]+)\]/i);
      if (articleMatch) {
        articleCompletion = articleMatch[1];
        cleanFeedback = cleanFeedback.replace(/\[COMPLETION_ARTICLE:\s*[^\]]+\]\s*/i, '');
      }
      const wordMatch = cleanFeedback.match(/\[COMPLETION_WORD:\s*([^\]]+)\]/i);
      if (wordMatch) {
        wordCompletion = wordMatch[1];
        cleanFeedback = cleanFeedback.replace(/\[COMPLETION_WORD:\s*[^\]]+\]\s*/i, '');
      }

      res.json({ feedback: cleanFeedback, score: finalScore, articleCompletion, wordCompletion });
    } catch (error: any) {
      console.error("Error evaluating story:", error);
      const msg = error.error?.message || error.message || "Failed to evaluate writing";
      res.status(500).json({ error: msg });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
