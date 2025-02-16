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
  const containerRef = useRef<HTMLDivElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [editableTexts, setEditableTexts] = useState(ocrResult.editedText);
  const [scale, setScale] = useState(1);
  const { toast } = useToast();

  useEffect(() => {
    const processImage = async () => {
      if (!canvasRef.current || ocrResult.originalText.length > 0) return;

      setIsProcessing(true);
      try {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = ocrResult.imageUrl;
        });

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Failed to get canvas context");

        // Set canvas size to match container width while maintaining aspect ratio
        const container = containerRef.current;
        if (container) {
          const containerWidth = container.clientWidth;
          const scale = containerWidth / img.width;
          setScale(scale);

          canvas.width = containerWidth;
          canvas.height = img.height * scale;

          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
        }

        const result = await Tesseract.recognize(
          ocrResult.imageUrl,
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

        const words = result.data.words.map(w => ({
          text: w.text,
          bbox: [w.bbox.x0, w.bbox.y0, w.bbox.x1, w.bbox.y1] as [number, number, number, number],
          confidence: w.confidence,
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
      <div ref={containerRef} className="relative overflow-hidden border rounded-lg shadow-sm">
        <canvas ref={canvasRef} className="w-full" />
        <div className="absolute inset-0">
          {editableTexts.map((text, i) => (
            <Input
              key={i}
              value={text.text}
              onChange={(e) => {
                const newTexts = [...editableTexts];
                newTexts[i] = { ...text, text: e.target.value };
                setEditableTexts(newTexts);
              }}
              className="absolute border-primary/50 hover:border-primary focus:border-primary bg-white/80"
              style={{
                left: `${text.bbox[0] * scale}px`,
                top: `${text.bbox[1] * scale}px`,
                width: `${Math.max((text.bbox[2] - text.bbox[0]) * scale, 50)}px`,
                minWidth: '50px',
              }}
            />
          ))}
        </div>
      </div>

      <Button
        onClick={() => {
          saveMutation.mutate({
            ...ocrResult,
            editedText: editableTexts,
          });
        }}
        disabled={saveMutation.isPending}
        className="w-full"
      >
        {saveMutation.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        ) : null}
        Save Changes
      </Button>
    </div>
  );
}