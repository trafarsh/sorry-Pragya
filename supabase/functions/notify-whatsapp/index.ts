// Supabase Edge Function: notify-whatsapp
// Set secrets in Supabase Dashboard -> Edge Functions -> Secrets:
//   WHATSAPP_PHONE (e.g. 919876543210)
//   CALLMEBOT_API_KEY (from CallMeBot)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const phone = Deno.env.get('WHATSAPP_PHONE')
  const apiKey = Deno.env.get('CALLMEBOT_API_KEY')

  if (!phone || !apiKey) {
    return new Response(
      JSON.stringify({ error: 'Missing WHATSAPP_PHONE or CALLMEBOT_API_KEY secret' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }

  try {
    const payload = await req.json()
    let text = ''

    // 1. Triggered by Database Webhook on messages INSERT
    if (payload?.record?.sender_id === 'pragya') {
      text = `Pragya sent a message: ${payload.record.body}`
    }
    // 2. Triggered when Pragya opens the site
    else if (payload?.event === 'opened' && payload?.userId === 'pragya') {
      text = 'Pragya just opened Sorry Pragya!'
    } else {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
      phone,
    )}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`

    const res = await fetch(url)
    return new Response(JSON.stringify({ ok: res.ok }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
