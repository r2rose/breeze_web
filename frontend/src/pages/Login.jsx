// login page 
// frontend/src/pages/Login.jsx

import {useState} from "react";
import {Link, useNavigate} from "react-router-dom";

// import API_BASE or fallback to localhost 3000
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";

export default function Login({onLoginSuccess}) {
    const navigate = useNavigate();

    // inputs and ui state
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                credentials: "include", // sends and receives cookie 
                body: JSON.stringify({identifier, password}),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                setError((data.error) || "Unable to sign in. Please try again.");
                setSubmitting(false);
                return;
            }

            // sync logged-in user into app state before navigating
            if (onLoginSuccess && data.user) {
                onLoginSuccess(data.user);
            }

            navigate("/profile", {state: {user: data.user}});

        } catch {
            setError("Network error while signing in. Please make sure the backend server is running.");
            setSubmitting(false);
        }
    }
    return (
        // .auth-page centers the card inside .app-main just like Register.jsx
        <section className="auth-page">
            <div className="auth-card">
                <h1 className="auth-title">Sign In</h1>
                <p className="auth-subtitle">Welcome back to Breeze!</p>

                <form onSubmit={handleSubmit} className="auth-form">
                    {/* show error message only when error state has text */}
                    {error && <p className="form-error">{error}</p>}

                    <div className="form-group">
                        <label htmlFor="identifier" className="form-label">
                            Username or Email
                        </label>
                        <input
                            id="identifier"
                            name="identifier"
                            type="text"
                            className="form-input"
                            autoComplete="username"
                            required
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password" className="form-label">
                            Password
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            className="form-input"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={submitting}>
                        {submitting ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <p className="auth-footer-text">
                    Need an account?{" "}
                    <Link to="/register" className="site-link">
                        Create one
                    </Link>
                </p>
            </div>
        </section>
    );
}