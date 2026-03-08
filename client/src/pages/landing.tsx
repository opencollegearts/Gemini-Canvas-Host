import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Code2, Share2, Globe, Sparkles, ArrowRight } from "lucide-react";
import ocaLogo from "@assets/OCA_logo3_1773004176518.png";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-1 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2">
            <img src={ocaLogo} alt="OCA" className="h-7 w-auto" />
            <span className="font-semibold text-lg hidden sm:inline" data-testid="text-app-name">MicroApp Host</span>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login-nav">Sign In</Button>
          </a>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Paste. Host. Embed.
          </div>
          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-tight mb-6"
            data-testid="text-hero-title"
          >
            Turn Gemini Canvas code into
            <span className="text-primary"> live micro apps</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Paste React code from Google Gemini's Canvas tool, and instantly get a
            hosted interactive app with an embed code for Moodle, WordPress, or any site.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href="/api/login">
              <Button size="lg" className="gap-2 text-base px-8" data-testid="button-get-started">
                Get Started <ArrowRight className="w-4 h-4" />
              </Button>
            </a>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Free to use. No credit card required.
          </p>
        </div>
      </section>

      <section className="pb-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="p-6 group">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                <Code2 className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2" data-testid="text-feature-paste">Paste Your Code</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Copy React code straight from Gemini Canvas and paste it in. We handle the rest - no build tools needed.
              </p>
            </Card>
            <Card className="p-6 group">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2" data-testid="text-feature-host">Instant Hosting</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Your micro app gets a unique URL and runs live in the browser. Toggle public access on or off anytime.
              </p>
            </Card>
            <Card className="p-6 group">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-4">
                <Share2 className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2" data-testid="text-feature-embed">Embed Anywhere</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Get a ready-to-use embed snippet. Drop it into Moodle, WordPress, or any platform that supports iframes.
              </p>
            </Card>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <img src={ocaLogo} alt="OCA" className="h-5 w-auto opacity-60" />
            MicroApp Host
          </div>
          <p className="text-sm text-muted-foreground">Built for educators and creators.</p>
        </div>
      </footer>
    </div>
  );
}
