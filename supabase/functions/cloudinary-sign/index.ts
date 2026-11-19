// Supabase Edge Function: returns a Cloudinary upload signature, but only to
// a signed-in admin (checked with public.is_admin() using the caller's JWT).
// The Cloudinary API secret lives only in this function's secrets.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

async function sha1Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  const authHeader = req.headers.get('Authorization') ?? ''
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })

  const { data: isAdmin, error } = await supabase.rpc('is_admin')
  if (error || isAdmin !== true) return json({ error: 'Forbidden' }, 403)

  const apiKey = Deno.env.get('CLOUDINARY_API_KEY')
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET')
  const preset = Deno.env.get('CLOUDINARY_UPLOAD_PRESET')
  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME')
  if (!apiKey || !apiSecret || !preset || !cloudName) return json({ error: 'Not configured' }, 500)

  const timestamp = Math.floor(Date.now() / 1000)
  // Params must be sorted alphabetically for Cloudinary's signature.
  const signature = await sha1Hex(`timestamp=${timestamp}&upload_preset=${preset}${apiSecret}`)

  return json({ signature, timestamp, apiKey, uploadPreset: preset, cloudName })
})
