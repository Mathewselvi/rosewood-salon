import { formatTime } from "../utils/helpers";

// Shows time slot buttons. Booked or past slots are disabled.
const TimeSlots = ({ slots, selected, onSelect, isBooked, isPast }) => {
  if (slots.length === 0) {
    return <p className="small text-body-secondary">No slots for this service today.</p>;
  }

  return (
    <div className="slot-grid">
      {slots.map((slot) => {
        const booked = isBooked(slot);
        const past = isPast(slot);
        const disabled = booked || past;
        return (
          <button
            type="button"
            key={slot}
            className={`slot-btn ${selected === slot ? "active" : ""} ${booked ? "booked" : ""}`}
            disabled={disabled}
            onClick={() => onSelect(slot)}
            title={booked ? "Already booked" : past ? "Time has passed" : "Available"}
          >
            {formatTime(slot)}
          </button>
        );
      })}
    </div>
  );
};

export default TimeSlots;
