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

Admin login:

- Admin page: `admin-login.html`
- Email: `maaanusiyasportscomplex007@gmail.com`
- Password: Set this privately in Supabase before sharing with the client.

Live data flow:

- Admission form data saves to `admissions`.
- Cricket booking data saves to `cricket_bookings`.
- Contact form data saves to `contact_messages`.
- Admin news saves to `news_updates`.
- `admin.html` reads live data from Supabase only after admin login.

If you ever create a fresh Supabase project, replace `ADMIN_PASSWORD_HERE` inside `supabase-schema.sql`, then run it once in the SQL Editor. It creates the tables, RLS policies, and the admin auth user. Then update `supabase-config.js` with that new project's URL and public publishable key.

Important: Do not put the `service_role` key in frontend code.

For production security, change the default admin password after first login.
