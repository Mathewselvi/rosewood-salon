import { useEffect } from "react";
import { Link } from "react-router-dom";

const NotFound = () => {
  useEffect(() => {
    document.title = "Page not found | Rosewood Beauty Studio";
  }, []);

  return (
    <div className="container py-5 text-center">
      <h1 className="display-1 fw-bold text-rose">404</h1>
      <p className="lead">This page doesn't exist.</p>
      <Link to="/" className="btn btn-rose">Go home</Link>
    </div>
  );
};

export default NotFound;
