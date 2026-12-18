import { folderName } from "./folders";
import { joinPath, parentPath } from "./paths";
import type { FileProvider } from "./providers/types";
import { WorkspaceError } from "./providers/types";
import { createWorkspaceRootProvider } from "./workspaceRoot";

type RelativeFile = File & { webkitRelativePath?: string };

/**
 * Firefox (and Safari) do not implement the File System Access API, so a live
 * directory handle cannot be picked there. `<input type="file" webkitdirectory>`
 * still exists in both; this is the browser check for that fallback.
 */
export function supportsDirectoryImport(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof HTMLInputElement === "undefined") return false;
  return (
    "webkitdirectory" in HTMLInputElement.prototype ||
    "webkitdirectory" in document.createElement("input")
  );
}

/** The picked folder's root name from the relative paths a directory input returns. */
export function localFolderName(files: File[]): string {
  for (const file of files) {
    const relative = (file as RelativeFile).webkitRelativePath || "";
    const root = relative.split("/").filter(Boolean)[0];
    if (root) return root;
  }
  return files[0]?.name || "folder";
}

/** Path inside the picked folder, with the folder root itself stripped. */
function relativePath(file: File): string | null {
  const raw = (file as RelativeFile).webkitRelativePath || file.name;
  const segments = raw
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment && segment !== ".");
  if (segments.includes("..")) return null;
  if (segments.length > 1) segments.shift();
  if (segments.length === 0) return null;
  return `/${segments.join("/")}`;
}

async function freeFolderPath(
  provider: FileProvider,
  base: string,
): Promise<{ name: string; path: string }> {
  const safeBase = folderName(base, { maxLength: 120, rejectEmpty: true });
  for (let suffix = 1; suffix < 100; suffix += 1) {
    const name = suffix === 1 ? safeBase : `${safeBase} (${suffix})`;
    const path = `/${name}`;
    try {
      await provider.stat(path);
    } catch (error) {
      if (error instanceof WorkspaceError && error.code === "NOT_FOUND") {
        return { name, path };
      }
      throw error;
    }
  }
  throw new WorkspaceError("CONFLICT", base);
}

export type LocalFolderImportResult = {
  name: string;
  path: string;
  imported: number;
  failed: number;
  errors: string[];
};

export type LocalFolderImportOptions = {
  provider?: FileProvider;
  onProgress?: (done: number, total: number) => void;
  onError?: (file: File, error: unknown) => void;
};

/**
 * Copies a folder chosen through `<input webkitdirectory>` into the workspace's
 * browser storage. Firefox has no File System Access API permission handle, so
 * this snapshot import replaces the live local source there; directory structure
 * is preserved and an existing folder name gets a " (2)" suffix.
 */
export async function importLocalFolderFiles(
  workspaceId: string,
  files: File[],
  options: LocalFolderImportOptions = {},
): Promise<LocalFolderImportResult> {
  const provider = options.provider ?? createWorkspaceRootProvider(workspaceId);
  const { name, path: targetPath } = await freeFolderPath(
    provider,
    localFolderName(files),
  );
  await provider.mkdir(targetPath);
  const madeDirs = new Set<string>([targetPath]);
  const errors: string[] = [];
  let imported = 0;
  let failed = 0;

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    try {
      const relative = relativePath(file);
      if (!relative) throw new Error("Invalid path");
      const target = joinPath(targetPath, relative);
      const parent = parentPath(target);
      if (parent !== "/" && !madeDirs.has(parent)) {
        await provider.mkdir(parent);
        madeDirs.add(parent);
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      });
      await provider.write(target, stream, {
        size: file.size,
        overwrite: false,
      });
      imported += 1;
    } catch (error) {
      failed += 1;
      errors.push(
        `${file.name}: ${error instanceof Error ? error.message : String(error)}`,
      );
      options.onError?.(file, error);
    } finally {
      options.onProgress?.(index + 1, files.length);
    }
  }

  if (files.length > 0 && imported === 0) {
    throw new Error(errors[0] ?? "No files imported");
  }
  return { name, path: targetPath, imported, failed, errors };
}
