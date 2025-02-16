import { ocrResults, type OcrResult, type InsertOcrResult } from "@shared/schema";

export interface IStorage {
  saveOcrResult(result: InsertOcrResult): Promise<OcrResult>;
  getOcrResult(id: number): Promise<OcrResult | undefined>;
}

export class MemStorage implements IStorage {
  private results: Map<number, OcrResult>;
  private currentId: number;

  constructor() {
    this.results = new Map();
    this.currentId = 1;
  }

  async saveOcrResult(result: InsertOcrResult): Promise<OcrResult> {
    const id = this.currentId++;
    const ocrResult = {
      id,
      imageUrl: result.imageUrl,
      originalText: Array.isArray(result.originalText) ? result.originalText : [],
      editedText: Array.isArray(result.editedText) ? result.editedText : []
    };
    this.results.set(id, ocrResult);
    return ocrResult;
  }

  async getOcrResult(id: number): Promise<OcrResult | undefined> {
    return this.results.get(id);
  }
}

export const storage = new MemStorage();