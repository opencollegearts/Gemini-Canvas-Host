import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertMicroAppSchema } from "@shared/schema";

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) + "-" + Math.random().toString(36).slice(2, 8);
}

function renderMicroAppHtml(app: { title: string; code: string }): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${app.title.replace(/</g, "&lt;").replace(/"/g, "&quot;")}</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <script type="importmap">
  {
    "imports": {
      "react": "https://esm.sh/react@18.3.1?dev",
      "react-dom": "https://esm.sh/react-dom@18.3.1?dev",
      "react-dom/client": "https://esm.sh/react-dom@18.3.1/client?dev",
      "react/jsx-runtime": "https://esm.sh/react@18.3.1/jsx-runtime?dev",
      "lucide-react": "https://esm.sh/lucide-react@0.453.0"
    }
  }
  <\/script>
  <script src="https://unpkg.com/@babel/standalone@7.26.10/babel.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" data-type="module">
${app.code}

import { createRoot } from 'react-dom/client';
const root = createRoot(document.getElementById('root'));
const AppComponent = typeof App !== 'undefined' ? App : (typeof exports !== 'undefined' && exports.default ? exports.default : null);
if (AppComponent) {
  root.render(React.createElement(AppComponent));
} else {
  root.render(React.createElement('div', {style: {padding: '2rem', textAlign: 'center'}}, 'Error: No App component found. Make sure your code exports a default App component.'));
}
  <\/script>
</body>
</html>`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  app.get("/api/micro-apps", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const apps = await storage.getMicroAppsByUser(userId);
      res.json(apps);
    } catch (error) {
      console.error("Error fetching micro apps:", error);
      res.status(500).json({ message: "Failed to fetch micro apps" });
    }
  });

  app.get("/api/micro-apps/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const microApp = await storage.getMicroAppById(req.params.id);
      if (!microApp) {
        return res.status(404).json({ message: "Micro app not found" });
      }
      if (microApp.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json(microApp);
    } catch (error) {
      console.error("Error fetching micro app:", error);
      res.status(500).json({ message: "Failed to fetch micro app" });
    }
  });

  app.post("/api/micro-apps", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let slug = req.body.slug || generateSlug(req.body.title || "app");

      let attempts = 0;
      while (await storage.slugExists(slug) && attempts < 10) {
        slug = generateSlug(req.body.title || "app");
        attempts++;
      }

      const data = insertMicroAppSchema.parse({ ...req.body, slug });
      const microApp = await storage.createMicroApp(userId, data);
      res.status(201).json(microApp);
    } catch (error: any) {
      console.error("Error creating micro app:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create micro app" });
    }
  });

  app.patch("/api/micro-apps/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const allowedFields: Record<string, boolean> = {
        title: true, description: true, code: true, isPublic: true,
      };
      const updates: Record<string, any> = {};
      for (const key of Object.keys(req.body)) {
        if (allowedFields[key]) {
          updates[key] = req.body[key];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No valid fields to update" });
      }

      const microApp = await storage.updateMicroApp(req.params.id, userId, updates);
      if (!microApp) {
        return res.status(404).json({ message: "Micro app not found" });
      }
      res.json(microApp);
    } catch (error) {
      console.error("Error updating micro app:", error);
      res.status(500).json({ message: "Failed to update micro app" });
    }
  });

  app.delete("/api/micro-apps/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getMicroAppById(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: "Micro app not found" });
      }
      if (existing.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      await storage.deleteMicroApp(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting micro app:", error);
      res.status(500).json({ message: "Failed to delete micro app" });
    }
  });

  app.get("/render/:slug", async (req, res) => {
    try {
      const microApp = await storage.getMicroAppBySlug(req.params.slug);
      if (!microApp) {
        return res.status(404).send("<html><body><h1>App not found</h1></body></html>");
      }
      if (!microApp.isPublic) {
        return res.status(403).send("<html><body><h1>This app is private</h1><p>The owner needs to make it public for embedding.</p></body></html>");
      }
      const html = renderMicroAppHtml(microApp);
      res.set("Content-Type", "text/html");
      res.removeHeader("X-Frame-Options");
      res.set("Content-Security-Policy", "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://esm.sh https://unpkg.com; img-src * data:; font-src *; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://fonts.googleapis.com; connect-src *;");
      res.send(html);
    } catch (error) {
      console.error("Error rendering micro app:", error);
      res.status(500).send("<html><body><h1>Error rendering app</h1></body></html>");
    }
  });

  app.get("/preview/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const microApp = await storage.getMicroAppById(req.params.id);
      if (!microApp) {
        return res.status(404).send("<html><body><h1>App not found</h1></body></html>");
      }
      if (microApp.userId !== userId) {
        return res.status(403).send("<html><body><h1>Forbidden</h1></body></html>");
      }
      const html = renderMicroAppHtml(microApp);
      res.set("Content-Type", "text/html");
      res.send(html);
    } catch (error) {
      console.error("Error previewing micro app:", error);
      res.status(500).send("<html><body><h1>Error rendering app</h1></body></html>");
    }
  });

  return httpServer;
}
