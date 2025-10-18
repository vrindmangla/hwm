import React, { useState, useEffect } from "react";
import { Activity, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Direction = "North" | "South" | "East" | "West";

interface MultiTrafficUploadProps {
  onUpload: (direction: Direction, file: File | null) => void;
  isProcessing: boolean;
  progress: number;
}

export const MultiTrafficUpload: React.FC<MultiTrafficUploadProps> = ({
  onUpload,
  isProcessing,
  progress,
}) => {
  const directions: Direction[] = ["North", "South", "East", "West"];
  const [selectedFiles, setSelectedFiles] = useState<Record<Direction, File | null>>({
    North: null,
    South: null,
    East: null,
    West: null,
  });

  const [previews, setPreviews] = useState<Record<Direction, string | null>>({
    North: null,
    South: null,
    East: null,
    West: null,
  });

  const handleFileChange = (dir: Direction, file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Select a valid video file (MP4, WebM, MOV).");
      return;
    }

    setSelectedFiles((prev) => ({ ...prev, [dir]: file }));
    const url = URL.createObjectURL(file);
    setPreviews((prev) => ({ ...prev, [dir]: url }));
    onUpload(dir, file);
  };

  const clearFile = (dir: Direction) => {
    if (previews[dir]) URL.revokeObjectURL(previews[dir]!);
    setSelectedFiles((prev) => ({ ...prev, [dir]: null }));
    setPreviews((prev) => ({ ...prev, [dir]: null }));
    onUpload(dir, null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {directions.map((dir) => (
        <Card key={dir} className="bg-gradient-card border-border shadow-card">
          <CardHeader>
            <CardTitle className="text-center">Upload {dir} Lane Video</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative border-2 border-dashed rounded-xl p-4 text-center">
              <input
                type="file"
                accept="video/*"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                onChange={(e) => e.target.files && handleFileChange(dir, e.target.files[0])}
                disabled={isProcessing}
              />
              {selectedFiles[dir] ? (
                <div className="space-y-2">
                  {previews[dir] && (
                    <video
                      src={previews[dir]!}
                      className="w-full h-36 object-cover rounded"
                      controls
                    />
                  )}
                  <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <span>{selectedFiles[dir]!.name}</span>
                    {!isProcessing && (
                      <Button variant="outline" size="sm" onClick={() => clearFile(dir)}>
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Click to select a video file (MP4/WebM/MOV)
                </div>
              )}
            </div>

            {isProcessing && (
              <div className="mt-2 flex items-center gap-2 text-primary">
                <Activity className="w-4 h-4 animate-spin" />
                <span className="text-sm">Processing...</span>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
