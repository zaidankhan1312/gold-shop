// ============================================================
// utils/whatsapp.js  — WhatsApp message generation
// (Uses wa.me deep links — no API key needed.
//  For true server-side sending, integrate Twilio or Meta WABA)
// ============================================================

// Format phone number to international format for wa.me
export const formatWhatsAppNumber = (phone) => {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  // If starts with 0, replace with 92 (Pakistan code)
  if (digits.startsWith('0')) return '92' + digits.slice(1);
  // If already has country code
  if (digits.startsWith('92')) return digits;
  return '92' + digits;
};

// Generate WhatsApp deep link
export const generateWhatsAppLink = (phone, message) => {
  const number = formatWhatsAppNumber(phone);
  const encodedMsg = encodeURIComponent(message);
  return `https://wa.me/${number}?text=${encodedMsg}`;
};

// Pre-built message templates
export const whatsAppTemplates = {
  orderApproved: (customerName, orderDetails) =>
    `🌟 *GoldChain - Order Approved*\n\nDear ${customerName},\n\nYour order has been *approved*!\n\n📋 *Order Details:*\n• Type: ${orderDetails.orderType.toUpperCase()}\n• Metal: ${orderDetails.metalType} (${orderDetails.carat})\n• Quantity: ${orderDetails.quantity} ${orderDetails.unit}\n• Price/Tola: PKR ${orderDetails.finalPricePerTolaPKR.toLocaleString()}\n• *Total: PKR ${orderDetails.totalAmount.toLocaleString()}*\n\n⚠️ *Note:* Final price is confirmed at payment time. Please visit us or send payment promptly.\n\nThank you! 🙏`,

  orderRejected: (customerName, reason) =>
    `❌ *GoldChain - Order Update*\n\nDear ${customerName},\n\nWe regret to inform you that your order has been *rejected*.\n\nReason: ${reason || 'Please contact the shop for details.'}\n\nFeel free to reach out for more information. Thank you!`,

  orderCompleted: (customerName, receiptNumber, totalAmount) =>
    `✅ *GoldChain - Transaction Complete*\n\nDear ${customerName},\n\nYour transaction has been *completed successfully*!\n\n🧾 Receipt No: ${receiptNumber}\n💰 Total: PKR ${totalAmount.toLocaleString()}\n\nThank you for choosing GoldChain! 🌟`,

  accountApproved: (customerName, shopName) =>
    `🎉 *GoldChain - Account Approved*\n\nDear ${customerName},\n\nYour account has been approved by *${shopName}*!\n\nYou can now:\n✅ View live gold prices\n✅ Place buy/sell orders\n✅ Contact shops directly\n\nWelcome to GoldChain! 🌟`,

  newOrderNotification: (shopName, customerName, orderType, quantity, unit, metalType, totalAmount) =>
    `🔔 *New Order - ${shopName}*\n\nA new order has arrived!\n\n👤 Customer: ${customerName}\n📋 Type: ${orderType.toUpperCase()}\n⚖️ Qty: ${quantity} ${unit} ${metalType}\n💰 Total: PKR ${totalAmount.toLocaleString()}\n\nPlease review and approve.`,

  priceLockWarning: (customerName, expiryTime) =>
    `⏰ *GoldChain - Price Lock Expiring*\n\nDear ${customerName},\n\nYour price lock expires at *${expiryTime}*.\n\nIf payment is not received, the current market price will apply at time of visit.\n\nPlease complete payment promptly. Thank you!`,
};

// For actual WhatsApp Business API (Twilio), uncomment and configure:
// import twilio from 'twilio';
// const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
// export const sendWhatsAppMessage = async (to, message) => {
//   return twilioClient.messages.create({
//     body: message,
//     from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
//     to: `whatsapp:+${formatWhatsAppNumber(to)}`,
//   });
// };