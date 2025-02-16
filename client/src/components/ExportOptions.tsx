import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { OcrResult } from "@shared/schema";

interface Props {
  ocrResult: OcrResult;
}

export default function ExportOptions({ ocrResult }: Props) {
  const exportImage = async (format: "png" | "jpg") => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.src = ocrResult.imageUrl;
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);

    // Draw edited text
    ctx.font = "14px Arial";
    ocrResult.editedText.forEach((text) => {
      const [x, y] = text.bbox;
      ctx.fillText(text.text, x, y);
    });

    const link = document.createElement("a");
    link.download = `edited-screenshot.${format}`;
    link.href = canvas.toDataURL(`image/${format}`);
    link.click();
  };

  return (
    <div className="flex gap-4">
      <Button onClick={() => exportImage("png")} className="flex items-center">
        <Download className="w-4 h-4 mr-2" />
        Export as PNG
      </Button>
      <Button onClick={() => exportImage("jpg")} variant="secondary">
        <Download className="w-4 h-4 mr-2" />
        Export as JPG
      </Button>
    </div>
  );
}
