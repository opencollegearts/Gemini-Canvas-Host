import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft, Globe, Lock, Copy, Check, ExternalLink,
  Code2, Eye, Pencil, Loader2, Save, Users,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { CATEGORIES } from "@shared/schema";
import type { MicroApp } from "@shared/schema";

export default function ViewAppPage() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/app/:id");
  const { toast } = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editCategory, setEditCategory] = useState("");

  const { data: app, isLoading } = useQuery<MicroApp>({
    queryKey: ["/api/micro-apps", params?.id],
    enabled: !!params?.id,
  });

  useEffect(() => {
    if (app) {
      setEditTitle(app.title);
      setEditDescription(app.description || "");
      setEditCode(app.code);
      setEditCategory(app.category || "");
    }
  }, [app]);

  const togglePublicMutation = useMutation({
    mutationFn: async (isPublic: boolean) => {
      await apiRequest("PATCH", `/api/micro-apps/${params?.id}`, { isPublic });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps", params?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/micro-apps/${params?.id}`, {
        title: editTitle,
        description: editDescription || null,
        code: editCode,
        category: editCategory || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps", params?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps"] });
      setIsEditing(false);
      toast({ title: "Saved", description: "Changes have been saved." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to save changes", variant: "destructive" });
    },
  });

  const publishCommunityMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/community-apps", { microAppId: params?.id });
    },
    onSuccess: () => {
      toast({ title: "Published!", description: "Your app has been published to the community gallery." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      const msg = error.message.includes("already been published") ? "This app has already been published to the community" : "Failed to publish to community";
      toast({ title: "Error", description: msg, variant: "destructive" });
    },
  });

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      toast({ title: "Copied!", description: `${label} copied to clipboard.` });
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast({ title: "Error", description: "Failed to copy", variant: "destructive" });
    }
  };

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const renderUrl = app ? `${baseUrl}/render/${app.slug}` : "";
  const embedCode = app
    ? `<iframe src="${renderUrl}" width="100%" height="600" frameborder="0" sandbox="allow-scripts allow-same-origin" allow="clipboard-write" style="border: 1px solid #e5e7eb; border-radius: 8px;"></iframe>`
    : "";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
          <div className="max-w-6xl mx-auto flex items-center gap-3 px-4 sm:px-6 py-3">
            <Skeleton className="w-8 h-8" />
            <Skeleton className="w-40 h-5" />
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <Skeleton className="w-full h-[500px]" />
        </main>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-lg font-semibold mb-2">App not found</h2>
          <Button onClick={() => navigate("/")}>Go back</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Button variant="ghost" size="icon" className="shrink-0" onClick={() => navigate("/")} data-testid="button-back">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <h1 className="font-semibold truncate" data-testid="text-view-title">{app.title}</h1>
              <Badge variant={app.isPublic ? "default" : "secondary"} className="shrink-0">
                {app.isPublic ? <><Globe className="w-3 h-3 mr-1" /> Public</> : <><Lock className="w-3 h-3 mr-1" /> Private</>}
              </Badge>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Label htmlFor="public-toggle-view" className="text-xs text-muted-foreground">Public</Label>
              <Switch
                id="public-toggle-view"
                checked={app.isPublic}
                onCheckedChange={(val) => togglePublicMutation.mutate(val)}
                data-testid="switch-public-view"
                className={app.isPublic ? "data-[state=checked]:bg-green-500" : "data-[state=unchecked]:bg-gray-400"}
              />
            </div>
          </div>
          {app.isPublic && (
            <div className="flex items-center gap-2 flex-wrap">
              <a href={`/render/${app.slug}`} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm" className="gap-1" data-testid="button-open-live">
                  <ExternalLink className="w-3.5 h-3.5" /> Open Live
                </Button>
              </a>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1" data-testid="button-publish-community">
                    <Users className="w-3.5 h-3.5" /> Publish to Community
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Publish to Community?</AlertDialogTitle>
                    <AlertDialogDescription className="space-y-2">
                      <p>A copy of this app will be published to the community gallery for other users to preview and embed.</p>
                      <p className="font-medium text-foreground">Please note:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>The published copy cannot be edited or retracted, ensuring other community members can rely on it.</li>
                        <li>You will remain named as the author.</li>
                        <li>Your original app is unaffected and you can continue editing it.</li>
                      </ul>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => publishCommunityMutation.mutate()}
                      disabled={publishCommunityMutation.isPending}
                      data-testid="button-confirm-publish"
                    >
                      {publishCommunityMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Publishing...</> : "Publish"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Tabs defaultValue="preview">
          <TabsList className="mb-6" data-testid="tabs-view">
            <TabsTrigger value="preview" className="gap-1.5" data-testid="tab-preview">
              <Eye className="w-3.5 h-3.5" /> Preview
            </TabsTrigger>
            <TabsTrigger value="embed" className="gap-1.5" data-testid="tab-embed">
              <Code2 className="w-3.5 h-3.5" /> Embed
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1.5" data-testid="tab-code">
              <Pencil className="w-3.5 h-3.5" /> Edit
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preview">
            <Card className="overflow-hidden">
              <iframe
                src={`/preview/${app.id}`}
                className="w-full border-0"
                style={{ height: "600px" }}
                title={app.title}
                data-testid="iframe-preview"
              />
            </Card>
          </TabsContent>

          <TabsContent value="embed">
            <div className="space-y-5">
              {!app.isPublic && (
                <Card className="p-4 border-destructive/30 bg-destructive/5">
                  <p className="text-sm text-destructive font-medium" data-testid="text-private-warning">
                    This app is currently private. You need to make it public for the embed to work for others.
                  </p>
                </Card>
              )}

              <Card className="p-5">
                <h3 className="font-semibold mb-3">Direct Link</h3>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={renderUrl}
                    className="font-mono text-sm flex-1"
                    data-testid="input-direct-link"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyToClipboard(renderUrl, "Link")}
                    className="gap-1.5 shrink-0"
                    data-testid="button-copy-link"
                  >
                    {copied === "Link" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === "Link" ? "Copied" : "Copy"}
                  </Button>
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="font-semibold mb-3">Embed Code (iframe)</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Copy this snippet and paste it into your Moodle page, WordPress post, or any HTML editor.
                </p>
                <div className="relative">
                  <pre className="bg-muted rounded-md p-4 text-sm font-mono overflow-x-auto whitespace-pre-wrap break-all" data-testid="text-embed-code">
                    {embedCode}
                  </pre>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyToClipboard(embedCode, "Embed")}
                    className="absolute top-2 right-2 gap-1.5"
                    data-testid="button-copy-embed"
                  >
                    {copied === "Embed" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === "Embed" ? "Copied" : "Copy"}
                  </Button>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="code">
            <div className="space-y-5">
              <div>
                <Label htmlFor="edit-title" className="text-sm font-medium mb-1.5 block">Title</Label>
                <Input
                  id="edit-title"
                  value={editTitle}
                  onChange={(e) => { setEditTitle(e.target.value); setIsEditing(true); }}
                  data-testid="input-edit-title"
                />
              </div>
              <div>
                <Label htmlFor="edit-description" className="text-sm font-medium mb-1.5 block">Description</Label>
                <Input
                  id="edit-description"
                  value={editDescription}
                  onChange={(e) => { setEditDescription(e.target.value); setIsEditing(true); }}
                  data-testid="input-edit-description"
                />
              </div>
              <div>
                <Label htmlFor="edit-category" className="text-sm font-medium mb-1.5 block">Category</Label>
                <Select value={editCategory} onValueChange={(val) => { setEditCategory(val); setIsEditing(true); }}>
                  <SelectTrigger id="edit-category" data-testid="select-edit-category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat} data-testid={`select-edit-category-${cat.toLowerCase()}`}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-code" className="text-sm font-medium mb-1.5 block">React Code</Label>
                <Textarea
                  id="edit-code"
                  value={editCode}
                  onChange={(e) => { setEditCode(e.target.value); setIsEditing(true); }}
                  className="font-mono text-sm min-h-[400px] resize-y"
                  data-testid="textarea-edit-code"
                />
              </div>
              <Button
                disabled={!isEditing || updateMutation.isPending}
                onClick={() => updateMutation.mutate()}
                className="gap-2"
                data-testid="button-save-changes"
              >
                {updateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                ) : (
                  <><Save className="w-4 h-4" /> Save Changes</>
                )}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
