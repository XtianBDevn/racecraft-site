# Racecraft Trainer for HYROX: landing site

Astro site for racecraft (landing page, newsletter sign-up, thanks page) with a
Vercel serverless route that adds sign-ups to Kit (ConvertKit).

Made by Bon Air Media LLC. Racecraft is an independent training app, not affiliated with HYROX.

## Run locally
    npm install
    cp .env.example .env   # add KIT_API_KEY and KIT_FORM_ID
    npm run dev

## Environment variables (Vercel > Project > Settings > Environment Variables)
- `KIT_API_KEY`: Kit v4 API key (Kit > Settings > Developer)
- `KIT_FORM_ID`: numeric ID of the Kit form sign-ups join (in the form's URL)
- `KIT_TAG_ID`: optional tag applied to every sign-up

Optional: create a Kit custom field with the key `division` (and `source`) to store the division picked on the form.
