// delete-account: lets a signed-in user permanently delete their own account (GDPR Art. 17).
//
// The browser calls this with the user's session token (supabase.functions.invoke adds it).
// Deleting an auth user needs the service role key, which Supabase provides to Edge Functions as
// the SUPABASE_SERVICE_ROLE_KEY secret. It must never be put in the repo or in client code.
//
// Deploy:  supabase functions deploy delete-account --project-ref lqpqxlvyxlhqbtdqoqgd
// Then set accountDeletionEnabled: true in site-config.js and update the Privacy Policy.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const ALLOWED_ORIGINS = new Set([
  'https://invitebro.it',
  'https://www.invitebro.it',
  'https://invitebroeu.netlify.app',
]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://invitebro.it',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers });

  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) return Response.json({ error: 'Not signed in' }, { status: 401, headers });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Identify the caller from their own token; never trust a user id sent in the body.
  const { data: { user }, error: userError } = await admin.auth.getUser(jwt);
  if (userError || !user) return Response.json({ error: 'Not signed in' }, { status: 401, headers });

  // The site currently stores no per-user rows in public tables. If tables with user content are
  // added later, delete or anonymise the user's rows here, before deleting the auth user, and
  // describe that in the Privacy Policy.

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) return Response.json({ error: 'Deletion failed' }, { status: 500, headers });

  return Response.json({ deleted: true }, { headers });
});
