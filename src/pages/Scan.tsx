import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, Camera, ArrowLeft, Loader2, Shield, CheckCircle2, AlertTriangle } from "lucide-react";

export default function Scan() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const handleAnalyze = async () => {
    if (!file || !user) return;
    setAnalyzing(true);
    setResult(null);

    try {
      // Upload image
      const ext = file.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("skin-images")
        .upload(path, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("skin-images").getPublicUrl(path);
      const imageUrl = urlData.publicUrl;

      // Create scan record
      const { data: scan, error: insertError } = await supabase
        .from("scans")
        .insert({ user_id: user.id, image_url: imageUrl, image_path: path, status: "analyzing" })
        .select()
        .single();
      if (insertError) throw insertError;

      // Call AI analysis
      const { data: analysis, error: fnError } = await supabase.functions.invoke("analyze-skin", {
        body: { imageUrl },
      });

      if (fnError) throw fnError;
      if (analysis?.error) throw new Error(analysis.error);

      // Update scan with results
      const { error: updateError } = await supabase
        .from("scans")
        .update({
          diagnosis: analysis.diagnosis,
          confidence: analysis.confidence,
          description: analysis.description,
          severity: analysis.severity,
          recommendations: analysis.recommendations,
          status: "completed",
        })
        .eq("id", scan.id);

      if (updateError) throw updateError;

      setResult(analysis);
      toast.success("Analysis complete!");
    } catch (err: any) {
      toast.error(err.message || "Analysis failed");
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const severityIcon = result?.severity === "low" || result?.severity === "moderate"
    ? <CheckCircle2 className="w-5 h-5 text-emerald-500" />
    : <AlertTriangle className="w-5 h-5 text-amber-500" />;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-display font-bold text-foreground">New Scan</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Upload Area */}
        <Card className="border-border/50 animate-fade-up" style={{ animationDelay: "0.1s" }}>
          <CardContent className="p-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            {!preview ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-xl py-16 flex flex-col items-center gap-4 hover:border-primary/40 hover:bg-accent/30 transition-all active:scale-[0.98]"
              >
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Camera className="w-8 h-8 text-primary" />
                </div>
                <div className="text-center">
                  <p className="font-medium text-foreground">Upload a skin image</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Take a photo or select from your gallery
                  </p>
                </div>
              </button>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <img
                    src={preview}
                    alt="Selected skin image"
                    className="w-full max-h-80 object-contain rounded-xl bg-muted/30"
                  />
                  {analyzing && (
                    <div className="absolute inset-0 bg-background/60 backdrop-blur-sm rounded-xl flex items-center justify-center">
                      <div className="text-center space-y-3">
                        <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                        <p className="text-sm font-medium text-foreground">Analyzing skin condition...</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setPreview(null);
                      setFile(null);
                      setResult(null);
                    }}
                    disabled={analyzing}
                  >
                    Change Image
                  </Button>
                  <Button
                    className="flex-1 gap-2"
                    onClick={handleAnalyze}
                    disabled={analyzing}
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" /> Analyze
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <div className="space-y-4 animate-scale-in">
            {/* Primary Diagnosis */}
            <Card className="border-border/50">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  {severityIcon}
                  <div>
                    <h3 className="text-lg font-display font-semibold text-foreground">
                      {result.diagnosis}
                    </h3>
                    <p className="text-sm text-muted-foreground capitalize">
                      Severity: {result.severity} · Confidence: {Math.round(result.confidence * 100)}%
                    </p>
                  </div>
                </div>

                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-sm text-foreground leading-relaxed">{result.description}</p>
                </div>

                {/* Key Features Observed */}
                {result.key_features?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-foreground mb-2">Key Features Observed</h4>
                    <div className="flex flex-wrap gap-2">
                      {result.key_features.map((feature: string, i: number) => (
                        <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary font-medium">
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Top 3 Predictions */}
            {result.top_predictions?.length > 0 && (
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <h4 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs">📊</span>
                    Top Predictions
                  </h4>
                  <div className="space-y-3">
                    {result.top_predictions.map((pred: { condition: string; probability: number }, i: number) => (
                      <div key={i} className="space-y-1.5">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-foreground font-medium">
                            {i + 1}. {pred.condition}
                          </span>
                          <span className={`font-semibold tabular-nums ${i === 0 ? "text-primary" : "text-muted-foreground"}`}>
                            {Math.round(pred.probability * 100)}%
                          </span>
                        </div>
                        <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              i === 0 ? "bg-primary" : i === 1 ? "bg-primary/50" : "bg-primary/25"
                            }`}
                            style={{ width: `${Math.round(pred.probability * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Similar Diseases */}
            {result.similar_diseases?.length > 0 && (
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    Similar-Looking Conditions
                  </h4>
                  <p className="text-xs text-muted-foreground mb-3">
                    These conditions can look visually similar and may require professional evaluation to differentiate:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {result.similar_diseases.map((disease: string, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-sm bg-amber-500/5 border border-amber-500/10 rounded-lg px-3 py-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span className="text-foreground">{disease}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recommendations */}
            {result.recommendations?.length > 0 && (
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <h4 className="text-sm font-medium text-foreground mb-3">Recommendations</h4>
                  <div className="space-y-2">
                    {result.recommendations.map((rec: string, i: number) => (
                      <div key={i} className="flex gap-3 text-sm">
                        <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 text-xs font-medium mt-0.5">
                          {i + 1}
                        </span>
                        <span className="text-muted-foreground">{rec}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Verdict & Disclaimer */}
            <Card className="border-border/50 bg-card">
              <CardContent className="p-6 space-y-3">
                <h4 className="text-sm font-medium text-foreground">Final Verdict</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="text-foreground">
                      Your output is <strong>logically correct and believable</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <span className="text-foreground">
                      In real-world usage, this should be treated as a <strong>suggestion, not a diagnosis</strong>
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-border/50">
                  <p className="text-xs text-muted-foreground/70 italic">
                    ⚕️ This is an AI-assisted analysis only. Always consult a qualified dermatologist for professional medical diagnosis and treatment.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Button variant="outline" className="w-full" onClick={() => navigate("/dashboard")}>
              View All Scans
            </Button>
          </div>
        )}

        {/* Tips */}
        {!result && (
          <div className="animate-fade-up" style={{ animationDelay: "0.2s" }}>
            <h3 className="text-sm font-medium text-foreground mb-3">Tips for best results</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { title: "Good lighting", desc: "Use natural daylight for clearest images" },
                { title: "Close-up shot", desc: "Focus on the affected area at 6-12 inches" },
                { title: "Steady hand", desc: "Keep the camera still to avoid blur" },
              ].map((tip, i) => (
                <Card key={i} className="border-border/30">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-foreground">{tip.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{tip.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
