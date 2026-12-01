export function cleanPhoneDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

export function buildBookingWhatsAppLink(targetPhone, booking, brandName = 'PDI 360 points') {
  const digits = cleanPhoneDigits(targetPhone);
  const dateStr = booking?.preferredDate
    ? new Date(booking.preferredDate).toLocaleDateString('en-IN')
    : '';
  const vehicle = [
    booking?.vehicle?.brand,
    booking?.vehicle?.model,
    booking?.vehicle?.variant,
    booking?.vehicle?.year ? `(${booking.vehicle.year})` : '',
  ].filter(Boolean).join(' ');

  const text = [
    `*New Inspection Booking — ${brandName}*`,
    `Booking ID: *${booking?.bookingId}*`,
    `Package: ${booking?.package} (₹${booking?.amount || 0})`,
    `Payment: ${booking?.paymentStatus || 'Unpaid'}`,
    '',
    `*Customer:* ${booking?.customer?.name || ''}`,
    `*Phone:* ${booking?.customer?.phone || ''}`,
    `*Email:* ${booking?.customer?.email || ''}`,
    '',
    `*Vehicle:* ${vehicle}`,
    `Fuel / Trans: ${booking?.vehicle?.fuelType || '-'} / ${booking?.vehicle?.transmission || '-'}`,
    booking?.vehicle?.registrationNumber ? `Reg No: ${booking.vehicle.registrationNumber}` : null,
    booking?.vehicle?.vin ? `VIN: ${booking.vehicle.vin}` : null,
    '',
    `*Location:* ${booking?.location || ''}`,
    booking?.dealerInfo ? `*Dealer:* ${booking.dealerInfo}` : null,
    `*Date & Slot:* ${dateStr} | ${booking?.preferredTime || ''}`,
    booking?.additionalInstructions ? `*Notes:* ${booking.additionalInstructions}` : null,
  ].filter((l) => l !== null).join('\n');

  const encoded = encodeURIComponent(text);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildQuickWhatsAppChatLink(targetPhone, brandName = 'PDI 360 points', customText = '') {
  const digits = cleanPhoneDigits(targetPhone);
  const msg = customText || `Hello ${brandName}, I would like to book a vehicle inspection.`;
  const encoded = encodeURIComponent(msg);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
