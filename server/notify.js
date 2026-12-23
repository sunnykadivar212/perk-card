export function isEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() || process.env.EMAIL_WEBHOOK_URL?.trim()
  );
}

export function isSmsConfigured() {
  return Boolean(
    process.env.FAST2SMS_API_KEY?.trim() ||
      (process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        process.env.TWILIO_FROM?.trim()) ||
      process.env.OTP_WEBHOOK_URL?.trim()
  );
}

export function isOtpRequired() {
  const flag = String(process.env.REQUIRE_CUSTOMER_OTP || '').trim().toLowerCase();
  if (flag === 'true' || flag === '1') return true;
  if (flag === 'false' || flag === '0') return false;
  return isSmsConfigured();
}

export async function sendPasswordResetEmail({ email, code }) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || 'Repeatly <onboarding@resend.dev>';
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();

  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: 'Repeatly Owner Password Reset Code',
        html: `<p>Your Repeatly password reset code is <strong>${code}</strong>.</p><p>It expires in 15 minutes.</p>`,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Email delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, provider: 'resend' };
  }

  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'password_reset', email, code }),
    });
    if (!res.ok) {
      throw new Error(`Email webhook failed (${res.status})`);
    }
    return { delivered: true, provider: 'webhook' };
  }

  console.log(`[Repeatly Password Reset] Owner ${email} reset code: ${code}`);
  return { delivered: false, provider: 'console' };
}

export async function sendCustomerOtpSms({ phone, code, storeName }) {
  const fast2smsKey = process.env.FAST2SMS_API_KEY?.trim();
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_FROM?.trim();
  const otpWebhookUrl = process.env.OTP_WEBHOOK_URL?.trim();

  if (fast2smsKey) {
    const digits = String(phone).replace(/\D/g, '').slice(-10);
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2smsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message: `Your ${storeName || 'Repeatly'} loyalty verification code is ${code}. Valid for 5 minutes.`,
        language: 'english',
        numbers: digits,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Fast2SMS delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, provider: 'fast2sms' };
  }

  if (twilioSid && twilioToken && twilioFrom) {
    const digits = String(phone).replace(/\D/g, '');
    const toE164 = digits.length === 10 ? `+91${digits}` : `+${digits}`;
    const body = new URLSearchParams({
      To: toE164,
      From: twilioFrom,
      Body: `Your ${storeName || 'Repeatly'} loyalty code is ${code}. Valid for 5 mins.`,
    });
    const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Twilio SMS failed (${res.status}): ${errText}`);
    }
    return { delivered: true, provider: 'twilio' };
  }

  if (otpWebhookUrl) {
    const res = await fetch(otpWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'customer_otp', phone, code, storeName }),
    });
    if (!res.ok) {
      throw new Error(`OTP webhook failed (${res.status})`);
    }
    return { delivered: true, provider: 'webhook' };
  }

  console.log(`[Repeatly Customer OTP] ${phone} (${storeName || 'Store'}): ${code}`);
  return { delivered: false, provider: 'console' };
}
