# ADRaz

3D rail marketplace / dropshipping store.

## Live setup
1. Create NEW Supabase project named `adraz` (do not use old projects).
2. Run `supabase/schema.sql` in that new project.
3. Create NEW GitHub repo `adraz`, push this folder.
4. Import repo in Vercel, framework Next.js.
5. Vercel env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_WHATSAPP_NUMBER.
6. Deploy.
