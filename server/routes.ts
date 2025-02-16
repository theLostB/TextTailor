import type { Express } from "express";
import { createServer } from "http";
import multer from "multer";
import { storage } from "./storage";
import { insertOcrResultSchema } from "@shared/schema";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

export async function registerRoutes(app: Express) {
  app.post("/api/upload", upload.single("image"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No image uploaded" });
    }

    // In a real app, we'd store the image and return a URL
    const mockImageUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
    
    const result = await storage.saveOcrResult({
      imageUrl: mockImageUrl,
      originalText: [],
      editedText: [],
    });

    res.json(result);
  });

  app.post("/api/ocr/:id/save", async (req, res) => {
    const id = parseInt(req.params.id);
    const data = insertOcrResultSchema.parse(req.body);
    const result = await storage.saveOcrResult({ ...data, id });
    res.json(result);
  });

  const httpServer = createServer(app);
  return httpServer;
}
