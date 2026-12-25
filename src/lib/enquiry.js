import { WHATSAPP_NUMBER } from './site.js';

// Returns "+91 98765 43210", or null if this is not an Indian mobile number.
export function formatIndianMobile(value) {
  const compact = value.replace(/[\s().-]/g, '');
  const match = compact.match(/^(?:\+91|0091|91|0)?([6-9]\d{9})$/);
  return match ? `+91 ${match[1].slice(0, 5)} ${match[1].slice(5)}` : null;
}

// The visitor's own WhatsApp sends the enquiry, so nothing is stored here.
export function enquiryLink(answers) {
  const lines = ["Hi DesignMelt, I'd like to book a call."];
  answers.forEach(([label, value]) => { if (value) lines.push(`${label}: ${value}`); });
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
