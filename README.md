# Marvin Aguilar Tile

Website for Marvin Aguilar (aguilartile.com), residential and commercial tile installer serving Utah and Idaho.

- `index.html`: the whole site (static, no build step)
- `img/`: project photos, web-sized
- `api/contact.js`: Vercel function that receives the "Request an Estimate" form and emails it, with up to 4 project photos (resized in the browser) attached

## Form delivery (Vercel environment variables)

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key, to email each lead |
| `CONTACT_TO_EMAIL` | Where leads are emailed (comma-separated for several). Default: mayantile.ut@gmail.com |
| `CONTACT_FROM_EMAIL` | Optional sender. Default: `Aguilar Tile Website <leads@aguilartile.com>` (aguilartile.com must be verified in Resend) |
| `FORM_WEBHOOK_URL` | Optional: POST each lead as JSON to a webhook (e.g. a GoHighLevel inbound webhook) |

With none set, leads are only written to the Vercel function logs.
