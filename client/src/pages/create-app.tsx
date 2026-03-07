import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { CATEGORIES } from "@shared/schema";

export default function CreateAppPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [category, setCategory] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/micro-apps", {
        title,
        description: description || null,
        code,
        isPublic,
        category: category || null,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps"] });
      toast({ title: "Created!", description: "Your micro app is live." });
      navigate(`/app/${data.id}`);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: "Error", description: error.message || "Failed to create micro app", variant: "destructive" });
    },
  });

  const canSubmit = title.trim().length > 0 && code.trim().length > 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center gap-3 px-4 sm:px-6 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="font-semibold">Create Micro App</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div>
              <Label htmlFor="title" className="text-sm font-medium mb-1.5 block">
                Title
              </Label>
              <Input
                id="title"
                placeholder="e.g. Algebra Detective Game"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="input-title"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium mb-1.5 block">
                Description (optional)
              </Label>
              <Input
                id="description"
                placeholder="A short description of what this app does"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                data-testid="input-description"
              />
            </div>

            <div>
              <Label htmlFor="code" className="text-sm font-medium mb-1.5 block">
                React Code from Gemini Canvas
              </Label>
              <Textarea
                id="code"
                placeholder="Paste your React code here..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="font-mono text-sm min-h-[400px] resize-y"
                data-testid="textarea-code"
              />
            </div>
          </div>

          <div className="space-y-5">
            <Card className="p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="category" className="text-sm font-medium mb-1.5 block">
                    Category
                  </Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger id="category" data-testid="select-category">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat} data-testid={`select-category-${cat.toLowerCase()}`}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="public-toggle" className="text-sm font-medium cursor-pointer">
                      Make Public
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Required for embeds to work
                    </p>
                  </div>
                  <Switch
                    id="public-toggle"
                    checked={isPublic}
                    onCheckedChange={setIsPublic}
                    data-testid="switch-public"
                  />
                </div>
              </div>
            </Card>

            <Button
              className="w-full gap-2"
              size="lg"
              disabled={!canSubmit || createMutation.isPending}
              onClick={() => createMutation.mutate()}
              data-testid="button-submit"
            >
              {createMutation.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</>
              ) : (
                "Create Micro App"
              )}
            </Button>

            <Card className="p-5">
              <h3 className="font-semibold text-sm mb-2">Tips</h3>
              <ul className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <li>Paste the full React code from Gemini Canvas including all imports.</li>
                <li>Your code should export a default <code className="font-mono bg-muted px-1 rounded">App</code> component.</li>
                <li>Tailwind CSS and lucide-react icons are available automatically.</li>
                <li>Make the app public so embedded versions work for your learners.</li>
              </ul>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
