// ---------- Salon settings ----------
export const SALON_NAME = "Rosewood Beauty Studio";
export const WHATSAPP_NUMBER = "919000000000"; // change to the salon's real number (country code + number)
export const OPEN_TIME = "10:00";
export const CLOSE_TIME = "20:00";
export const SLOT_GAP = 30; // minutes between slots

export const CATEGORIES = ["Hair", "Skin", "Makeup", "Nails", "Threading & Waxing", "Spa"];
export const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

// coupon codes (code -> percent off)
export const COUPONS = {
  GLOW10: 10,
  FIRST20: 20,
  BRIDE15: 15,
};

// ---------- Formatting ----------
export const formatPrice = (amount) => "₹" + Number(amount).toLocaleString("en-IN");

export const formatDate = (dateStr) =>
  new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatDuration = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
};

// "14:30" -> "2:30 PM"
export const formatTime = (time) => {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
};

// today's date as yyyy-mm-dd (local time, used for min on date input)
export const todayStr = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

// ---------- Time slot logic ----------
export const timeToMinutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const minutesToTime = (mins) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

// all start times where the service can finish before closing
export const generateSlots = (duration) => {
  const slots = [];
  const start = timeToMinutes(OPEN_TIME);
  const end = timeToMinutes(CLOSE_TIME);
  for (let t = start; t + duration <= end; t += SLOT_GAP) {
    slots.push(minutesToTime(t));
  }
  return slots;
};

// clash check: does this slot overlap any active booking of the same stylist?
// two time ranges overlap when startA < endB AND startB < endA
export const isSlotBooked = (bookings, time, duration) => {
  const start = timeToMinutes(time);
  const end = start + duration;
  return bookings
    .filter((b) => b.status !== "Cancelled")
    .some((b) => {
      const bStart = timeToMinutes(b.time);
      const bEnd = bStart + Number(b.duration);
      return start < bEnd && bStart < end;
    });
};

// slots earlier than the current time can't be booked for today
export const isPastSlot = (date, time) => {
  if (date !== todayStr()) return false;
  const now = new Date();
  return timeToMinutes(time) <= now.getHours() * 60 + now.getMinutes();
};

// ---------- Coupon ----------
export const getDiscount = (code, price) => {
  const percent = COUPONS[code.trim().toUpperCase()];
  return percent ? Math.round((price * percent) / 100) : 0;
};

// ---------- Status colours (Bootstrap classes) ----------
export const statusClass = (status) => {
  switch (status) {
    case "Confirmed":
      return "bg-success";
    case "Pending":
      return "bg-warning text-dark";
    case "Completed":
      return "bg-primary";
    case "Cancelled":
      return "bg-secondary";
    default:
      return "bg-light text-dark";
  }
};

// ---------- WhatsApp ----------
export const whatsappLink = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
