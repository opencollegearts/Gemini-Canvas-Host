import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Blocks, LogOut, Globe, Lock, Trash2, Eye, Code2, ExternalLink, Users } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { MicroApp } from "@shared/schema";
import { useState } from "react";
import { isUnauthorizedError } from "@/lib/auth-utils";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: apps, isLoading } = useQuery<MicroApp[]>({
    queryKey: ["/api/micro-apps"],
  });

  const togglePublicMutation = useMutation({
    mutationFn: async ({ id, isPublic }: { id: string; isPublic: boolean }) => {
      await apiRequest("PATCH", `/api/micro-apps/${id}`, { isPublic });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update visibility", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/micro-apps/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-apps"] });
      toast({ title: "Deleted", description: "Micro app has been removed." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete micro app", variant: "destructive" });
    },
  });

  const formatDate = (date: string | Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center shrink-0">
              <Blocks className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg hidden sm:inline">MicroApp Host</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => navigate("/community")} data-testid="button-community">
              <Users className="w-4 h-4" /> <span className="hidden sm:inline">Community</span>
            </Button>
            {user?.profileImageUrl && (
              <img
                src={user.profileImageUrl}
                alt=""
                className="w-8 h-8 rounded-full"
                data-testid="img-avatar"
              />
            )}
            <span className="text-sm text-muted-foreground hidden sm:inline" data-testid="text-username">
              {user?.firstName || user?.email || "User"}
            </span>
            <Button variant="ghost" size="icon" onClick={() => logout()} data-testid="button-logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between gap-2 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Your Micro Apps</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {apps?.length === 0 ? "Create your first micro app to get started." : `${apps?.length || 0} app${(apps?.length || 0) !== 1 ? "s" : ""} in your library`}
            </p>
          </div>
          <Button onClick={() => navigate("/create")} className="gap-2" data-testid="button-create-app">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New App</span>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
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
              <Code2 className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2" data-testid="text-empty-state">No micro apps yet</h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
              Paste React code from Gemini Canvas to create your first interactive micro app.
            </p>
            <Button onClick={() => navigate("/create")} className="gap-2" data-testid="button-create-first">
              <Plus className="w-4 h-4" /> Create Your First App
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {apps?.map((app) => (
              <MicroAppCard
                key={app.id}
                app={app}
                onTogglePublic={(isPublic) => togglePublicMutation.mutate({ id: app.id, isPublic })}
                onDelete={() => deleteMutation.mutate(app.id)}
                onView={() => navigate(`/app/${app.id}`)}
                formatDate={formatDate}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function MicroAppCard({
  app,
  onTogglePublic,
  onDelete,
  onView,
  formatDate,
}: {
  app: MicroApp;
  onTogglePublic: (isPublic: boolean) => void;
  onDelete: () => void;
  onView: () => void;
  formatDate: (date: string | Date | null) => string;
}) {
  return (
    <Card className="p-5 flex flex-col" data-testid={`card-app-${app.id}`}>
      <div className="flex items-start justify-between gap-1 mb-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold truncate" data-testid={`text-app-title-${app.id}`}>{app.title}</h3>
          {app.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{app.description}</p>
          )}
        </div>
        <Badge variant={app.isPublic ? "default" : "secondary"} className="shrink-0 ml-2">
          {app.isPublic ? (
            <><Globe className="w-3 h-3 mr-1" /> Public</>
          ) : (
            <><Lock className="w-3 h-3 mr-1" /> Private</>
          )}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground mb-4">
        Created {formatDate(app.createdAt)}
      </p>

      <div className="flex items-center justify-between gap-2 mt-auto pt-3 border-t">
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground cursor-pointer" htmlFor={`toggle-${app.id}`}>
            Public
          </label>
          <Switch
            id={`toggle-${app.id}`}
            checked={app.isPublic}
            onCheckedChange={onTogglePublic}
            data-testid={`switch-public-${app.id}`}
            className={app.isPublic ? "data-[state=checked]:bg-green-500" : "data-[state=unchecked]:bg-gray-400"}
          />
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onView} data-testid={`button-view-${app.id}`}>
            <Eye className="w-4 h-4" />
          </Button>
          {app.isPublic && (
            <a href={`/render/${app.slug}`} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="icon" data-testid={`button-open-${app.id}`}>
                <ExternalLink className="w-4 h-4" />
              </Button>
            </a>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" data-testid={`button-delete-${app.id}`}>
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete "{app.title}"?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this micro app and break any existing embeds. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete} data-testid="button-confirm-delete">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  );
}
