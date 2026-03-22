import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Shield, Scan, History, ArrowRight, Brain, ShieldCheck, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.2 });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref]);
  return visible;
}

export default function Index() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const featuresRef = useRef<HTMLDivElement>(null);
  const howRef = useRef<HTMLDivElement>(null);
  const featuresVisible = useInView(featuresRef);
  const howVisible = useInView(howRef);

  const goToDashboard = () => navigate(user ? "/dashboard" : "/auth");

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Nav */}
      <nav className="border-b border-border/30 bg-card/60 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground text-lg">DermaScan AI</span>
          </div>
          <Button size="sm" onClick={goToDashboard}>
            {user ? "Dashboard" : "Get Started"}
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 pt-20 pb-24 text-center">
        <div className="animate-fade-up" style={{ animationDelay: "0.1s" }}>
          <span className="inline-block text-xs font-medium tracking-wider uppercase text-primary bg-primary/10 px-3 py-1 rounded-full mb-6">
            AI-Powered Dermatology
          </span>
        </div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-foreground leading-[1.1] animate-fade-up" style={{ animationDelay: "0.2s" }}>
          Detect skin conditions<br />in seconds
        </h1>
        <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto animate-fade-up" style={{ animationDelay: "0.3s" }}>
          Upload a photo. Our AI analyzes it for potential dermatological conditions and gives you instant, actionable insights.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4 animate-fade-up" style={{ animationDelay: "0.4s" }}>
          <Button size="lg" onClick={goToDashboard} className="gap-2 px-6">
            Start Scanning <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground/60 animate-fade-in" style={{ animationDelay: "0.6s" }}>
          Free to use · No medical degree required · AI-assisted analysis
        </p>
      </section>

      {/* Features */}
      <section
        ref={featuresRef}
        className={`max-w-5xl mx-auto px-4 pb-24 transition-all duration-700 ${featuresVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Brain, title: "AI Analysis", desc: "Advanced machine learning models trained on dermatological datasets to identify skin conditions with high accuracy." },
            { icon: Zap, title: "Instant Results", desc: "Get your analysis in seconds. No waiting rooms, no appointments — just quick, actionable insights." },
            { icon: ShieldCheck, title: "Secure & Private", desc: "Your images are encrypted and only accessible to you. We never share your health data with third parties." },
          ].map((f, i) => (
            <div
              key={i}
              className="bg-card border border-border/40 rounded-2xl p-7 transition-all duration-300 hover:shadow-lg hover:border-border/60"
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-base font-display font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        ref={howRef}
        className={`bg-card/50 border-y border-border/30 transition-all duration-700 ${howVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
      >
        <div className="max-w-5xl mx-auto px-4 py-20">
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground text-center mb-12">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "01", icon: Scan, title: "Upload Image", desc: "Take a photo of the affected skin area or upload from your gallery." },
              { step: "02", icon: Brain, title: "AI Analyzes", desc: "Our model examines the image and identifies potential conditions." },
              { step: "03", icon: History, title: "Get Results", desc: "Receive diagnosis, severity assessment, and care recommendations." },
            ].map((s, i) => (
              <div key={i} className="text-center" style={{ transitionDelay: `${i * 100}ms` }}>
                <span className="text-xs font-mono text-primary font-semibold tracking-wider">{s.step}</span>
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mt-3 mb-4">
                  <s.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground mb-4">
          Ready to check your skin health?
        </h2>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">
          Join thousands who use DermaScan AI for early skin condition detection.
        </p>
        <Button size="lg" onClick={goToDashboard} className="gap-2 px-6">
          Start Free Scan <ArrowRight className="w-4 h-4" />
        </Button>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30 py-6">
        <div className="max-w-5xl mx-auto px-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>© 2026 DermaScan AI</span>
          <span>AI-assisted · Not medical advice</span>
        </div>
      </footer>
    </div>
  );
}
