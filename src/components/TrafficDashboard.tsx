import React, { useState } from "react";
import { Activity } from "lucide-react";
import { TrafficResults } from "./TrafficResults";
import { SystemStatus } from "./SystemStatus";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MultiTrafficUpload } from "./MultiTrafficUpload"; // new component

interface DetectionResult {
  signalTime: number;
  vehiclesPerSecond?: number;
  rateOfChange?: number;
  annotatedVideo?: string;
}

type AppState = "setup" | "upload" | "processing" | "results";
type Direction = "North" | "South" | "East" | "West";

export const TrafficDashboard: React.FC = () => {
  const [appState, setAppState] = useState<AppState>("setup");
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<Record<Direction, DetectionResult | null>>({
    North: null,
    South: null,
    East: null,
    West: null,
  });
  const [videos, setVideos] = useState<Record<Direction, File | null>>({
    North: null,
    South: null,
    East: null,
    West: null,
  });
  const [region, setRegion] = useState("");
  const [intersectionId, setIntersectionId] = useState("");
  const [intersectionConfirmed, setIntersectionConfirmed] = useState(false);
  const [error, setError] = useState("");

  // Compute green signal time
  const computeOptimizedGreenTime = (baseSeconds: number, rateOfChange?: number): number => {
    if (!rateOfChange || isNaN(rateOfChange)) return baseSeconds;
    const K = 10; // seconds per (vehicles/sec²)
    const unclamped = baseSeconds + rateOfChange * K;
    return Math.round(Math.max(15, Math.min(65, unclamped)));
  };

  // Simulate AI processing for one video
  const simulateAIProcessing = (video: File | null): Promise<DetectionResult> =>
    new Promise(async (resolve, reject) => {
      try {
        setProgress(20);
        if (!video) throw new Error("No video provided");

        const formData = new FormData();
        formData.append("video", video);
        const resp = await fetch("http://localhost:5000/api/video/analyze", { method: "POST", body: formData });
        if (!resp.ok) throw new Error("Video analysis failed");

        const data = await resp.json();
        setProgress(100);

        resolve({
          vehiclesPerSecond: data.vehiclesPerSecond,
          rateOfChange: data.rateOfChange,
          signalTime: computeOptimizedGreenTime(35, data.rateOfChange),
          annotatedVideo: data.annotatedVideo ? `http://localhost:5000${data.annotatedVideo}` : undefined,
        });
      } catch (err) {
        reject(err);
      }
    });

  // Handle file selection for a direction
  const handleFileUpload = (direction: Direction, file: File | null) => {
    setVideos(prev => ({ ...prev, [direction]: file }));
  };

  // Analyze all uploaded videos
  const handleAnalyze = async () => {
    // Validate all 4 videos are uploaded
    const missing = Object.entries(videos).filter(([_, file]) => !file);
    if (missing.length > 0) {
      alert("Please upload videos for all directions before analyzing.");
      return;
    }

    setAppState("processing");
    try {
      const newResults: Record<Direction, DetectionResult> = { North: null, South: null, East: null, West: null };
      for (const dir of Object.keys(videos) as Direction[]) {
        newResults[dir] = await simulateAIProcessing(videos[dir]);
      }
      setResults(newResults);
      setAppState("results");
    } catch (err) {
      console.error("Processing failed", err);
      setAppState("upload");
    }
  };

  const handleReset = () => {
    setAppState("setup");
    setProgress(0);
    setResults({ North: null, South: null, East: null, West: null });
    setVideos({ North: null, South: null, East: null, West: null });
    setRegion("");
    setIntersectionId("");
    setIntersectionConfirmed(false);
    setError("");
  };

  const handleConfirmIntersection = () => {
    if (!region.trim() || !intersectionId.trim()) {
      setError("Please fill in both Region and Intersection ID.");
      return;
    }
    setError("");
    setIntersectionConfirmed(true);
    setAppState("upload");
  };

  return (
    <div className="min-h-screen bg-gradient-bg">
      {/* Header */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Activity className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                AI Traffic Management
              </h1>
              <p className="text-sm text-muted-foreground">Real-time traffic optimization system</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span className="text-success font-medium">System Online</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        {/* Setup inputs */}
        {!intersectionConfirmed && (
          <div className="space-y-6 mb-6">
            <Card className="bg-gradient-card border-border shadow-card">
              <CardHeader>
                <CardTitle>Enter Region</CardTitle>
              </CardHeader>
              <CardContent>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Enter region name"
                  className="w-full p-3 rounded-xl border border-gray-300 bg-transparent text-white
                  focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
                  shadow-inner transition-all duration-200"
                />
              </CardContent>
            </Card>

            <Card className="bg-gradient-card border-border shadow-card">
              <CardHeader>
                <CardTitle>Enter Intersection ID</CardTitle>
              </CardHeader>
              <CardContent>
                <input
                  type="text"
                  value={intersectionId}
                  onChange={(e) => setIntersectionId(e.target.value)}
                  placeholder="Enter intersection ID"
                  className="w-full p-3 rounded-xl border border-gray-300 bg-transparent text-white
                  focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
                  shadow-inner transition-all duration-200"
                />
              </CardContent>
            </Card>

            {error && <div className="text-red-500 text-sm">{error}</div>}

            <Button onClick={handleConfirmIntersection} className="bg-primary text-white px-4 py-2 rounded">
              Confirm Intersection
            </Button>
          </div>
        )}

        {/* Upload Section */}
        {intersectionConfirmed && appState !== "results" && (
          <>
            <p className="mb-6 text-lg text-center font-medium text-primary">
              This intersection is a 4-way intersection.
            </p>

            <MultiTrafficUpload
              onUpload={handleFileUpload}
              isProcessing={appState === "processing"}
              progress={progress}
            />

            <div className="text-center mt-6">
              <Button
                onClick={handleAnalyze}
                disabled={appState === "processing"}
                className="bg-primary text-white px-6 py-2 rounded mb-4"
              >
                Analyze Uploaded Videos
              </Button>
            </div>
          </>
        )}

        {/* Results Section */}
        {appState === "results" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(Object.keys(results) as Direction[]).map((dir) => {
              const res = results[dir];
              return res ? (
                <TrafficResults
                  key={dir}
                  signalTime={res.signalTime}
                  vehiclesPerSecond={res.vehiclesPerSecond}
                  rateOfChange={res.rateOfChange}
                  annotatedVideo={res.annotatedVideo}
                  onReset={handleReset}
                />
              ) : null;
            })}
          </div>
        )}

        {/* Sidebar / Status */}
        <SystemStatus />
      </div>
    </div>
  );
};
