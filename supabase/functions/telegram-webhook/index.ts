// Supabase Edge Function: telegram-webhook
// Receives messages sent by Arshad to @pragyaarshad_bot on Telegram
// and inserts them into public.messages as sender_id = 'arshad'.

Deno.serve(async (req: Request) => {
  try {
    const payload = await req.json()
    const message = payload?.message
    const text = message?.text?.trim()
    const fromChatId = String(message?.chat?.id ?? '')
    const allowedChatId = Deno.env.get('TELEGRAM_CHAT_ID')?.trim()

    if (!text || !allowedChatId || fromChatId !== allowedChatId) {
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Missing Supabase env' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/messages`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender_id: 'arshad',
        body: text,
      }),
    })

    return new Response(JSON.stringify({ ok: res.ok }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
