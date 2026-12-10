# Marvin Aguilar Tile

Website for Marvin Aguilar, residential and commercial tile installer serving Utah and Idaho.

- `index.html`: the whole site (static, no build step)
- `img/`: project photos, web-sized
- `api/contact.js`: Vercel function that receives the "Request an Estimate" form

## Form delivery (Vercel environment variables)

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key, to email each lead |
| `CONTACT_TO_EMAIL` | Where leads are emailed (comma-separated for several) |
| `CONTACT_FROM_EMAIL` | Optional sender, e.g. `Marvin Tile <leads@yourdomain.com>` (domain must be verified in Resend) |
| `FORM_WEBHOOK_URL` | Optional: POST each lead as JSON to a webhook (e.g. a GoHighLevel inbound webhook) |

With none set, leads are only written to the Vercel function logs.
