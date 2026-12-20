
import { useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000/api";

export default function Auth({ mode, onClose, onSuccess }) {
  const [isLogin, setIsLogin] = useState(mode !== "register");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("jobseeker");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint = isLogin ? "login/" : "register/";

      const payload = isLogin
        ? { username, password }
        : { username, email, password, role };

      const response = await axios.post(
        `${API}/${endpoint}`,
        payload
      );

      if (!response.data.token) {
        throw new Error("Authentication failed");
      }

      onSuccess(response.data);
      onClose();

    } catch (err) {
      const data = err.response?.data;

      setError(
        typeof data?.error === "string"
          ? data.error
          : data
            ? JSON.stringify(data)
            : "Unable to connect or authenticate. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="job-modal-overlay">
      <div className="job-modal auth-modal">

        <button
          className="btn-close float-end"
          aria-label="Close"
          onClick={onClose}
        />

        <div className="text-center mb-4">
          <div className="auth-icon">
            <i className="bi bi-person-circle"></i>
          </div>

          <h2>
            {isLogin ? "Welcome Back!" : "Create Account"}
          </h2>

          <p className="text-muted">
            {isLogin
              ? "Login to continue to SmartHire"
              : "Start your career journey with SmartHire"}
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className="mb-3">
            <label className="form-label">Username</label>

            <input
              type="text"
              className="form-control"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          {!isLogin && (
            <div className="mb-3">
              <label className="form-label">Email</label>

              <input
                type="email"
                className="form-control"
                placeholder="Enter email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <div className="mb-3">
            <label className="form-label">Password</label>

            <div className="input-group">

              <input
                type={showPassword ? "text" : "password"}
                className="form-control"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="btn btn-outline-secondary"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                <i className={
                  showPassword ? "bi bi-eye-slash" : "bi bi-eye"
                }></i>
              </button>

            </div>
          </div>

          {!isLogin && (
            <div className="mb-4">
              <label className="form-label">
                Register As
              </label>

              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="jobseeker">Job Seeker</option>
                <option value="recruiter">Recruiter</option>
              </select>
            </div>
          )}

          <button
            className="btn primary-btn w-100 mt-2"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Login"
                : "Create Account"}
          </button>

        </form>

        <div className="text-center mt-4">
          <span className="text-muted">
            {isLogin
              ? "Don't have an account? "
              : "Already have an account? "}
          </span>

          <button
            className="btn btn-link p-0"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
              setPassword("");
            }}
          >
            {isLogin ? "Register" : "Login"}
          </button>
        </div>

      </div>
    </div>
  );
}
