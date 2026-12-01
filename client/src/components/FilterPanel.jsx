import { CATEGORIES } from "../utils/helpers";

// State lifting: filters live in the parent (Services page), this panel only shows and changes them
const FilterPanel = ({ filters, onChange, onReset, searchRef }) => {
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    onChange(name, type === "checkbox" ? checked : value);
  };

  return (
    <div className="card filter-panel p-3 mb-4">
      <div className="row g-2 align-items-end">
        <div className="col-12 col-lg-3">
          <label htmlFor="search" className="form-label small fw-semibold">Search</label>
          <input
            id="search"
            ref={searchRef}
            name="search"
            className="form-control"
            placeholder="Facial, haircut, bridal..."
            value={filters.search}
            onChange={handleChange}
          />
        </div>

        <div className="col-6 col-lg-2">
          <label htmlFor="category" className="form-label small fw-semibold">Category</label>
          <select id="category" name="category" className="form-select" value={filters.category} onChange={handleChange}>
            <option value="All">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="col-6 col-lg-2">
          <label htmlFor="maxPrice" className="form-label small fw-semibold">
            Max price: ₹{Number(filters.maxPrice).toLocaleString("en-IN")}
          </label>
          <input
            id="maxPrice"
            type="range"
            name="maxPrice"
            className="price-range"
            min="100"
            max="15000"
            step="100"
            value={filters.maxPrice}
            onChange={handleChange}
          />
        </div>

        <div className="col-6 col-lg-2">
          <label htmlFor="duration" className="form-label small fw-semibold">Time needed</label>
          <select id="duration" name="duration" className="form-select" value={filters.duration} onChange={handleChange}>
            <option value="any">Any</option>
            <option value="30">Up to 30 min</option>
            <option value="60">Up to 1 hr</option>
            <option value="long">More than 1 hr</option>
          </select>
        </div>

        <div className="col-6 col-lg-2">
          <label htmlFor="sort" className="form-label small fw-semibold">Sort by</label>
          <select id="sort" name="sort" className="form-select" value={filters.sort} onChange={handleChange}>
            <option value="popular">Top rated</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="short">Quickest first</option>
          </select>
        </div>

        <div className="col-12 col-lg-1 d-grid">
          <button className="btn btn-outline-secondary" onClick={onReset}>Reset</button>
        </div>

        <div className="col-12">
          <div className="form-check form-switch mt-1">
            <input
              className="form-check-input"
              type="checkbox"
              id="wishOnly"
              name="wishOnly"
              checked={filters.wishOnly}
              onChange={handleChange}
            />
            <label className="form-check-label small" htmlFor="wishOnly">Show my wishlist only</label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterPanel;
