import { createFileRoute } from "@tanstack/react-router";
import fs from "fs";
import path from "path";

export const Route = createFileRoute("/local-assets/uploads/$")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const pathname = decodeURIComponent(url.pathname);

          // Strip the "/local-assets/uploads" prefix to find the relative file path on disk
          const prefix = "/local-assets/uploads";
          if (!pathname.startsWith(prefix)) {
            return new Response("Not Found", { status: 404 });
          }

          const relativeFilePath = pathname.substring(prefix.length);
          let diskPath = path.join(process.cwd(), "local-assets", "uploads", relativeFilePath);

          // Check if file exists in primary cwd or absolute VPS directory (/var/www/local-assets or /var/www/JNTU-REDESIGN)
          if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
            const vpsPath1 = path.join("/var/www/local-assets/uploads", relativeFilePath);
            const vpsPath2 = path.join("/var/www/JNTU-REDESIGN/local-assets/uploads", relativeFilePath);
            if (fs.existsSync(vpsPath1) && fs.statSync(vpsPath1).isFile()) {
              diskPath = vpsPath1;
            } else if (fs.existsSync(vpsPath2) && fs.statSync(vpsPath2).isFile()) {
              diskPath = vpsPath2;
            } else {
              return new Response("Asset Not Found", { status: 404 });
            }
          }

          // Read file content
          const fileBuffer = fs.readFileSync(diskPath);
          
          // Determine Content-Type header based on extension
          const extension = path.extname(diskPath).toLowerCase();
          let contentType = "application/octet-stream";

          if (extension === ".jpg" || extension === ".jpeg") {
            contentType = "image/jpeg";
          } else if (extension === ".png") {
            contentType = "image/png";
          } else if (extension === ".webp") {
            contentType = "image/webp";
          } else if (extension === ".svg") {
            contentType = "image/svg+xml";
          } else if (extension === ".pdf") {
            contentType = "application/pdf";
          } else if (extension === ".zip") {
            contentType = "application/zip";
          } else if (extension === ".docx") {
            contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
          } else if (extension === ".doc") {
            contentType = "application/msword";
          } else if (extension === ".xlsx") {
            contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          } else if (extension === ".pptx") {
            contentType = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
          } else if (extension === ".txt" || extension === ".tex") {
            contentType = "text/plain; charset=utf-8";
          }

          const forceDownload =
            url.searchParams.get("download") === "1" ||
            url.searchParams.get("download") === "true" ||
            [".zip", ".docx", ".doc", ".xlsx", ".pptx"].includes(extension);

          const headers: Record<string, string> = {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=31536000",
          };
          if (forceDownload) {
            headers["Content-Disposition"] = `attachment; filename="${path.basename(diskPath)}"`;
          }

          return new Response(fileBuffer, { headers });
        } catch (error: any) {
          console.error("Local asset serve error:", error);
          return new Response("Internal Server Error", { status: 500 });
        }
      },
    },
  },
});
