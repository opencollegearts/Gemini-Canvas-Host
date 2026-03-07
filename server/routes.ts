import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertMicroAppSchema, CATEGORIES } from "@shared/schema";

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) + "-" + Math.random().toString(36).slice(2, 8);
}

function convertImportNames(names: string): string {
  return names
    .split(",")
    .map((n: string) => n.trim())
    .filter(Boolean)
    .map((n: string) => {
      const aliasMatch = n.match(/^(\w+)\s+as\s+(\w+)$/);
      if (aliasMatch) {
        return `${aliasMatch[1]}: ${aliasMatch[2]}`;
      }
      return n;
    })
    .join(", ");
}

function preprocessCode(code: string): string {
  let processed = code.trim();

  processed = processed.replace(/^```[\w]*\s*\n?/gm, "");
  processed = processed.replace(/\n?```\s*$/g, "");
  processed = processed.trim();

  processed = processed.replace(/^import\s+React\s*,\s*\{([^}]*)\}\s*from\s*['"]react['"]\s*;?\s*$/gm, (_, names) => {
    return `const { ${convertImportNames(names)} } = React;`;
  });
  processed = processed.replace(/^import\s+React\s+from\s*['"]react['"]\s*;?\s*$/gm, "");
  processed = processed.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]react['"]\s*;?\s*$/gm, (_, names) => {
    return `const { ${convertImportNames(names)} } = React;`;
  });
  processed = processed.replace(/^import\s+\*\s+as\s+React\s+from\s*['"]react['"]\s*;?\s*$/gm, "");

  processed = processed.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]\s*;?\s*$/gm, (_, names) => {
    return `const { ${convertImportNames(names)} } = window.__LucideIcons;`;
  });
  processed = processed.replace(/^import\s+\*\s+as\s+\w+\s+from\s*['"]lucide-react['"]\s*;?\s*$/gm, "");

  processed = processed.replace(/^import\s+.*from\s*['"]react-dom(?:\/client)?['"]\s*;?\s*$/gm, "");
  processed = processed.replace(/^import\s+.*from\s*['"]react\/jsx-runtime['"]\s*;?\s*$/gm, "");

  processed = processed.replace(/^import\s+.*from\s*['"][^'"]+['"]\s*;?\s*$/gm, "");

  let defaultExportName: string | null = null;

  processed = processed.replace(/^export\s+default\s+function\s+(\w+)/gm, (_, name) => {
    defaultExportName = name;
    return `function ${name}`;
  });
  processed = processed.replace(/^export\s+default\s+class\s+(\w+)/gm, (_, name) => {
    defaultExportName = name;
    return `class ${name}`;
  });
  processed = processed.replace(/^export\s+default\s*\((\s*\()/gm, "window.__AppComponent = ($1");
  processed = processed.replace(/^export\s+default\s+(\w+)\s*;?\s*$/gm, "window.__AppComponent = $1;");
  processed = processed.replace(/^export\s+\{[^}]*\}\s*;?\s*$/gm, "");
  processed = processed.replace(/^export\s+(const|let|var|function|class)\s/gm, "$1 ");

  if (defaultExportName && !processed.includes("window.__AppComponent")) {
    processed += `\nwindow.__AppComponent = ${defaultExportName};`;
  }

  return processed;
}

function detectCodeType(code: string): "html" | "react" | "js" {
  const trimmed = code.trim();
  if (/^\s*<!DOCTYPE\s+html/i.test(trimmed) || /^\s*<html[\s>]/i.test(trimmed) || (/^\s*<head[\s>]/i.test(trimmed) && /<\/body>/i.test(trimmed))) {
    return "html";
  }
  if (/\bimport\s+.*from\s+['"]react['"]/m.test(trimmed) ||
      /\bfrom\s+['"]react['"]/m.test(trimmed) ||
      /\buseState\b/.test(trimmed) && /\buseEffect\b/.test(trimmed) ||
      /\bReact\.createElement\b/.test(trimmed) ||
      /\bexport\s+default\s+function\b/.test(trimmed) && /<\w+/.test(trimmed) ||
      /<\w+\s+className=/.test(trimmed)) {
    return "react";
  }
  if (/\bdocument\.getElementById\b/.test(trimmed) ||
      /\bdocument\.querySelector\b/.test(trimmed) ||
      /\bwindow\.\b/.test(trimmed) ||
      /\bfunction\s+\w+\s*\(/.test(trimmed) ||
      /\bconst\s+\w+\s*=/.test(trimmed)) {
    return "js";
  }
  return "react";
}

function renderHtmlApp(app: { title: string; code: string }): string {
  let html = app.code.trim();
  html = html.replace(/^```[\w]*\s*\n?/gm, "");
  html = html.replace(/\n?```\s*$/g, "");
  return html.trim();
}

function renderJsApp(app: { title: string; code: string }): string {
  let code = app.code.trim();
  code = code.replace(/^```[\w]*\s*\n?/gm, "");
  code = code.replace(/\n?```\s*$/g, "");
  code = code.trim();
  const escapedCode = code.replace(/<\//g, "<\\/");
  const safeTitle = app.title.replace(/</g, "&lt;").replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script>${escapedCode}<\/script>
</body>
</html>`;
}

function renderReactApp(app: { title: string; code: string }): string {
  const processedCode = preprocessCode(app.code);
  const escapedCode = JSON.stringify(processedCode);
  const safeTitle = app.title.replace(/</g, "&lt;").replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <script src="https://unpkg.com/@babel/standalone@7.26.10/babel.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    #loading-indicator { display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: sans-serif; color: #666; }
    .spinner { width: 24px; height: 24px; border: 3px solid #e5e7eb; border-top-color: #3b82f6; border-radius: 50%; animation: spin 0.8s linear infinite; margin-right: 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div id="root"><div id="loading-indicator"><div class="spinner"></div>Loading app...</div></div>
  <script type="module">
    try {
      const [ReactMod, ReactDOMClient, LucideReact] = await Promise.all([
        import('https://esm.sh/react@18.3.1'),
        import('https://esm.sh/react-dom@18.3.1/client'),
        import('https://esm.sh/lucide-react@0.453.0?deps=react@18.3.1')
      ]);

      const React = ReactMod.default || ReactMod;
      window.React = React;
      window.ReactDOM = { createRoot: ReactDOMClient.createRoot };
      window.__LucideIcons = LucideReact;

      const userCode = ${escapedCode};

      const transformed = Babel.transform(userCode, {
        presets: ['react'],
        filename: 'app.jsx'
      }).code;

      const script = document.createElement('script');
      script.textContent = transformed;
      document.body.appendChild(script);

      let AppComponent = window.__AppComponent || window.App;
      if (!AppComponent) {
        try { AppComponent = eval('typeof App !== "undefined" ? App : null'); } catch(e) {}
      }
      if (AppComponent) {
        const root = ReactDOMClient.createRoot(document.getElementById('root'));
        root.render(React.createElement(AppComponent));
      } else {
        document.getElementById('root').innerHTML = '<div style="padding:2rem;text-align:center;color:#ef4444"><h2>Error</h2><p>No App component found. Make sure your code exports a default App component.</p></div>';
      }
    } catch (e) {
      console.error('MicroApp render error:', e);
      document.getElementById('root').innerHTML = '<div style="padding:2rem;text-align:center;color:#ef4444"><h2>Error rendering app</h2><pre style="text-align:left;background:#fef2f2;padding:1rem;border-radius:8px;overflow:auto;font-size:13px;margin-top:1rem">' + e.message + '</pre></div>';
    }
  <\/script>
</body>
</html>`;
}

function renderMicroAppHtml(app: { title: string; code: string }): string {
  const codeType = detectCodeType(app.code);
  switch (codeType) {
    case "html":
      return renderHtmlApp(app);
    case "js":
      return renderJsApp(app);
    case "react":
    default:
      return renderReactApp(app);
  }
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
        title: true, description: true, code: true, isPublic: true, category: true,
      };
      const updates: Record<string, any> = {};
      for (const key of Object.keys(req.body)) {
        if (allowedFields[key]) {
          updates[key] = req.body[key];
        }
      }

      if (updates.category && !CATEGORIES.includes(updates.category)) {
        return res.status(400).json({ message: "Invalid category" });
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
      res.set("Content-Security-Policy", "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://esm.sh https://unpkg.com https://esm.sh/; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://esm.sh https://unpkg.com; img-src * data:; font-src *; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://fonts.googleapis.com; connect-src *;");
      res.send(html);
    } catch (error) {
      console.error("Error rendering micro app:", error);
      res.status(500).send("<html><body><h1>Error rendering app</h1></body></html>");
    }
  });

  app.get("/api/community-apps", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const apps = await storage.getCommunityApps(category || undefined);
      res.json(apps);
    } catch (error) {
      console.error("Error fetching community apps:", error);
      res.status(500).json({ message: "Failed to fetch community apps" });
    }
  });

  app.get("/api/community-apps/:id", async (req, res) => {
    try {
      const communityApp = await storage.getCommunityAppById(req.params.id);
      if (!communityApp) {
        return res.status(404).json({ message: "Community app not found" });
      }
      res.json(communityApp);
    } catch (error) {
      console.error("Error fetching community app:", error);
      res.status(500).json({ message: "Failed to fetch community app" });
    }
  });

  app.post("/api/community-apps", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { microAppId } = req.body;

      if (!microAppId) {
        return res.status(400).json({ message: "microAppId is required" });
      }

      const sourceApp = await storage.getMicroAppById(microAppId);
      if (!sourceApp) {
        return res.status(404).json({ message: "Source app not found" });
      }
      if (sourceApp.userId !== userId) {
        return res.status(403).json({ message: "You can only publish your own apps" });
      }
      if (!sourceApp.isPublic) {
        return res.status(400).json({ message: "App must be public before publishing to community" });
      }

      const existing = await storage.getCommunityAppByOriginalId(microAppId);
      if (existing) {
        return res.status(409).json({ message: "This app has already been published to the community" });
      }

      const authorName = [req.user.claims.first_name, req.user.claims.last_name].filter(Boolean).join(" ") || req.user.claims.email || "Anonymous";

      let slug = "community-" + generateSlug(sourceApp.title);
      let attempts = 0;
      while ((await storage.communitySlugExists(slug) || await storage.slugExists(slug)) && attempts < 10) {
        slug = "community-" + generateSlug(sourceApp.title);
        attempts++;
      }
      if (await storage.communitySlugExists(slug)) {
        return res.status(500).json({ message: "Failed to generate unique slug, please try again" });
      }

      const communityApp = await storage.createCommunityApp({
        originalAppId: sourceApp.id,
        userId,
        authorName,
        title: sourceApp.title,
        description: sourceApp.description,
        code: sourceApp.code,
        slug,
        category: sourceApp.category,
      });

      res.status(201).json(communityApp);
    } catch (error) {
      console.error("Error publishing to community:", error);
      res.status(500).json({ message: "Failed to publish to community" });
    }
  });

  app.get("/render/community/:slug", async (req, res) => {
    try {
      const communityApp = await storage.getCommunityAppBySlug(req.params.slug);
      if (!communityApp) {
        return res.status(404).send("<html><body><h1>App not found</h1></body></html>");
      }
      const html = renderMicroAppHtml(communityApp);
      res.set("Content-Type", "text/html");
      res.removeHeader("X-Frame-Options");
      res.set("Content-Security-Policy", "default-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://esm.sh https://unpkg.com https://esm.sh/; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://esm.sh https://unpkg.com; img-src * data:; font-src *; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://fonts.googleapis.com; connect-src *;");
      res.send(html);
    } catch (error) {
      console.error("Error rendering community app:", error);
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
