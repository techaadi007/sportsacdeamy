# Supabase Setup

Supabase project is already created and connected.

Project name: `acdeamy-website`  
Project ref: `oyskbksqizgfpmuzkpxf`  
Project URL: `https://oyskbksqizgfpmuzkpxf.supabase.co`

The website uses `supabase-config.js`:

```js
url: "https://oyskbksqizgfpmuzkpxf.supabase.co",
anonKey: "sb_publishable_YkCfynsP-wd4G3cphtZD-g_6nDPds7x"
```

Tables created:

- `admissions`
- `cricket_bookings`
- `contact_messages`
- `news_updates`

Live data flow:

- Admission form data saves to `admissions`.
- Cricket booking data saves to `cricket_bookings`.
- Contact form data saves to `contact_messages`.
- Admin news saves to `news_updates`.
- `admin.html` reads live data from Supabase.

If you ever create a fresh Supabase project, run `supabase-schema.sql` once in the SQL Editor and then update `supabase-config.js` with that new project's URL and public publishable key.

Important: Do not put the `service_role` key in frontend code.

For production security, add Supabase Auth login for `admin.html` and replace the demo public admin read policies with authenticated admin-only policies.
