import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../api/client";
import { Spinner } from "../../components/Spinner";

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    department: "",
    role: "student",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/app/dashboard"} replace />;
  }

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        department: form.department.trim() || null,
        role: form.role,
        password: form.password,
      });
      toast.success("Account created", "Welcome to Campus Lost & Found.");
      navigate("/app/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to create your account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">Create your account</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Join your campus lost &amp; found community in under a minute.
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="full_name" className="label">Full name</label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="full_name"
                required
                minLength={2}
                value={form.full_name}
                onChange={update("full_name")}
                placeholder="Your full name"
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="label">College email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={update("email")}
                placeholder="you@campus.edu"
                className="input pl-10"
              />
            </div>
            <p className="help">Use the email address associated with your campus account.</p>
          </div>

          <div>
            <label htmlFor="department" className="label">Department <span className="font-normal text-slate-400">(optional)</span></label>
            <input
              id="department"
              value={form.department}
              onChange={update("department")}
              placeholder="e.g. Computer Science"
              className="input"
            />
          </div>

          <div>
            <span className="label">I am a</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "student", label: "Student", icon: GraduationCap },
                { value: "faculty", label: "Faculty", icon: BriefcaseBusiness },
              ].map((option) => {
                const Icon = option.icon;
                const selected = form.role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, role: option.value }))}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? "border-primary-500 bg-primary-50 text-primary-700 ring-2 ring-primary-500/20"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="password" className="label">Password</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={form.password}
                onChange={update("password")}
                placeholder="At least 8 characters"
                className="input pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="help">Use at least 8 characters with a letter and a number.</p>
          </div>

          <div>
            <label htmlFor="confirm" className="label">Confirm password</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={form.confirm}
                onChange={update("confirm")}
                placeholder="Re-enter your password"
                className="input pl-10"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
            {submitting ? <Spinner className="h-4 w-4" /> : null}
            {submitting ? "Creating account…" : "Create account"}
            {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="link">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
