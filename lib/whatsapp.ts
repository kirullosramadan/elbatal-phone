export function formatEgyptWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `2${digits}`;
  return `20${digits}`;
}

export async function sendWhatsAppMessage(toPhone: string, message: string) {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();

  if (!phoneNumberId || !accessToken) {
    return { ok: false, skipped: true, reason: "Missing WhatsApp credentials" };
  }

  const recipient = formatEgyptWhatsAppNumber(toPhone);
  if (!recipient) {
    return { ok: false, skipped: true, reason: "Invalid recipient phone" };
  }

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: { body: message },
      }),
    }
  );

  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}
