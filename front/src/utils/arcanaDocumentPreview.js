// Opens a cited Arcana document in the docked preview, at the cited page.
//
// The source card only carries the collection reference, the file name and the
// page. Reading the bytes happens here, on the click, so a page full of cards
// costs nothing until one is opened. The file is read through the same provider
// the Arcanas panel uses, which is why the preview shows the original upload
// (the PDF) and not the Markdown the service indexed from it.
import { arcanasProvider, arcanaDisplayName } from "../workspace/arcanas";
import { isTextFileName } from "../workspace/providers/saiaRag";

/**
 * Read one collection file's original bytes and hand it to the docked preview.
 *
 * A text file opens as text, so Markdown and CSV get the same renderer they get
 * everywhere else. Everything else is an object URL: a PDF or an image keeps its
 * bytes, and the preview appends the page to the viewer's `#page=` fragment.
 *
 * @param {object} options
 * @param {object} options.provider the saia-rag provider of the page
 * @param {string} options.display collection display name
 * @param {{name: string}} options.file the row from `listFiles`
 * @param {(request: object) => void} options.openFilePreview
 * @param {number} [options.page]
 */
export async function openArcanaFilePreview({
  provider,
  display,
  file,
  openFilePreview,
  page,
}) {
  const original = await provider.readOriginalFile(display, file);
  const entry = {
    name: original.name,
    mime: original.mime,
    size: original.size,
  };

  if (isTextFileName(file.name)) {
    const text = await original.blob.text();
    openFilePreview({ entry, text, page });
    return;
  }

  const url = URL.createObjectURL(original.blob);
  openFilePreview({
    entry,
    url,
    page,
    release: () => URL.revokeObjectURL(url),
  });
}

/**
 * Open a cited document: find its collection and file first, then read the
 * original bytes through `openArcanaFilePreview`.
 *
 * @param {object} options
 * @param {import("./arcanaDocuments").ArcanaDocument} options.document
 * @param {(request: object) => void} options.openFilePreview
 */
export async function openArcanaDocumentPreview({
  document,
  openFilePreview,
}) {
  const provider = arcanasProvider();
  const collections = await provider.listCollections();
  const collection = collections.find(
    (row) => row.collection === document.collection,
  );
  if (!collection) {
    throw new Error(`Collection not found: ${document.collection}`);
  }
  const display = arcanaDisplayName(collection);
  const files = await provider.listFiles(display, { includeTags: false });
  const file = files.find((row) => row.name === document.filename);
  if (!file) {
    throw new Error(`File not found: ${document.filename}`);
  }

  await openArcanaFilePreview({
    provider,
    display,
    file,
    openFilePreview,
    page: document.page,
  });
}
