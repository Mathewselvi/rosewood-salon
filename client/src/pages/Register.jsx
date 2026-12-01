import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getUserByEmail, registerUser } from "../services/apiService";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  useEffect(() => {
    document.title = "Register | Rosewood Beauty Studio";
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  const validate = () => {
    const err = {};
    if (form.name.trim().length < 3) err.name = "Name must be at least 3 letters";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Enter a valid email";
    if (!/^[6-9]\d{9}$/.test(form.phone)) err.phone = "Enter a valid 10-digit mobile number";
    if (form.password.length < 6) err.password = "Password must be at least 6 characters";
    if (form.confirm !== form.password) err.confirm = "Passwords do not match";
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const email = form.email.trim().toLowerCase();
      const existing = await getUserByEmail(email);
      if (existing.length > 0) {
        setErrors({ email: "This email is already registered" });
        return;
      }
      const newUser = await registerUser({
        name: form.name.trim(),
        email,
        phone: form.phone,
        password: form.password,
        role: "user",
      });
      login(newUser);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // small helper to avoid repeating the same input markup
  // autoComplete tells the browser what each box is, so it saves the EMAIL (not the phone) as the login name
  const field = (name, label, type = "text", autoComplete = "off") => (
    <div className="mb-3">
      <label htmlFor={name} className="form-label small fw-semibold">{label}</label>
      <input
        id={name}
        type={type}
        name={name}
        autoComplete={autoComplete}
        className={`form-control ${errors[name] ? "is-invalid" : ""}`}
        value={form[name]}
        onChange={handleChange}
      />
      <div className="invalid-feedback">{errors[name]}</div>
    </div>
  );

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-sm-10 col-md-6 col-lg-5">
          <div className="card auth-card p-4">
            <h1 className="h3 fw-bold mb-1">Create account</h1>
            <p className="small text-body-secondary">It takes less than a minute.</p>

            <form onSubmit={handleSubmit} noValidate>
              {field("name", "Full name", "text", "name")}
              {field("email", "Email", "email", "username")}
              {field("phone", "Mobile number", "tel", "tel")}
              <div className="row g-2">
                <div className="col-sm-6">{field("password", "Password", "password", "new-password")}</div>
                <div className="col-sm-6">{field("confirm", "Confirm password", "password", "new-password")}</div>
              </div>

              {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}

              <button className="btn btn-rose w-100" disabled={loading}>
                {loading ? "Creating..." : "Register"}
              </button>
            </form>

            <p className="small text-center mt-3 mb-0">
              Already have an account? <Link to="/login" state={{ from }}>Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
