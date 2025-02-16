import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { OcrResult } from "@shared/schema";
import * as Tesseract from 'tesseract.js';

interface Props {
  ocrResult: OcrResult;
  onSave: (result: OcrResult) => void;
}

export default function TextEditor({ ocrResult, onSave }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [editableTexts, setEditableTexts] = useState(ocrResult.editedText);
  const { toast } = useToast();

  useEffect(() => {
    const processImage = async () => {
      if (!canvasRef.current || ocrResult.originalText.length > 0) return;

      setIsProcessing(true);
      try {
        // Create an image element to load the base64 data
        const img = new Image();
        img.crossOrigin = "anonymous";

        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = ocrResult.imageUrl;
        });

        // Draw image to canvas to get clean data
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Failed to get canvas context");

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // Get clean image data
        const imageData = canvas.toDataURL('image/png');

        const result = await Tesseract.recognize(
          imageData,
          'eng',
          {
            logger: m => {
              if (m.status === 'recognizing text') {
                console.log(`Progress: ${(m.progress * 100).toFixed(2)}%`);
              }
            }
          }
        );

        console.log('Tesseract result:', result);

        if (!result.data.words || result.data.words.length === 0) {
          throw new Error("No text was detected in the image. Please ensure the image contains clear, readable text and try again.");
        }

        const words = result.data.words.map(word => ({
          text: word.text,
          bbox: [word.bbox.x0, word.bbox.y0, word.bbox.x1, word.bbox.y1] as [number, number, number, number],
          confidence: word.confidence,
        }));

        const processedTexts = words.map(w => ({
          text: w.text,
          bbox: w.bbox
        }));

        setEditableTexts(processedTexts);
        saveMutation.mutate({
          ...ocrResult,
          originalText: words,
          editedText: processedTexts,
        });

      } catch (error) {
        console.error("OCR Error:", error);
        toast({
          title: "OCR Processing Failed",
          description: error instanceof Error 
            ? error.message 
            : "Failed to process text in image. Please ensure the image is clear and try again.",
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
      }
    };

    processImage();
  }, [ocrResult.imageUrl]);

  useEffect(() => {
    const loadImage = async () => {
      if (!canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.src = ocrResult.imageUrl;

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
      };
    };

    loadImage();
  }, [ocrResult.imageUrl]);

  const saveMutation = useMutation({
    mutationFn: async (data: OcrResult) => {
      const res = await apiRequest("POST", `/api/ocr/${data.id}/save`, data);
      return res.json();
    },
    onSuccess: (data) => {
      onSave(data);
      toast({
        title: "Changes saved",
        description: "Your edits have been saved successfully",
      });
    },
  });

  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="text-sm text-muted-foreground">Processing image text...</span>
        <span className="text-xs text-muted-foreground">This may take a few moments</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <canvas ref={canvasRef} className="w-full" />
        {editableTexts.map((text, i) => (
          <Input
            key={i}
            value={text.text}
            onChange={(e) => {
              const newTexts = [...editableTexts];
              newTexts[i] = { ...text, text: e.target.value };
              setEditableTexts(newTexts);
            }}
            className="absolute border-primary/50 hover:border-primary focus:border-primary"
            style={{
              left: `${text.bbox[0]}px`,
              top: `${text.bbox[1]}px`,
              width: `${text.bbox[2] - text.bbox[0]}px`,
              minWidth: '50px',
            }}
          />
        ))}
      </div>
      <Button
        onClick={() => {
          saveMutation.mutate({
            ...ocrResult,
            editedText: editableTexts,
          });
        }}
        disabled={saveMutation.isPending}
      >
        {saveMutation.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        ) : null}
        Save Changes
      </Button>
    </div>
  );
}