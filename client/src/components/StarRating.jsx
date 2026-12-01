// Shows stars; if onChange is passed it becomes clickable (used in review form)
const StarRating = ({ value, onChange, size = "1rem" }) => {
  const stars = [1, 2, 3, 4, 5];

  return (
    <span className="star-rating" style={{ fontSize: size }}>
      {stars.map((star) => (
        <span
          key={star}
          className={star <= Math.round(value) ? "star filled" : "star"}
          onClick={onChange ? () => onChange(star) : undefined}
          style={{ cursor: onChange ? "pointer" : "default" }}
          role={onChange ? "button" : undefined}
          aria-label={onChange ? `${star} star` : undefined}
        >
          ★
        </span>
      ))}
    </span>
  );
};

export default StarRating;
