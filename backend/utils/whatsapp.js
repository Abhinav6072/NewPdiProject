/**
 * Strip non-digits from a phone number for wa.me links.
 */
function sanitizeWhatsAppDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

/**
 * Format a clean, structured WhatsApp booking summary message.
 */
function formatBookingWhatsAppText(booking, brandName = 'PDI 360 points') {
  const dateStr = booking.preferredDate
    ? new Date(booking.preferredDate).toLocaleDateString('en-IN')
    : '';
  const vehicle = [
    booking.vehicle?.brand,
    booking.vehicle?.model,
    booking.vehicle?.variant,
    booking.vehicle?.year ? `(${booking.vehicle.year})` : '',
  ].filter(Boolean).join(' ');

  return [
    `*New Inspection Booking — ${brandName}*`,
    `Booking ID: *${booking.bookingId}*`,
    `Package: ${booking.package} (₹${booking.amount || 0})`,
    `Payment: ${booking.paymentStatus || 'Unpaid'}`,
    ``,
    `*Customer:* ${booking.customer?.name}`,
    `*Phone:* ${booking.customer?.phone}`,
    `*Email:* ${booking.customer?.email}`,
    ``,
    `*Vehicle:* ${vehicle}`,
    `Fuel / Trans: ${booking.vehicle?.fuelType || '-'} / ${booking.vehicle?.transmission || '-'}`,
    booking.vehicle?.registrationNumber ? `Reg No: ${booking.vehicle.registrationNumber}` : null,
    booking.vehicle?.vin ? `VIN: ${booking.vehicle.vin}` : null,
    ``,
    `*Location:* ${booking.location}`,
    booking.dealerInfo ? `*Dealer:* ${booking.dealerInfo}` : null,
    `*Date & Slot:* ${dateStr} | ${booking.preferredTime}`,
    booking.additionalInstructions ? `*Notes:* ${booking.additionalInstructions}` : null,
  ].filter((line) => line !== null).join('\n');
}

/**
 * Build a wa.me deep link for sending a booking directly to a WhatsApp number.
 */
function buildWhatsAppBookingUrl(targetPhone, booking, brandName) {
  const digits = sanitizeWhatsAppDigits(targetPhone);
  const text = encodeURIComponent(formatBookingWhatsAppText(booking, brandName));
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

/**
 * Optionally send an automated WhatsApp message via Meta WhatsApp Cloud API
 * when WHATSAPP_CLOUD_TOKEN and WHATSAPP_PHONE_NUMBER_ID are configured.
 */
async function sendWhatsAppCloudBookingAlert(targetPhone, booking, brandName) {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const toDigits = sanitizeWhatsAppDigits(targetPhone);

  if (!token || !phoneNumberId || !toDigits) {
    return { sent: false, reason: 'WhatsApp Cloud API credentials or target number not configured' };
  }

  try {
    const resp = await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toDigits,
        type: 'text',
        text: { body: formatBookingWhatsAppText(booking, brandName) },
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return { sent: false, reason: data?.error?.message || 'WhatsApp API error' };
    }
    return { sent: true, messageId: data?.messages?.[0]?.id || null };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

module.exports = {
  sanitizeWhatsAppDigits,
  formatBookingWhatsAppText,
  buildWhatsAppBookingUrl,
  sendWhatsAppCloudBookingAlert,
};
