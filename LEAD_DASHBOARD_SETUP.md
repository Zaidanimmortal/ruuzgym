# RuuzGym Lead Dashboard Setup

This implementation uses **Supabase** as the small secure backend for the static GitHub Pages website.

The public website sends anonymous intent events. The dashboard requires a Supabase Auth login before it can read those events. The website must use only the Supabase publishable/anon key. Never place a `service_role` key in browser code.

## What the first version tracks

- Page visits and anonymous unique visitors
- Product detail views
- Product-card clicks
- Product image opens
- Category selections
- WhatsApp clicks
- Guided advisor starts
- Guided advisor completions
- Product/category interest and referrer/UTM source

It does **not** automatically read private WhatsApp conversations. A customer name, phone number or budget should only be collected later through an explicit quote form or CRM workflow.

## 1. Create the Supabase project

1. Open [supabase.com](https://supabase.com) and create or open a project.
2. In **Project Settings → Data API**, copy:
   - Project URL
   - Publishable key, or the legacy `anon` public key
3. Keep the `service_role` secret. Do not put it in `supabase-config.js`.

## 2. Create the database table

1. Open **SQL Editor** in Supabase.
2. Open `LEAD_SCHEMA.sql` from this repository.
3. Paste the complete file into the SQL Editor.
4. Run it.
5. Confirm that `public.events` exists under **Table Editor**.

The schema enables Row Level Security. Anonymous visitors can insert limited events, while only signed-in dashboard users can read them.

## 3. Create the dashboard user

1. Open **Authentication → Users**.
2. Choose **Add user → Create new user**.
3. Enter the email and password that should access the dashboard.
4. Use a business email, not a shared public password.
5. Keep email confirmation disabled for this manually created internal account, or confirm the email if Supabase requires it.

The dashboard URL will be:

```text
https://ruuzgym.com/dashboard.html
```

The page itself can be discovered by anyone who knows the URL, but event data remains protected by Supabase Auth and Row Level Security.

## 4. Configure the public website

Edit `supabase-config.js`:

```js
window.RUUZGYM_SUPABASE = {
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  anonKey: 'YOUR_SUPABASE_PUBLISHABLE_ANON_KEY'
};
```

Use the Project URL and publishable/anon key copied from Supabase. This key is designed to be public when RLS policies are correctly configured.

## 5. Deploy the files

These files must be in the same published folder as `index.html`:

```text
index.html
products.js
lead-tracking.js
supabase-config.js
dashboard.html
dashboard.js
LEAD_SCHEMA.sql
LEAD_DASHBOARD_SETUP.md
```

`LEAD_SCHEMA.sql` and the setup guide are documentation and are not loaded by the website. Commit and push the site files to GitHub Pages.

## 6. Test tracking

After deployment:

1. Open the public website in a private browser window.
2. Open a product page.
3. Click a product image.
4. Click a product WhatsApp button.
5. Open the equipment advisor and complete it.
6. Select a product category.
7. Wait a few seconds for the requests to finish.
8. Open Supabase → **Table Editor → events**.
9. Confirm that rows were added.

Then open `/dashboard.html`, sign in and choose **Refresh**.

## 7. Test the dashboard

The dashboard should show:

- Unique visitors
- Product views
- WhatsApp clicks
- Advisor completions
- Most requested products
- Traffic sources
- Recent activity

Use a URL such as this when promoting a campaign:

```text
https://ruuzgym.com/?utm_source=instagram&utm_campaign=exercise_bike
```

The dashboard will group those events under `instagram` as the source.

## 8. Security rules

- Do not publish a Supabase `service_role` key.
- Do not disable Row Level Security.
- Keep the dashboard login private.
- Do not collect customer phone numbers without a clear reason and customer consent.
- Do not store private WhatsApp message contents in the public events table.
- If a quote form is added later, add a separate protected `leads` table with stricter policies.
- Create separate staff accounts instead of sharing the owner password.

## Troubleshooting

### Dashboard says “Add your Supabase URL…”

`supabase-config.js` still contains placeholders, or it is not in the same folder as `dashboard.html`.

### Events do not appear

Check:

1. The URL and publishable key are correct.
2. `LEAD_SCHEMA.sql` ran successfully.
3. The public insert policy exists.
4. The browser console does not show a CORS or 401 error.
5. The site is using the newly deployed `index.html`.

### Dashboard login works but data is empty

Check that the signed-in user is reading from the same Supabase project configured in `supabase-config.js`, and that the selected date range includes the test events.

### Unique visitor count seems low

The first version uses a privacy-conscious browser-generated anonymous visitor ID. Clearing browser storage, private browsing, or using another browser creates another anonymous visitor. It is intended for trend measurement, not identity tracking.
