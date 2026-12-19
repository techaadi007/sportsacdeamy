# Supabase Setup

Supabase project is already created and connected.

Project name: `acdeamy-website`  
Project ref: `oyskbksqizgfpmuzkpxf`  
Project URL: `https://oyskbksqizgfpmuzkpxf.supabase.co`

The website uses `supabase-config.js` with the project's public publishable key:

```js
url: "https://oyskbksqizgfpmuzkpxf.supabase.co",
  anonKey: "sb_publishable_YkCfynsP-wd4G3cphtZD-g_6nDPds7x"
```

Tables created:

- `admissions`
- `cricket_bookings`
- `contact_messages`
- `news_updates`
- `website_photos`

Admission photos use the private `admission-photos` Storage bucket. The public form accepts JPG, PNG, and WebP files up to 5 MB; only the admin can view them. The database stores each photo's Storage path in `admissions.photo_name`.

Admin login:

- Admin page: `admin-login.html`
- Email: `maaanusiyasportscomplex007@gmail.com`
- Password: Set or reset this privately in Supabase Auth. Do not store it in project files.

The admin dashboard's **Website Photos** section manages the academy logo, four sports-card photos, and all twenty gallery photos. Replacements are stored in the public `website-photos` bucket (JPG, PNG, or WebP up to 5 MB); the database keeps the current image URL and Storage path. The separate `admission-photos` bucket stays private because admission photos contain personal information.

Live data flow:

- Admission form data saves to `admissions`.
- Cricket booking data saves to `cricket_bookings`.
- Contact form data saves to `contact_messages`.
- Admin news saves to `news_updates`.
- Public gallery and sports-card photos load from `website_photos`, with local image files as fallbacks.
- Only the configured admin Auth email can replace website photo records or upload/delete objects from `website-photos`.
- `admin.html` reads live data from Supabase only after admin login.

For a fresh Supabase project, run `supabase-schema.sql`, then `supabase-backend-hardening.sql`, then `supabase-photo-management.sql` in the SQL Editor. The hardening script creates the private admission-photo bucket and limits public booking reads to slot availability only. The photo-management script creates a public read-only photo library and seeds the website's existing photo slots. Create the admin account through **Authentication → Users** in the Supabase Dashboard; do not insert users directly into `auth.users`. Set the password privately there. Then update `supabase-config.js` with the new project's URL and public publishable key.

Important: Do not put the `service_role` key in frontend code.

The live project `oyskbksqizgfpmuzkpxf` already has the hardening script applied. Keep admin credentials in Supabase Auth, never in project files.

Security Advisor currently reports leaked-password protection as disabled. Enable it in the Supabase Dashboard's Auth settings when the project plan supports it; this setting is not controlled by the database scripts. See [Supabase password security](https://supabase.com/docs/guides/auth/password-security).

