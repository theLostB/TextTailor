import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ImageUpload from "@/components/ImageUpload";
import TextEditor from "@/components/TextEditor";
import ExportOptions from "@/components/ExportOptions";
import AdSpace from "@/components/AdSpace";
import { useState } from "react";
import type { OcrResult } from "@shared/schema";

export default function Home() {
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Screenshot Text Editor
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {!ocrResult ? (
              <ImageUpload onUploadComplete={setOcrResult} />
            ) : (
              <>
                <TextEditor ocrResult={ocrResult} onSave={setOcrResult} />
                <ExportOptions ocrResult={ocrResult} />
              </>
            )}
          </CardContent>
        </Card>
        <AdSpace />
      </div>
    </div>
  );
}
