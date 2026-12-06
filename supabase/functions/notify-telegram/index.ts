// Supabase Edge Function: notify-telegram
// Set secrets in Supabase Dashboard -> Edge Functions -> Secrets:
//   TELEGRAM_BOT_TOKEN
//   TELEGRAM_CHAT_ID

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim()
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')?.trim()

  if (!botToken || !chatId) {
    return new Response(
      JSON.stringify({ error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID secret' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }

  try {
    const payload = await req.json()
    let text = ''

    // 1. Triggered by Database Webhook on messages INSERT
    if (payload?.record?.sender_id === 'pragya') {
      text = `💬 Pragya: ${payload.record.body}`
    }
    // 2. Triggered when Pragya opens the site
    else if (payload?.event === 'opened' && payload?.userId === 'pragya') {
      text = '👀 Pragya just opened Sorry Pragya!'
    } else {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    })

    const data = await res.json()

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
