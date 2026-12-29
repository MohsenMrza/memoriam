# Memoriam

AI-powered digital memorial platform: searchable memorial
pages with a wiki style pages, mini cemetery map, an AI memorial assistant, and
a grave scanner that reads a headstone photo and opens that person's page.

Quick start (Windows): double-click `start-memoriam.bat`.

Stack: Next.js 14, Tailwind CSS, Framer Motion, Tesseract.js, OCR.

- `supabase/migrations/`: database and permissions (setup in GUIDE.md)
- `components/MemorialEditor.jsx`: create and edit pages
- `data/memorials.js`: read-only demo pages
- `components/GraveScanner.jsx`: photo to text to memorial
- `app/api/chat/route.js`: `GEMINI_API_KEY`
