import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchServices } from "../redux/serviceSlice";
import FilterPanel from "../components/FilterPanel";
import ServiceCard from "../components/ServiceCard";
import Loader from "../components/Loader";
import useDebounce from "../hooks/useDebounce";
import useLocalStorage from "../hooks/useLocalStorage";

const defaultFilters = {
  search: "",
  category: "All",
  maxPrice: 15000,
  duration: "any",
  sort: "popular",
  wishOnly: false,
};

const Services = () => {
  const dispatch = useDispatch();
  const { list, loading, error } = useSelector((state) => state.services);
  const [searchParams] = useSearchParams();

  // category can come from the URL, e.g. /services?category=Hair
  const [filters, setFilters] = useState({
    ...defaultFilters,
    category: searchParams.get("category") || "All",
  });
  const [wishlist, setWishlist] = useLocalStorage("rw_wishlist", []);
  const searchRef = useRef(null);
  const debouncedSearch = useDebounce(filters.search);

  useEffect(() => {
    document.title = "Services | Rosewood Beauty Studio";
    dispatch(fetchServices());
    searchRef.current?.focus(); // useRef: focus search box on page load
  }, [dispatch]);

  // keep the category in sync with the URL: category links set it, and the
  // plain "Services" link (no ?category in the URL) goes back to "All"
  useEffect(() => {
    const cat = searchParams.get("category");
    setFilters((prev) => ({ ...prev, category: cat || "All" }));
  }, [searchParams]);

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => setFilters(defaultFilters);

  // useCallback: same function reference so memo(ServiceCard) doesn't re-render
  const toggleWish = useCallback(
    (id) => {
      setWishlist((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]));
    },
    [setWishlist]
  );

  // useMemo: filter + sort only when data or filters change
  const filtered = useMemo(() => {
    const text = debouncedSearch.trim().toLowerCase();

    let result = list.filter((s) => {
      const matchText =
        s.name.toLowerCase().includes(text) ||
        s.description.toLowerCase().includes(text) ||
        s.category.toLowerCase().includes(text);
      const matchCategory = filters.category === "All" || s.category === filters.category;
      const matchPrice = s.price <= Number(filters.maxPrice);
      const matchDuration =
        filters.duration === "any" ||
        (filters.duration === "long" ? s.duration > 60 : s.duration <= Number(filters.duration));
      const matchWish = !filters.wishOnly || wishlist.includes(s.id);
      return matchText && matchCategory && matchPrice && matchDuration && matchWish;
    });

    result = [...result].sort((a, b) => {
      if (filters.sort === "low") return a.price - b.price;
      if (filters.sort === "high") return b.price - a.price;
      if (filters.sort === "short") return a.duration - b.duration;
      return b.rating - a.rating;
    });

    return result;
  }, [list, debouncedSearch, filters, wishlist]);

  return (
    <div className="container py-4">
      <h1 className="h2 fw-bold mb-1">Our services</h1>
      <p className="text-body-secondary">Prices include GST. Time shown is the usual chair time.</p>

      <FilterPanel filters={filters} onChange={handleFilterChange} onReset={resetFilters} searchRef={searchRef} />

      {loading && <Loader text="Loading services..." />}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && !error && (
        <p className="small text-body-secondary">
          Showing {filtered.length} of {list.length} services
        </p>
      )}

      {!loading && filtered.length === 0 && !error && (
        <div className="text-center py-5">
          <p className="mb-2">No services match your filters.</p>
          <button className="btn btn-outline-secondary btn-sm" onClick={resetFilters}>
            Clear filters
          </button>
        </div>
      )}

      <div className="row g-4">
        {filtered.map((service) => (
          <div className="col-sm-6 col-lg-4 col-xl-3" key={service.id}>
            <ServiceCard
              service={service}
              isWished={wishlist.includes(service.id)}
              onToggleWish={toggleWish}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default Services;
