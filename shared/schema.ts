import { pgTable, text, serial, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const ocrResults = pgTable("ocr_results", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  originalText: jsonb("original_text").$type<{
    text: string;
    bbox: [number, number, number, number];
    confidence: number;
  }[]>().notNull(),
  editedText: jsonb("edited_text").$type<{
    text: string;
    bbox: [number, number, number, number];
  }[]>().notNull(),
});

export const insertOcrResultSchema = createInsertSchema(ocrResults);
export type InsertOcrResult = z.infer<typeof insertOcrResultSchema>;
export type OcrResult = typeof ocrResults.$inferSelect;
