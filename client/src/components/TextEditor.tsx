import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { OcrResult } from "@shared/schema";
import Tesseract from "tesseract.js";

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
        const result = await Tesseract.recognize(ocrResult.imageUrl);
        const words = result.data.words.map((word) => ({
          text: word.text,
          bbox: [word.bbox.x0, word.bbox.y0, word.bbox.x1, word.bbox.y1] as [number, number, number, number],
          confidence: word.confidence,
        }));
        
        setEditableTexts(words.map(w => ({ text: w.text, bbox: w.bbox })));
        saveMutation.mutate({
          ...ocrResult,
          originalText: words,
          editedText: words.map(w => ({ text: w.text, bbox: w.bbox })),
        });
      } catch (error) {
        toast({
          title: "OCR failed",
          description: "Failed to process text in image",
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
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Processing image...</span>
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
            className="absolute"
            style={{
              left: `${text.bbox[0]}px`,
              top: `${text.bbox[1]}px`,
              width: `${text.bbox[2] - text.bbox[0]}px`,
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
