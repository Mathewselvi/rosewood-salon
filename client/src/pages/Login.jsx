import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../services/apiService";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // page user tried to open before login (sent by ProtectedRoute / booking form)
  const from = location.state?.from || "/";

  useEffect(() => {
    document.title = "Login | Rosewood Beauty Studio";
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError("Please enter email and password");
      return;
    }
    setLoading(true);
    try {
      const users = await loginUser(form.email.trim().toLowerCase(), form.password);
      const found = users[0]; // empty list = wrong email or password
      if (!found) {
        setError("Wrong email or password");
        return;
      }
      login(found);
      navigate(found.role === "admin" && from === "/" ? "/admin" : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-sm-10 col-md-6 col-lg-4">
          <div className="card auth-card p-4">
            <h1 className="h3 fw-bold mb-1">Welcome back</h1>
            <p className="small text-body-secondary">Login to book and manage your appointments.</p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="email" className="form-label small fw-semibold">Email</label>
                <input id="email" type="email" name="email" className="form-control" value={form.email} onChange={handleChange} />
              </div>
              <div className="mb-3">
                <label htmlFor="password" className="form-label small fw-semibold">Password</label>
                <input id="password" type="password" name="password" className="form-control" value={form.password} onChange={handleChange} />
              </div>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <button className="btn btn-rose w-100" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <p className="small text-center mt-3 mb-0">
              New here? <Link to="/register" state={{ from }}>Create an account</Link>
            </p>
          </div>

          <div className="small text-body-secondary mt-3 text-center">
            Demo: user@test.com / user123 · admin@rosewood.com / admin123
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
