# Memoriam

AI-powered digital memorial platform: searchable memorial
pages with a wiki style pages, mini cemetery map, an AI memorial assistant, and
a grave scanner that reads a headstone photo and opens that person's page.

Quick start (Windows): double-click `start-memoriam.bat`.

Stack: Next.js 14, Tailwind CSS, Framer Motion, Tesseract.js, OCR.

- `data/memorials.js`
- `components/GraveScanner.jsx`: photo to text to memorial
- `app/api/chat/route.js`: `OPENAI_API_KEY`
