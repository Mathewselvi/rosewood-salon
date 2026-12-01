import { memo } from "react";
import { Link } from "react-router-dom";
import styles from "./ServiceCard.module.css";
import StarRating from "./StarRating";
import { formatPrice, formatDuration } from "../utils/helpers";

// memo + useCallback in parent: card re-renders only when its own props change
const ServiceCard = ({ service, isWished, onToggleWish }) => {
  return (
    <article className={styles.card}>
      <div className={styles.photo}>
        <img src={service.image} alt={service.name} className={styles.image} loading="lazy" />
        {!service.available && <span className={styles.unavailable}>Not available</span>}
      </div>

      <div className={styles.body}>
        <p className={styles.meta}>
          {service.category} · {formatDuration(service.duration)}
        </p>
        <h3 className={styles.name}>{service.name}</h3>
        <div className={styles.rating}>
          <StarRating value={service.rating} /> {service.rating}
        </div>
        <p className={styles.desc}>{service.description}</p>

        <div className={styles.footer}>
          <span className={styles.price}>{formatPrice(service.price)}</span>
          <button
            type="button"
            className={`${styles.save} ${isWished ? styles.saved : ""}`}
            onClick={() => onToggleWish(service.id)}
            aria-pressed={isWished}
            title={isWished ? "Remove from wishlist" : "Add to wishlist"}
          >
            {isWished ? "Saved" : "Save"}
          </button>
          <Link to={`/services/${service.id}`} className="btn btn-sm btn-main">
            {service.available ? "Book" : "View"}
          </Link>
        </div>
      </div>
    </article>
  );
};

export default memo(ServiceCard);
