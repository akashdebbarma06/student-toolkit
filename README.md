# Student Toolkit

A Next.js 14 App Router project using TypeScript, Tailwind CSS, NextAuth and Supabase. Every tool works as a guest. Sign in to save a profile or sync reusable cover templates.

## Tools

| Route | What it does | Input limits |
| --- | --- | --- |
| `/create` | Edit a cover, preview it and save a PDF. Browse layouts at `/templates`. | Optional logo up to 3 MB |
| `/image-compressor` | Choose JPG quality, resize or crop to a passport-photo pixel size. | One JPG or PNG |
| `/image-converter` | Convert between JPG and PNG. JPG uses a white background. | One JPG or PNG |
| `/image-to-pdf` | Reorder images and centre each on an A4 page with 10 mm margins. | Up to 20 images |
| `/pdf-merge` | Combine documents in the chosen order. | 2–20 PDFs |
| `/pdf-split` | Use ranges such as `1-3, 5` for separate files, or leave blank for individual pages. | One PDF, up to 30 outputs |
| `/pdf-compress` | Re-save with object streams. Size can increase, especially for scans. | One PDF |
| `/collage-maker` | Arrange centre-cropped images with adjustable gaps and a background colour. | 2–12 images |
| `/qr-code-generator` | Encode text or an HTTP(S) link into a PNG. | Typed text or an optional UTF-8 text file, up to 2048 bytes |

Image tools accept JPG and PNG up to 12 MB each, 24 megapixels and 8192 px per side. PDF tools accept unlocked PDFs up to 25 MB each and 300 input pages in total. Each batch has a 50 MB input limit. PDF merge, split and compression have an 80 MB output limit. Keep originals, especially signed documents and interactive forms.

## Run locally

Use Node.js 24 and npm. Local PDF fallback tests need Chrome, Edge or a compatible Chromium installation. The renderer also supports the bundled serverless Chromium on Linux.

1. Install dependencies with `npm ci`.
2. Use the variable names in `.env.example` for local configuration. NextAuth needs a URL and secret for production-mode route tests, even for guests. Keep credentials in local environment configuration. Only the server should have access to the Supabase service role key.
3. Start with `npm run dev` and open [localhost:3000](http://localhost:3000). OAuth and Supabase configuration enable account features. The guest editor uses the built-in template catalogue.

Stop the development server in this checkout before a production build. Both processes write to `.next`. To verify a change, run these commands in order.

```sh
npx tsc --noEmit
npm run lint
npm run build
npm test
```

The smoke script compiles the template modules into a temporary directory and starts the production build on port 3097. It checks guest navigation, tool controls and metadata, protected pages, PDF responses, request limits, saved-template validation and security headers. Run the build first so the HTTP checks are included.

## Architecture and data flow

- **Discovery and metadata.** `src/lib/tools.ts` supplies route names, paths, descriptions and icons. The home grid and sidebar read this registry. Each tool page exports `toolMetadata` and renders its own component under `src/app/(app)`. The route group shares the navigation shell. Middleware protects the dashboard, profile and settings.
- **Browser files.** `src/components/tools/workbench.tsx` handles file selection, drop, validation, ordering, status, result links and object URL cleanup. `src/lib/images.ts` checks dimensions and manages canvas and bitmap memory. Image-to-PDF uses jsPDF. `src/lib/pdf/file-worker.ts` runs pdf-lib in a worker. The QR tool renders a matrix from qrcode-terminal into a canvas. Selected files and QR contents stay on the device.
- **Covers.** `src/lib/templates/defaults.ts` defines Standard Institutional, Modern Academic Minimal, Technical Laboratory, TCEA and Tripura University. These are editable examples. Check department requirements before submission. Modern Academic Minimal uses US Letter. The others use A4. The gallery, live editor and preview share the HTML renderer and scaled sheet.
- **Export.** `/preview` uses html2canvas and jsPDF for a rasterised download. Direct Print uses the browser print dialog. If local export fails, users without custom images may explicitly send cover fields, layout and an optional built-in crest to `/api/pdf/render` for a stateless Chromium export. Downloading does not automatically archive a PDF. The fallback rate limiter is in memory per server instance.
- **Storage.** Drafts and guest templates use local storage. Preview data uses tab session storage. Named templates contain structured fields, layout and a built-in logo identifier. Re-select local image files when reusing a template. Account sync uses validated server actions in `src/actions/templates.ts`.

## Review account sync

The existing schema is in `supabase/setup_complete.sql`. The incremental change is in `supabase/migrations/20261231_custom_templates.sql`. Review it in a separate staging project with the base schema. Guest tools work without this migration.

NextAuth sessions identify a row in `public.users`. The server action resolves that row from the session email and scopes every operation to its owner. The service role bypasses RLS. The direct read policy requires a matching Supabase Auth UUID, and direct client writes are disabled. Test with two staging accounts. Check that edits, reuse, export and deletion stay isolated and that a guest cannot call account actions.

Before public release, complete every `[AKASH FILLS]` field and review the business, support, grievance and retention details against actual operations.

## Add a tool

1. Add an entry to `tools` in `src/lib/tools.ts`. Pick a unique public path, a short name, a useful description and a Lucide icon.
2. Create `src/app/(app)/<slug>/page.tsx`. Follow the image converter page to export `toolMetadata(tools.yourKey)` and render a component inside `ToolPage`.
3. Put the client component in `src/components/tools`. For file processing, use `Workbench` and return named blobs. Validate dimensions, counts and sizes before expensive operations. Keep user files local. If an API is needed for other data, validate its input and enforce size and rate limits.
4. Run the checks above. The route smoke tests follow the rendered home cards automatically. Check the result in a guest mobile viewport with a valid file, invalid input and the browser network panel open.

## License

[MIT](LICENSE)
