## CustomerLabs Segment App

Simple React + Vite + TypeScript application implementing the segment creation flow.

### Features
- Save segment modal with name input
- Dynamic schema dropdowns with unique selections
- "+ Add new schema" appends a new dropdown inside the blue box
- Unselected options reset after adding
- Sends payload to a webhook URL:

```json
{
  "segment_name": "last_10_days_blog_visits",
  "schema": [
    { "first_name": "First Name" },
    { "last_name": "Last Name" }
  ]
}
```

### Tech
- Vite + React + TypeScript
- Tailwind via CDN (no CSS files, no inline styles)

### Setup
1. Install deps:
   ```bash
   npm install
   ```
2. Create a `.env` file in the project root and set your webhook URL from `https://webhook.site/`:
   ```env
   VITE_WEBHOOK_URL=https://webhook.site/your-unique-id
   ```
3. Start dev server:
   ```bash
   npm run dev
   ```

### Build
```bash
npm run build && npm run preview
```

### Notes
- Followed React composition and state lifting per Thinking in React.
- All styling uses Tailwind classes; no `.css` files were added.


