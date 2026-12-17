// Import modules
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import fetch from "node-fetch";          
import fileUpload from "express-fileupload";
import FormData from "form-data";
import fs from "fs";
import path from "path";
import { Readable, pipeline } from "stream"; // Node's stream module
import OpenAI from "openai";
import { registerBridge } from "./bridge.mjs";

const app = express();
const backHost = process.env.BACK_HOST || "127.0.0.1";
const backToken = process.env.BACK_AUTH_TOKEN || "";
const loopbackHost = new Set(["127.0.0.1", "::1", "localhost"]);
if (!loopbackHost.has(backHost) && !backToken) {
  console.error(
    `Refusing to listen on ${backHost} without BACK_AUTH_TOKEN; use 127.0.0.1 or configure an authenticated gateway.`,
  );
  process.exit(1);
}
const allowedOrigins = (
  process.env.BACK_CORS_ORIGIN ||
  "http://localhost:8080,http://localhost:8088,http://127.0.0.1:8088"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Path to the external config file
const CONFIG_LOCATION = process.env.CONFIG_LOCATION || "../secrets/back.json";
const configPath = path.resolve(CONFIG_LOCATION);

// Default configuration if config file is missing or invalid
let port = 8081;
let apiEndpoint = "https://chat-ai.academiccloud.de/v1";
let apiKey = "";
let serviceName = "Chat AI Dev";
let testMode = false;
let bridgePublicUrl = process.env.BRIDGE_PUBLIC_URL || "";
// Bug report delivery. The browser posts to `/feedback` here; this service
// forwards the multipart body to a receiver that understands GAIA's format (a
// JSON `payload` field plus `screenshots`). Empty means the route answers 501
// and the front end hides the entry point via `feedbackPath`.
let feedbackEndpoint = process.env.FEEDBACK_ENDPOINT || "";
let feedbackToken = process.env.FEEDBACK_TOKEN || "";
// Bridge credentials may also live in back.json: a native checkout started with
// `npm run start` has no environment file, and the bridge fails closed without
// them. The env var still wins, so a deployment can override the file.
let bridgeSharedSecret = process.env.BRIDGE_SHARED_SECRET || "";
let bridgeCorsOrigins = process.env.CORS_ORIGINS || "";

// Load configuration
try {
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  if (typeof config.port === "number" && config.port > 0) {
    port = config.port;
    console.log("Port:", port);
  } else {
    console.warn(
      "Invalid port in back.json. Falling back to default port 8081."
    );
  }
  apiEndpoint = config.apiEndpoint;
  apiKey = config.apiKey;
  serviceName = config.serviceName;
  testMode = config.testMode === true;
  if (
    typeof config.bridgePublicUrl === "string" &&
    config.bridgePublicUrl.trim()
  ) {
    bridgePublicUrl = config.bridgePublicUrl.trim();
  }
  if (
    typeof config.feedbackEndpoint === "string" &&
    config.feedbackEndpoint.trim()
  ) {
    feedbackEndpoint = config.feedbackEndpoint.trim();
    console.log("Feedback endpoint: set");
  }
  if (
    typeof config.feedbackToken === "string" &&
    config.feedbackToken.trim() &&
    !process.env.FEEDBACK_TOKEN
  ) {
    feedbackToken = config.feedbackToken.trim();
    console.log("Feedback token: set");
  }
  if (
    typeof config.bridgeSharedSecret === "string" &&
    config.bridgeSharedSecret.trim() &&
    !process.env.BRIDGE_SHARED_SECRET
  ) {
    bridgeSharedSecret = config.bridgeSharedSecret.trim();
    console.log("Bridge shared secret: set");
  }
  // A list is accepted so a front end served from another origin (the usual
  // `front` on :8080 → `back` on :8081 dev pair) can be named without shell quoting.
  const configuredCorsOrigins = Array.isArray(config.corsOrigins)
    ? config.corsOrigins.join(",")
    : config.corsOrigins;
  if (
    typeof configuredCorsOrigins === "string" &&
    configuredCorsOrigins.trim() &&
    !process.env.CORS_ORIGINS
  ) {
    bridgeCorsOrigins = configuredCorsOrigins.trim();
    console.log("Bridge CORS origins:", bridgeCorsOrigins);
  }
  if (testMode) {
    console.log("TEST MODE ENABLED: no upstream calls will be made.");
  }
} catch (error) {
  console.error("Failed to read back.json. Using default values.", error);
}

// Authorization for upstream calls: the inference-id header only stands in for a missing apiKey
const authHeaders = (req) => ({
  Authorization: "Bearer " + (apiKey || req.headers["inference-id"]),
  "inference-portal": serviceName,
});

// Forwards a parsed request to the API and streams the answer back. Cancels the upstream
// request when the client goes away.
async function forward(req, res, path, body, contentType) {
  const controller = new AbortController();
  res.on("close", () => controller.abort());
  try {
    const upstream = await globalThis.fetch(apiEndpoint + path, {
      method: "POST",
      headers: { ...authHeaders(req), ...(contentType ? { "Content-Type": contentType } : {}) },
      body,
      signal: controller.signal,
    });
    res.status(upstream.status);
    const type = upstream.headers.get("content-type");
    if (type) res.setHeader("Content-Type", type);
    if (upstream.body) pipeline(Readable.fromWeb(upstream.body), res, () => {});
    else res.end();
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error(`Error in ${path}:`, error);
    if (!res.headersSent) res.status(502);
    res.end("Upstream request failed.");
  }
}

// Builds a multipart body from the parsed fields and uploaded files of a request
function multipart(req) {
  const form = new globalThis.FormData();
  for (const [name, value] of Object.entries(req.body ?? {})) form.append(name, String(value));
  for (const [name, file] of Object.entries(req.files ?? {})) {
    for (const one of [file].flat()) form.append(name, new Blob([one.data], { type: one.mimetype }), one.name);
  }
  return form;
}

app.use(
  cors({
    origin: (origin, callback) =>
      allowedOrigins.includes(origin || "") || !origin
        ? callback(null, true)
        : callback(new Error("origin is not allowed")),
  })
);
if (backToken) {
  app.use((req, res, next) => {
    if (req.method === "OPTIONS") return next();
    if (
      req.headers.authorization !== `Bearer ${backToken}` &&
      req.headers["x-back-token"] !== backToken
    ) {
      return res.status(401).json({ error: "unauthorized" });
    }
    next();
  });
}

// Global request limitations
app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "50mb" }));
app.use(
  fileUpload({
    createParentPath: true,
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB max file size
    },
    debug: false,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((err, req, res, next) => {
  if (err.name === "FileUploadError") {
    console.error("File Send Error:", err);
    return res.status(400).json({ error: err.message });
  }
  next(err);
});
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
// Non-bridge routes keep the previous wildcard CORS behaviour. Bridge routes
// own their allowlist in registerBridge, so this must never add a second
// Access-Control-Allow-Origin header there.
app.use((req, res, next) => {
  if (req.path.startsWith("/bridge")) return next();
  return cors()(req, res, next);
});

// Function to process file with docling
async function processFile(file, inference_id) {
  const url = apiEndpoint + "/documents/convert/file";
  const formData = new FormData();
  formData.append("files", file.data, {
    filename: file.name,
    contentType: file.mimetype,
  });
  formData.append("extract_tables_as_images", "false");
  formData.append("image_resolution_scale", "4");
  formData.append("image_export_mode", "placeholder");
  formData.append("to_formats", "md");
  formData.append("pdf_backend", "dlparse_v4");
  formData.append("include_images", "false");
  
  const headers = {
    "inference-portal": serviceName,
  };

  // Only add Authorization header if apiKey is present and non-empty
  if (apiKey) {
    headers.Authorization = "Bearer " + apiKey;
  } else {
    // Only add inference-id header if apiKey is empty or non-existent
    headers["inference-id"] = inference_id;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: formData,
  });
  if (response.status !== 200) console.log(response.text);
  console.log(response.status)
  return response;
}

// Process PDF file
app.post("/documents/convert/file", async (req, res) => {
  // Check for the presence of `document` file key
  // `files` is docling's field name, which the front end and saia-engine use; `document` is older
  if (!req.files || !(req.files.files || req.files.document)) {
    return res.status(422).json({ error: "No file provided" });
  }

  const inference_id = req.headers["inference-id"];
  try {
    const file = req.files.files || req.files.document;
    const response = await processFile(file, inference_id);
    if (!response.ok) {
      return res.status(response.status).send(response.statusText);
    }
    const result = await response.json();
    return res.status(200).json(result);
  } catch (err) {
    console.error("Processing error:", err);
    return res.status(500).json({
      error: "An internal server error occurred while processing file",
    });
  }
});

// Get list of models
app.get("/models", async (req, res) => {
  try {
    const url = apiEndpoint + "/models";
    const inference_id = req.headers["inference-id"];
    const headers = {
      Accept: "application/json",
      Authorization: "Bearer " + apiKey,
      "inference-portal": serviceName,
    };
    if (apiKey) {
      headers.Authorization = "Bearer " + apiKey;
    } else {
      // Only add inference-id header if apiKey is empty or non-existent
      headers.Authorization = "Bearer " + inference_id;
    }
    const response = await fetch(url, { method: "GET", headers });
    const data = await response.json();
    // Testing: only the external OpenAI models accept raw `file` content parts.
    // Local SAIA engines reject them with "Unsupported chat content part type".
    if (Array.isArray(data?.data)) {
      data.data = data.data.map((model) => {
        const input = Array.isArray(model.input) ? model.input : [];
        const supportsFiles =
          typeof model.id === "string" && model.id.startsWith("openai-");
        return {
          ...model,
          input:
            supportsFiles && !input.includes("pdf")
              ? [...input, "pdf"]
              : input,
        };
      });
    }
    res.status(200).json(data);
  } catch (error) {
    console.error(`Error: ${error}`);
    res.status(500).json({ error: "Failed to fetch models." });
  }
});

// Get placeholder user data
app.get("/user", async (req, res) => {
  try {
    res.status(200).json({
      email: "user@example.com",
      firstname: "Sample",
      lastname: "User",
      org: "GWD",
      organization: "GWDG",
      username: "sample-user",
      max_api_keys: 10,
      max_api_keys_per_day: 10,
      // Placeholder data must never grant admin rights. Real user data comes
      // from the gateway in a deployment.
      is_ai_admin: false,
      external: {
        rate_limits: {
          requests: {
            "10s": {
              limit: 100.0,
              used: 0.0,
              remaining: 100.0,
              resets_at: "2026-10-31T17:20:42.736938",
            },
            hourly: {
              limit: 100000.0,
              used: 555.0,
              remaining: 99445.0,
              resets_at: "2026-10-31T19:00:00.736938",
            },
            daily: {
              limit: 100000.0,
              used: 1384.0,
              remaining: 98616.0,
              resets_at: "2026-11-01T00:00:00.736938",
            },
            monthly: {
              limit: 1000000.0,
              used: 1793.0,
              remaining: 998207.0,
              resets_at: "2026-11-01T00:00:00.736938",
            },
          },
          budget: {
            hourly: {
              limit: 100,
              used: 5.0,
              remaining: 995.0,
              resets_at: "2026-10-31T19:00:00.736938",
            }      
          },
        },
        limits: {
          user: {
            monthly_limit: 100.0,
            monthly_usage: 1.0,
            total_limit: null,
            total_usage: 0.055230774578,
          },
          org: {
            monthly_usage_percent: 0.09173001825808,
            total_usage_percent: null,
          },
        },
      },
      internal: {
        rate_limits: {
          requests: {
            "10s": {
              limit: 100.0,
              used: 0.0,
              remaining: 100.0,
              resets_at: "2026-10-31T17:20:42.736938",
            },
            daily: {
              limit: 100000.0,
              used: 1384.0,
              remaining: 98616.0,
              resets_at: "2026-11-01T00:00:00.736938",
            },
            monthly: {
              limit: 1000000.0,
              used: 1793.0,
              remaining: 998207.0,
              resets_at: "2026-11-01T00:00:00.736938",
            },
          },
          budget: {
            hourly: {
              limit: 100,
              used: 5.0,
              remaining: 995.0,
              resets_at: "2026-10-31T19:00:00.736938",
            },
            daily: {
              limit: 200.0,
              used: 10.0,
              remaining: 990.0,
              resets_at: "2026-11-01T00:00:00.736938",
            }          
          },
        },
        limits: {
          user: {
            monthly_limit: 100.0,
            monthly_usage: 1.0,
            total_limit: null,
            total_usage: 0.055230774578,
          },
          org: {
            monthly_usage_percent: 0.09173001825808,
            total_usage_percent: null,
          },
        },
      }
    }
    );
  } catch (error) {
    console.error(`Error: ${error}`);
    res.status(500).json({ error: "Failed to fetch user info." });
  }
});

// Speech generation endpoint
app.post("/audio/speech", async (req, res) => {
  // Simply forward the request and return response
  try {
    const url = apiEndpoint + "/audio/speech";
    const inference_id = req.headers["inference-id"];
    const headers = {
      "Content-Type": "application/json",
      Authorization: "Bearer " + apiKey,
      "inference-portal": serviceName,
    };
    if (apiKey) {
      headers.Authorization = "Bearer " + apiKey;
    } else {
      // Only add inference-id header if apiKey is empty or non-existent
      headers.Authorization = "Bearer " + inference_id;
    }
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(req.body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Speech generation failed:", response.status, errorText);
      return res.status(response.status).json({ error: errorText });
    }
    const arrayBuffer = await response.arrayBuffer();
    res.setHeader("Content-Type", "audio/mpeg");
    res.status(200).send(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error("Error in speech generation endpoint:", error);
    res.status(500).json({ error: "Failed to generate speech." });
  }
});

// Endpoints the browser agent's tools call. Bodies are forwarded as they are.
app.post("/audio/transcriptions", (req, res) => forward(req, res, "/audio/transcriptions", multipart(req)));
app.post("/images/edits", (req, res) => forward(req, res, "/images/edits", multipart(req)));
app.post("/images/generations", (req, res) =>
  forward(req, res, "/images/generations", JSON.stringify(req.body ?? {}), "application/json"),
);
app.post("/websearch", (req, res) => forward(req, res, "/websearch", JSON.stringify(req.body ?? {}), "application/json"));

// Bug report forwarding. The browser posts GAIA's multipart shape (a JSON
// `payload` field plus `screenshots`); the body passes through unchanged, so a
// receiver does not need a Chat AI-specific schema. The caller's identity
// headers go along, which is how a receiver behind the same OIDC gateway knows
// who filed the report. `feedbackToken` (back.json or FEEDBACK_TOKEN) is for a
// receiver that wants a shared secret instead. Without a configured endpoint the
// route answers 501; the front end then hides the footer entry point entirely
// (`feedbackPath`).
//
// GET lists the caller's feedback and DELETE removes all of it, for the Profile
// screen's feedback history. Both forward the same identity headers, so the
// receiver decides whose rows are returned or deleted.
//
// `back` does not authenticate the caller itself: the deployment must put an
// edge in front that terminates login and OVERWRITES these identity headers.
// A directly reachable instance would otherwise take a client-supplied uid at
// face value, which is why GET/DELETE must never be published on their own.
function feedbackHeaders(req) {
  const headers = {};
  if (feedbackToken) headers.Authorization = `Bearer ${feedbackToken}`;
  for (const name of [
    "inference-id",
    "x-auth-claim-uid",
    "oidc_claim_uid",
    "oidc_claim_email",
  ]) {
    const value = req.headers[name];
    if (value) headers[name] = value;
  }
  // `saia-feedback` (like `saia-fs`) reads only x-auth-claim-uid. A gateway
  // that injects oidc_claim_uid must still arrive as the same user, otherwise
  // the receiver refuses the report with "x-auth-claim-uid header required".
  if (!headers["x-auth-claim-uid"]) {
    const uid = req.headers["x-consumer-custom-id"] || req.headers["oidc_claim_uid"];
    if (uid) headers["x-auth-claim-uid"] = uid;
  }
  return headers;
}

app.get("/feedback", async (req, res) => {
  if (!feedbackEndpoint) {
    return res.status(501).json({ error: "Feedback is not configured." });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30 * 1000);
  res.on("close", () => controller.abort());
  try {
    const target = new URL(feedbackEndpoint);
    // Forward only the page size the UI uses, clamped. Passing the caller's
    // whole query through would let the browser name any receiver-side
    // selector (`uid`, `owner`, `arcana`) or ask for an unbounded list.
    const limit = Number(req.query?.limit);
    if (Number.isFinite(limit)) {
      target.searchParams.set(
        "limit",
        String(Math.min(200, Math.max(1, Math.trunc(limit)))),
      );
    }
    const upstream = await globalThis.fetch(target, {
      method: "GET",
      headers: feedbackHeaders(req),
      signal: controller.signal,
    });
    const type = upstream.headers.get("content-type");
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", type || "application/json");
    res.send(body);
  } catch (error) {
    if (controller.signal.aborted && res.headersSent) return;
    console.error("Error in GET /feedback:", error);
    if (!res.headersSent) res.status(502);
    res.end("Feedback delivery failed.");
  } finally {
    clearTimeout(timer);
  }
});

app.delete("/feedback", async (req, res) => {
  if (!feedbackEndpoint) {
    return res.status(501).json({ error: "Feedback is not configured." });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30 * 1000);
  res.on("close", () => controller.abort());
  try {
    const upstream = await globalThis.fetch(feedbackEndpoint, {
      method: "DELETE",
      headers: feedbackHeaders(req),
      signal: controller.signal,
    });
    const type = upstream.headers.get("content-type");
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", type || "application/json");
    res.send(body);
  } catch (error) {
    if (controller.signal.aborted && res.headersSent) return;
    console.error("Error in DELETE /feedback:", error);
    if (!res.headersSent) res.status(502);
    res.end("Feedback delivery failed.");
  } finally {
    clearTimeout(timer);
  }
});

app.post("/feedback", async (req, res) => {
  if (!feedbackEndpoint) {
    return res.status(501).json({ error: "Feedback is not configured." });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30 * 1000);
  res.on("close", () => controller.abort());
  try {
    const headers = feedbackHeaders(req);
    // Chat AI also posts ratings and whole conversations here. Those are plain
    // JSON, which must pass through as JSON: the multipart rebuild below would
    // stringify the `messages` array to "[object Object]".
    const isJson = req.is("application/json");
    if (isJson) headers["Content-Type"] = "application/json";
    const upstream = await globalThis.fetch(feedbackEndpoint, {
      method: "POST",
      headers,
      body: isJson ? JSON.stringify(req.body ?? {}) : multipart(req),
      signal: controller.signal,
    });
    const type = upstream.headers.get("content-type");
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", type || "application/json");
    res.send(body);
  } catch (error) {
    if (controller.signal.aborted && res.headersSent) return;
    console.error("Error in /feedback:", error);
    if (!res.headersSent) res.status(502);
    res.end("Feedback delivery failed.");
  } finally {
    clearTimeout(timer);
  }
});

// Build a sophisticated JSON form for a requested tool in test mode. The shape
// matches what the frontend's ToolForm component renders: { tool_id, title,
// description, fields[] } with declarative HTML input types.
function buildTestForm(toolType) {
  const forms = {
    image_generation: {
      tool_id: "image_generation",
      title: "Image generation settings",
      description: "You can change the image size and style before the tool runs.",
      fields: [
        { name: "prompt", label: "Prompt", type: "textarea", rows: 4, value: "A serene mountain landscape at sunset" },
        { name: "width", label: "Width (px)", type: "number", value: 1024, min: 256, max: 2048, step: 64 },
        { name: "height", label: "Height (px)", type: "number", value: 1024, min: 256, max: 2048, step: 64 },
        { name: "quality", label: "Quality", type: "select", value: "high", options: [
          { value: "low", label: "Low" },
          { value: "medium", label: "Medium" },
          { value: "high", label: "High" },
        ]},
        { name: "style", label: "Style", type: "radio", value: "photorealistic", options: [
          { value: "photorealistic", label: "Photorealistic" },
          { value: "anime", label: "Anime" },
          { value: "painting", label: "Painting" },
        ]},
        { name: "seed", label: "Seed", type: "number", value: 42, min: 0, max: 100000 },
        { name: "enhance", label: "Enhance prompt", type: "checkbox", value: true },
      ],
    },
    image_modification: {
      tool_id: "image_modification",
      title: "Image modification settings",
      description: "Adjust how the uploaded image is modified.",
      fields: [
        { name: "instruction", label: "What to change", type: "textarea", rows: 3, value: "Make it brighter and more colourful" },
        { name: "strength", label: "Strength", type: "range", value: 0.75, min: 0, max: 1, step: 0.05 },
        { name: "denoise", label: "Denoise", type: "number", value: 0.5, min: 0, max: 1, step: 0.05 },
        { name: "preserve_face", label: "Preserve faces", type: "checkbox", value: true },
        { name: "output_format", label: "Output format", type: "select", value: "png", options: [
          { value: "png", label: "PNG" },
          { value: "jpeg", label: "JPEG" },
          { value: "webp", label: "WebP" },
        ]},
      ],
    },
    audio_generation: {
      tool_id: "audio_generation",
      title: "Audio generation settings",
      description: "Configure the audio the tool will generate.",
      fields: [
        { name: "prompt", label: "Prompt", type: "textarea", rows: 3, value: "A calm ambient pad with gentle piano" },
        { name: "duration", label: "Duration (s)", type: "number", value: 10, min: 1, max: 120, step: 1 },
        { name: "format", label: "Format", type: "select", value: "mp3", options: [
          { value: "mp3", label: "MP3" },
          { value: "wav", label: "WAV" },
          { value: "flac", label: "FLAC" },
        ]},
        { name: "volume", label: "Volume", type: "range", value: 0.8, min: 0, max: 1, step: 0.05 },
        { name: "loop", label: "Loop", type: "checkbox", value: false },
      ],
    },
    web_search: {
      tool_id: "web_search",
      title: "Web search settings",
      description: "Tune how the search is performed.",
      fields: [
        { name: "query", label: "Search query", type: "text", value: "" },
        { name: "max_results", label: "Max results", type: "number", value: 5, min: 1, max: 20, step: 1 },
        { name: "region", label: "Region", type: "select", value: "en", options: [
          { value: "en", label: "English" },
          { value: "de", label: "German" },
          { value: "fr", label: "French" },
        ]},
        { name: "safe_search", label: "Safe search", type: "checkbox", value: true },
      ],
    },
  };

  if (forms[toolType]) return forms[toolType];

  // Generic but sophisticated fallback covering the common HTML input types.
  return {
    tool_id: toolType,
    title: "Settings for " + toolType,
    description:
      "The tool requested user input. Edit the options below and submit to run the tool with these settings.",
    fields: [
      { name: "title", label: "Title", type: "text", value: "Example" },
      { name: "description", label: "Description", type: "textarea", rows: 3, value: "Describe what you want." },
      { name: "count", label: "Count", type: "number", value: 3, min: 1, max: 10, step: 1 },
      { name: "scale", label: "Scale", type: "range", value: 0.5, min: 0, max: 1, step: 0.05 },
      { name: "mode", label: "Mode", type: "select", value: "auto", options: [
        { value: "auto", label: "Automatic" },
        { value: "manual", label: "Manual" },
        { value: "expert", label: "Expert" },
      ]},
      { name: "priority", label: "Priority", type: "radio", value: "medium", options: [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
      ]},
      { name: "enabled", label: "Enabled", type: "checkbox", value: true },
      { name: "target_date", label: "Target date", type: "date", value: "2026-12-31" },
      { name: "accent_color", label: "Accent colour", type: "color", value: "#3b82f6" },
    ],
  };
}

// Chat Completions API
app.post("/chat/completions", async (req, res) => {
  const {
    messages,
    model,
    temperature = 0.5,
    top_p = 0.5,
    arcana = null,
    timeout = 30000,
    enable_tools = null,
    tools = null,
    stream = true,
    feedback = null,
    chat_template_kwargs = null,
    reasoning_effort = null,
    tool_choice = null,
  } = req.body;

  const mcp_servers = req.body["mcp-servers"] || null;
  const inference_id = req.headers["inference-id"];
  const uid = req.headers["oidc_claim_uid"];

  // ----- END-TO-END ENCRYPTED CHAT -----
  // The body is a sealed envelope only the model node can open, so nothing here
  // may validate or rebuild it: `messages` is inside the ciphertext, and adding
  // a cleartext field would break the envelope. The node seals its answer the
  // same way; this proxy only routes bytes, so a keyed model can never fall back
  // to a cleartext request or response.
  if (
    req.body &&
    typeof req.body === "object" &&
    req.body.e2ee &&
    typeof req.body.e2ee === "object"
  ) {
    const e2eeModel = req.body.model;
    if (typeof e2eeModel !== "string" || !e2eeModel) {
      return res.status(422).json({ error: "Invalid model provided" });
    }
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    try {
      const upstream = await globalThis.fetch(`${apiEndpoint}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "inference-service": e2eeModel,
          "inference-portal": serviceName,
          ...(uid ? { user: uid } : {}),
          ...(inference_id ? { "inference-id": inference_id } : {}),
          ...(apiKey || inference_id
            ? { Authorization: "Bearer " + (apiKey || inference_id) }
            : {}),
        },
        body: JSON.stringify(req.body),
        signal: controller.signal,
      });
      res.status(upstream.status);
      const contentType = upstream.headers.get("content-type");
      if (contentType) res.setHeader("Content-Type", contentType);
      const e2eeStatus = upstream.headers.get("x-saia-e2ee");
      if (e2eeStatus) res.setHeader("x-saia-e2ee", e2eeStatus);
      if (upstream.body) {
        pipeline(Readable.fromWeb(upstream.body), res, () => {});
      } else {
        res.end();
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Error in encrypted /chat/completions:", error);
      if (!res.headersSent) res.status(502);
      res.end("Upstream request failed.");
    }
    return;
  }
  // ----- END END-TO-END ENCRYPTED CHAT -----

  if (!Array.isArray(messages)) {
    return res.status(422).json({ error: "Invalid messages provided" });
  }

  // ----- TEST MODE -----
  // With testMode enabled in back.json, no upstream call is made. We log only
  // request metadata (never message content or tool arguments) and synthesise
  // a response. When any tool is requested, we return a sophisticated JSON form
  // via a "<tool>.form" event.
  if (testMode) {
    const toolNames = Array.isArray(tools)
      ? tools.map((tool) => tool?.function?.name || tool?.type || "unknown")
      : [];
    const messageSummary = (messages || []).map((message) => ({
      role: message?.role,
      contentLength:
        typeof message?.content === "string" ? message.content.length : 0,
      hasToolCalls: Array.isArray(message?.tool_calls),
    }));

    console.log("\n=== TEST MODE: incoming /chat/completions request ===");
    console.log("model:", model);
    console.log("enable_tools:", enable_tools);
    console.log("tools:", toolNames);
    console.log("stream:", stream);
    console.log("messageCount:", messageSummary.length);
    console.log("messages:", JSON.stringify(messageSummary, null, 2));
    console.log("=== END OF REQUEST ===\n");

    const hasTools = !!enable_tools && Array.isArray(tools) && tools.length > 0;

    // Build the SSE response.
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const now = Math.floor(Date.now() / 1000);
    const id = "chatcmpl-test-" + now;
    let counter = 0;
    const chunk = (delta, finishReason = null) => {
      const payload = {
        id,
        object: "chat.completion.chunk",
        created: now,
        model,
        choices: [
          {
            index: 0,
            delta,
            finish_reason: finishReason,
          },
        ],
      };
      const line = `data: ${JSON.stringify(payload)}\n\n`;
      console.log("→ sending to frontend:", line.trim());
      res.write(line);
      counter++;
    };

    if (hasTools) {
      // Return a sophisticated JSON form for the first requested tool.
      const toolType = tools[0]?.type || "generic_tool";
      const form = buildTestForm(toolType);
      chunk({
        tool_calls: [
          {
            index: 0,
            id: "call_test_form_" + now,
            type: "function",
            function: {
              name: toolType + ".form",
              arguments: JSON.stringify(form),
            },
          },
        ],
      });
    } else {
      // Plain conversational answer in test mode.
      const answer =
        "TEST MODE: I received your request (printed to the backend console). " +
        "No real model or tool was called. " +
        "To exercise tool forms, enable tools in the conversation.";
      const words = answer.split(" ");
      for (const w of words) {
        chunk({ content: w + " " });
      }
    }

    chunk({}, "stop");
    console.log("→ sending to frontend: data: [DONE]");
    res.write("data: [DONE]\n\n");
    res.end();
    return;
  }
  // ----- END TEST MODE -----

  const validatedTimeout = Math.min(Math.max(timeout, 5000), 900000);
  let inference_service;
  let params;

  try {
    // // Create a single timeout that applies to the entire request
    // let timeoutId;
    // let isTimedOut = false;

    // const timeoutPromise = new Promise((resolve, reject) => {
    //   timeoutId = setTimeout(() => {
    //     isTimedOut = true;
    //     reject(
    //       new Error(
    //         `Request timed out after ${validatedTimeout / 1000} seconds`
    //       )
    //     );
    //   }, validatedTimeout);
    // });

    params = {
      model: model,
      messages: messages,
      temperature: temperature,
      top_p: top_p,
      stream: stream,
      stream_options: stream ? {include_usage: true } : null,
      timeout: timeout,
      chat_template_kwargs: chat_template_kwargs,
      reasoning_effort: reasoning_effort,
    }

    const isExternalModel = (model.startsWith("openai-") && !model.startsWith("openai-gpt-oss")) || model.startsWith("claude");
    inference_service = model;

    if (arcana && arcana.id !== "") {
      params.arcana = arcana;
    }

    if (feedback){
      params.feedback = feedback;
    }

    // Handle tools and arcana
    if ((enable_tools || params.arcana) && !isExternalModel) {
      inference_service = "saia-openai-gateway";
      params["runToolsOnServer"] = true;
      if (mcp_servers && mcp_servers.length > 0) {
        params["mcp-servers"] = mcp_servers;
      }
      if (tools && tools.length > 0) {
        params.tools = [];
        for (const tool of tools) {
          if (tool.type === "web_search_preview" || tool.type === "web_search") {
            params.tools.push({type: "web_search_preview"});
          }
          if (tool.type === "fetch_url") {
            params.tools.push({type: "fetch_url"});
          }
          if (tool.type === "image_generation") {
            params.tools.push({type: "image_generation"});
          }
          if (tool.type === "image_modify" || tool.type === "image_modification") {
            params.tools.push({type: "image_modify"});
          }
          if (tool.type === "audio_generation") {
            params.tools.push({type: "audio_generation"});
          }
          // The gateway still calls this tool `arcana_v2`; our own name is
          // `arcana_tools` (and `remote_file_access` before it).
          if (
            tool.type === "remote_file_access" ||
            tool.type === "arcana_v2" ||
            tool.type === "arcana_tools"
          ) {
            params.tools.push({type: "arcana_v2"});
          }
          if (tool.type === "arcana" && (!params.arcana || !params.arcana.id)) {
            params.tools.push({type: "arcana_list_files"});
            params.tools.push({type: "arcana_get_file_content"});
            params.tools.push({type: "arcana_retrieve_knowledge"});
          }
          if (tool.type === "audio_transcription") {
            params.tools.push({type: "audio_transcription"});
          }
          if (tool.type === "runRscript") {
            params.tools.push({type: "runRscript"});
          }
        }
      }
    }
    
    // Function tools of the browser agent, which runs them itself. Without enable_tools they go
    // to the model unchanged, and the request does not go through the tool gateway.
    const functionTools = Array.isArray(tools) ? tools.filter((tool) => tool?.type === "function") : [];
    if (!enable_tools && functionTools.length > 0) {
      params.tools = functionTools;
      if (tool_choice) params.tool_choice = tool_choice;
    } else if (params.arcana && functionTools.length > 0) {
      // A legacy Arcana request now sets `enable_tools` so the gateway reads the
      // `arcana` field. Keep the browser agent's own function tools: the gateway
      // accepts them alongside the Arcana, and the loop above only kept the
      // server-side tool types.
      params.tools = [...(params.tools ?? []), ...functionTools];
      if (tool_choice) params.tool_choice = tool_choice;
    }

    const openai = new OpenAI({baseURL : apiEndpoint, apiKey: apiKey ? apiKey : inference_id});

    // Temporary workaround as middleware doesn't support timeout yet
    if (params.arcana || params.model.includes("rag") || params.model.includes("sauerkraut")) delete params.timeout;
    
    // Build headers object
    const headers = {
      "inference-service": inference_service,
      "inference-portal": serviceName,
      "user": uid
    };

    // Add inference-id only if it's not null/undefined
    if (inference_id) {
      headers["inference-id"] = inference_id;
    }

    // Get chat completion response
    // Stop generating when the client goes away (e.g. the user stops the agent)
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    const response = await openai.chat.completions.create(params, {
        headers,
        signal: controller.signal,
    }).asResponse();

    // Pass through headers (optional but recommended)
    res.status(response.status);
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });

    // Stream with error handling
    const nodeStream = Readable.fromWeb(response.body);

    nodeStream.on('error', (err) => {
      console.error("Stream error:", err);
      if (!res.headersSent) {
        res.status(500).end("Upstream error");
      } else {
        res.end(); // gracefully end if already streaming
      }
    });
    nodeStream.on('end', () => {
      // Ensure the connection is closed properly
      if (!res.writableEnded) {
        res.end();
      }
    });

    nodeStream.pipe(res);
  } catch (err) {
    // The client went away and the request was cancelled: nothing to answer
    if (res.destroyed) return;
    try {
      // Well-formed error, return
      if (err?.status && err?.error) {
        return res
        .status(err?.status || 500)
        .json({
          error: err?.error || "An internal server error occurred",
         });
      }
      // Couldn't extract error message, so try without openai library
      const response = await fetch(apiEndpoint + "/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${ apiKey ? apiKey : inference_id }`,
          "Content-Type": "application/json",
          "inference-service": inference_service,
          "inference-portal": serviceName,
          "inference-id": inference_id
        },
        body: JSON.stringify(params)
      });
      // Extract message and status from HTTP response
      let msg, status;
      try {
        status = response.status;
        msg = await response.text();
        msg = JSON.parse(msg);
        msg = msg?.message || msg;
        const match = msg.match(/'msg':\s*'([^']*)'/);
        if (match) {
          msg = match[1];
          console.log("Extracted message:", msg);
        }
      } catch {}
      // Return message as best as possible
      return res
        .status(status || err?.status || 500)
        .json({
          error: msg || "An unknown error occurred",
        });
    } catch (err) {
      console.error(err);
      return;
    }
  }
});

// Start Chat AI Backend App
const server = app.listen(port, backHost, () => {
  console.log(`Chat AI backend listening on port ${port}`);

});

registerBridge({
  app,
  server,
  publicUrl: bridgePublicUrl,
  secret: bridgeSharedSecret,
  corsOrigins: bridgeCorsOrigins,
  allowAnonymous: process.env.BRIDGE_ALLOW_ANON === "1",
});
