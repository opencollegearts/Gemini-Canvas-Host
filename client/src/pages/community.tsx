import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Blocks, ExternalLink, Copy, Check, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CATEGORIES } from "@shared/schema";
import type { CommunityApp } from "@shared/schema";

export default function CommunityPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const queryKey = selectedCategory
    ? ["/api/community-apps", { category: selectedCategory }]
    : ["/api/community-apps"];

  const { data: apps, isLoading } = useQuery<CommunityApp[]>({
    queryKey,
    queryFn: async () => {
      const url = selectedCategory
        ? `/api/community-apps?category=${encodeURIComponent(selectedCategory)}`
        : "/api/community-apps";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch community apps");
      return res.json();
    },
  });

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  const copyEmbedCode = async (app: CommunityApp) => {
    const renderUrl = `${baseUrl}/render/community/${app.slug}`;
    const embedCode = `<iframe src="${renderUrl}" width="100%" height="600" frameborder="0" sandbox="allow-scripts allow-same-origin" allow="clipboard-write" style="border: 1px solid #e5e7eb; border-radius: 8px;"></iframe>`;
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopiedId(app.id);
      toast({ title: "Copied!", description: "Embed code copied to clipboard." });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast({ title: "Error", description: "Failed to copy", variant: "destructive" });
    }
  };

  const allCategories = ["All", ...CATEGORIES];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Blocks className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg">Community Apps</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground" data-testid="text-community-count">
              {apps?.length ?? 0} app{(apps?.length ?? 0) !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center gap-2 mb-6 sm:mb-8 flex-wrap" data-testid="filter-categories">
          {allCategories.map((cat) => {
            const isActive = cat === "All" ? selectedCategory === null : selectedCategory === cat;
            return (
              <Button
                key={cat}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat === "All" ? null : cat)}
                data-testid={`button-category-${cat.toLowerCase()}`}
              >
                {cat}
              </Button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="p-5">
                <Skeleton className="h-5 w-3/4 mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <Skeleton className="h-8 w-full" />
              </Card>
            ))}
          </div>
        ) : apps?.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2" data-testid="text-empty-community">
              No community apps yet
            </h2>
            <p className="text-muted-foreground text-sm max-w-md mx-auto">
              {selectedCategory
                ? `No apps found in the "${selectedCategory}" category. Try selecting a different category.`
                : "Be the first to publish an app to the community!"}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apps?.map((app) => (
              <Card key={app.id} className="p-5 flex flex-col" data-testid={`card-community-app-${app.id}`}>
                <div className="flex items-start justify-between gap-1 mb-2">
                  <h3 className="font-semibold truncate" data-testid={`text-community-title-${app.id}`}>
                    {app.title}
                  </h3>
                  {app.category && (
                    <Badge variant="secondary" className="shrink-0 ml-2" data-testid={`badge-category-${app.id}`}>
                      {app.category}
                    </Badge>
                  )}
                </div>
                {app.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3" data-testid={`text-community-desc-${app.id}`}>
                    {app.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mb-4" data-testid={`text-community-author-${app.id}`}>
                  by {app.authorName}
                </p>
                <div className="flex items-center gap-2 mt-auto pt-3 border-t">
                  <a
                    href={`/render/community/${app.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button variant="outline" size="sm" className="w-full gap-1.5" data-testid={`button-preview-${app.id}`}>
                      <ExternalLink className="w-3.5 h-3.5" /> Preview
                    </Button>
                  </a>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => copyEmbedCode(app)}
                    data-testid={`button-copy-embed-${app.id}`}
                  >
                    {copiedId === app.id ? (
                      <><Check className="w-3.5 h-3.5" /> Copied</>
                    ) : (
                      <><Copy className="w-3.5 h-3.5" /> Embed Code</>
                    )}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
