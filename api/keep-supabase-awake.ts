import { handleSchedule } from '@vercel/schedules';

// Free Supabase projects are paused after 7 days without activity. This private
// function runs on a daily schedule (see vercel.json) and makes one tiny query
// through the REST API so the project always counts as active.
export const POST = handleSchedule(async (metadata) => {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set for this environment');
  }

  // RLS hides every row from the anon role, but Postgres still runs the query.
  const response = await fetch(`${url}/rest/v1/categories?select=id&limit=1`, {
    headers: { apikey: key },
  });
  if (!response.ok) {
    throw new Error(`Supabase ping failed: ${response.status} ${await response.text()}`);
  }

  console.log(`${metadata.name} ok (${response.status}) for ${metadata.scheduledAt.toISOString()}`);
});
