// Resolve embedded image references in an Arcana document's indexed Markdown.
//
// Docling writes figures as `![Image](<id>)` next to their description, and
// the id is not a file: the service keeps the bytes in its image table. This
// resolver reads them through the saia-rag provider (same ACL, same session)
// and hands the MarkdownRenderer an object URL, releasing it with the preview.
import { arcanaDisplayName, arcanasProvider } from "../workspace/arcanas";

export function createArcanaImageResolver(document) {
  const urls = new Set();
  let provider = null;
  let display = null;
  let loadingDisplay = null;

  const resolve = async (src) => {
    const imageId = String(src ?? "").trim();
    if (!/^\d+$/.test(imageId)) return null;
    try {
      provider = provider || arcanasProvider();
      if (!provider.readEmbeddedImage) return null;
      if (!display) {
        if (!loadingDisplay) {
          loadingDisplay = provider
            .listCollections()
            .then((rows) => {
              const row = rows.find(
                (entry) => entry.collection === document.collection,
              );
              if (!row) throw new Error("Collection not found");
              display = arcanaDisplayName(row);
              return display;
            })
            .finally(() => {
              loadingDisplay = null;
            });
        }
        await loadingDisplay;
      }
      const image = await provider.readEmbeddedImage(
        `${display}/${document.filename}`,
        imageId,
      );
      const buffer = new ArrayBuffer(image.bytes.byteLength);
      new Uint8Array(buffer).set(image.bytes);
      const url = URL.createObjectURL(
        new Blob([buffer], { type: image.mime || "image/png" }),
      );
      urls.add(url);
      return url;
    } catch {
      return null;
    }
  };

  return {
    resolve,
    release: () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    },
  };
}
