// Supabase Edge Function: notify-telegram
// Secrets in Supabase Dashboard -> Edge Functions -> Secrets:
//   TELEGRAM_BOT_TOKEN
//   TELEGRAM_CHAT_ID
//   RESEND_API_KEY

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ARSHAD_EMAIL = 'mohamedarshad1507@gmail.com'

async function sendTelegram(botToken: string, chatId: string, text: string) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  })
  return res.json()
}

async function sendEmail(
  resendKey: string | undefined,
  to: string,
  subject: string,
  text: string,
) {
  if (!resendKey || !to) return null
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Sorry Pragya <onboarding@resend.dev>',
      to: [to],
      subject,
      text,
    }),
  })
  return res.json()
}

async function getPragyaEmail(): Promise<string | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return null

  const res = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.pragya&select=email`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    },
  )
  if (!res.ok) return null
  const rows = (await res.json()) as Array<{ email?: string | null }>
  return rows[0]?.email ?? null
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim()
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')?.trim()
  const resendKey = Deno.env.get('RESEND_API_KEY')?.trim()

  if (!botToken || !chatId) {
    return new Response(
      JSON.stringify({ error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID secret' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }

  try {
    const payload = await req.json()

    // 1. Pragya entered her email on login
    if (payload?.event === 'email' && payload?.userId === 'pragya' && payload?.email) {
      const msg = `📧 Pragya entered her email: ${payload.email}`
      const [tg, em] = await Promise.all([
        sendTelegram(botToken, chatId, msg),
        sendEmail(resendKey, ARSHAD_EMAIL, 'Pragya entered her email', msg),
      ])
      return new Response(JSON.stringify({ ok: true, tg, em }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 2. Pragya opened the site
    if (payload?.event === 'opened' && payload?.userId === 'pragya') {
      const tg = await sendTelegram(botToken, chatId, '👀 Pragya just opened Sorry Pragya!')
      return new Response(JSON.stringify(tg), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 3. Database Webhook on messages INSERT
    if (payload?.record?.sender_id === 'pragya') {
      const body = payload.record.body ?? ''
      const [tg, em] = await Promise.all([
        sendTelegram(botToken, chatId, `💬 Pragya: ${body}`),
        sendEmail(resendKey, ARSHAD_EMAIL, 'New message from Pragya', `Pragya: ${body}`),
      ])
      return new Response(JSON.stringify({ ok: true, tg, em }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (payload?.record?.sender_id === 'arshad') {
      const body = payload.record.body ?? ''
      const pragyaEmail = await getPragyaEmail()
      const em = pragyaEmail
        ? await sendEmail(resendKey, pragyaEmail, 'New message from Arshad', `Arshad: ${body}`)
        : null
      return new Response(JSON.stringify({ ok: true, em }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ skipped: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
