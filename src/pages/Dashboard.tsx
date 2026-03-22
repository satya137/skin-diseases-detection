import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, LogOut, Shield, Clock, Activity, AlertTriangle, Trash2 } from "lucide-react";

interface Scan {
  id: string;
  image_url: string;
  diagnosis: string | null;
  confidence: number | null;
  severity: string | null;
  status: string;
  description: string | null;
  recommendations: string[] | null;
  created_at: string;
}

const severityColors: Record<string, string> = {
  low: "bg-emerald-100 text-emerald-700 border-emerald-200",
  moderate: "bg-amber-100 text-amber-700 border-amber-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  critical: "bg-red-100 text-red-700 border-red-200",
};

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScan, setSelectedScan] = useState<Scan | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'completed' | 'needs-attention'>('all');

  useEffect(() => {
    fetchScans();
  }, []);

  const fetchScans = async () => {
    const { data, error } = await supabase
      .from("scans")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load scans");
    } else {
      setScans(data || []);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("scans").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete scan");
    } else {
      setScans(scans.filter((s) => s.id !== id));
      if (selectedScan?.id === id) setSelectedScan(null);
      toast.success("Scan deleted");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const completedScans = scans.filter((s) => s.status === "completed");
  const highSeverity = scans.filter((s) => s.severity === "high" || s.severity === "critical");

  const filteredScans = scans.filter((scan) => {
    if (filterMode === 'needs-attention') return scan.severity === "high" || scan.severity === "critical";
    if (filterMode === 'completed') return scan.status === "completed";
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground">DermaScan AI</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 animate-fade-up" style={{ animationDelay: "0.1s" }}>
          <Card 
            className={`border-border/50 cursor-pointer transition-all hover:ring-2 hover:ring-primary/20 ${filterMode === 'all' ? 'ring-2 ring-primary bg-muted/50' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            <CardContent className="pt-5 pb-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{scans.length}</p>
                <p className="text-sm text-muted-foreground">Total Scans</p>
              </div>
            </CardContent>
          </Card>
          <Card 
            className={`border-border/50 cursor-pointer transition-all hover:ring-2 hover:ring-emerald-500/20 ${filterMode === 'completed' ? 'ring-2 ring-emerald-500 bg-emerald-50/50' : ''}`}
            onClick={() => setFilterMode('completed')}
          >
            <CardContent className="pt-5 pb-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Clock className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{completedScans.length}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </CardContent>
          </Card>
          <Card 
            className={`border-border/50 cursor-pointer transition-all hover:ring-2 hover:ring-amber-500/20 ${filterMode === 'needs-attention' ? 'ring-2 ring-amber-500 bg-amber-50/50' : ''}`}
            onClick={() => setFilterMode('needs-attention')}
          >
            <CardContent className="pt-5 pb-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{highSeverity.length}</p>
                <p className="text-sm text-muted-foreground">Needs Attention</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* New Scan Button */}
        <div className="flex items-center justify-between mb-6 animate-fade-up" style={{ animationDelay: "0.2s" }}>
          <h2 className="text-xl font-display font-semibold text-foreground">Your Scans</h2>
          <Button onClick={() => navigate("/scan")} className="gap-2">
            <Plus className="w-4 h-4" /> New Scan
          </Button>
        </div>

        {/* Scan List + Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 animate-fade-up" style={{ animationDelay: "0.3s" }}>
          {/* List */}
          <div className="lg:col-span-2 space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="border-border/50 animate-pulse">
                    <CardContent className="p-4 h-24" />
                  </Card>
                ))}
              </div>
            ) : filteredScans.length === 0 ? (
              <Card className="border-border/50 border-dashed">
                <CardContent className="py-12 text-center">
                  <Activity className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">No scans found</p>
                  <Button variant="outline" className="mt-4" onClick={() => setFilterMode('all')}>
                    Clear filters
                  </Button>
                </CardContent>
              </Card>
            ) : (
              filteredScans.map((scan) => (
                <Card
                  key={scan.id}
                  className={`border-border/50 cursor-pointer transition-all duration-200 hover:shadow-md active:scale-[0.98] ${selectedScan?.id === scan.id ? "ring-2 ring-primary/30 shadow-md" : ""}`}
                  onClick={() => setSelectedScan(scan)}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <img
                      src={scan.image_url}
                      alt="Skin scan"
                      className="w-16 h-16 rounded-lg object-cover border border-border/30"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {scan.diagnosis || "Analyzing..."}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(scan.created_at).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {scan.severity && (
                          <span className={`text-xs px-2 py-0.5 rounded-full border ${severityColors[scan.severity] || ""}`}>
                            {scan.severity}
                          </span>
                        )}
                        {scan.status === "pending" || scan.status === "analyzing" ? (
                          <span className="text-xs text-muted-foreground">Processing...</span>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Detail */}
          <div className="lg:col-span-3">
            {selectedScan ? (
              <Card className="border-border/50 sticky top-20">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{selectedScan.diagnosis || "Analysis Pending"}</CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(selectedScan.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <img
                    src={selectedScan.image_url}
                    alt="Skin scan detail"
                    className="w-full max-h-64 object-contain rounded-lg bg-muted/30"
                  />

                  {selectedScan.severity && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">Severity:</span>
                      <span className={`text-sm px-3 py-1 rounded-full border ${severityColors[selectedScan.severity]}`}>
                        {selectedScan.severity}
                      </span>
                    </div>
                  )}

                  {selectedScan.confidence != null && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">Confidence:</span>
                      <div className="flex-1 bg-muted rounded-full h-2 max-w-48">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${selectedScan.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{Math.round(selectedScan.confidence * 100)}%</span>
                    </div>
                  )}

                  {selectedScan.description && (
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-1">Description</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{selectedScan.description}</p>
                    </div>
                  )}

                  {selectedScan.recommendations && selectedScan.recommendations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-2">Recommendations</h4>
                      <ul className="space-y-2">
                        {selectedScan.recommendations.map((rec, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex gap-2">
                            <span className="text-primary mt-0.5">•</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-3 border-t border-border/50">
                    <p className="text-xs text-muted-foreground/70 italic">
                      ⚠️ This is an AI-assisted analysis and not a substitute for professional medical diagnosis. Please consult a dermatologist for proper evaluation.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border/50 border-dashed">
                <CardContent className="py-20 text-center">
                  <Shield className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground">Select a scan to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
