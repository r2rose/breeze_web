// registration page 
// frontend/src/pages/Register.jsx

import {useState} from "react";
import {Link, useNavigate} from "react-router-dom"

// import API_BASE or fallback to localhost 3000
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";

/**
 * collects account credentials and sends that data to the backend /register endpoint
 */

export default function Register() {
    // navigation function for redirecting user after sign up succeeds
    const navigate = useNavigate();

    // state object matching required registration fields from user
    const [formData, setFormData] = useState({
        name: "",
        username: "",
        email: "",
        password: ""
    });

    // hold error text from validation or backend response
    const [error, setError] = useState("");
    // track whether a POST request is running (for preventing duplicate clicks)
    const [isSubmitting, setIsSubmitting] = useState(false);

    // update the single field in formData that matches the changed input's name attribute
    function handleChange(e) {
        // extract name and current value from the dom input element
        const { name, value } = e.target;
        // merge previous state with the updated key/value pair
        setFormData((prev) => ({
            ...prev,       // keep all other fields unchanged
            [name]: value, // update only the field the user typed into
        }));
    }

    // submit registration data to backend when the form is submitted
    async function handleSubmit(e) {
        // prevent default browser form submission and page reload
        e.preventDefault();
        // reset previous error banner before starting a new request
        setError("");
        // disable submit button and show loading state while awaiting fetch
        setIsSubmitting(true);

        try {
            // try POST to register backend route
            const response = await fetch(`${API_BASE}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json", // required so backend can parse req.body
                },
                body: JSON.stringify(formData), // send {name, username, email, password} as JSON
            });

            // parse JSON result from backend
            const data = await response.json();

            // handle non-success response
            if (!response.ok) {
                // backend sends { error: err.message } on ServiceError; fall back to data.message if present
                throw new Error(data.error || data.message || "Registration failed.");
            }

            // redirect to /login once the user and default profile page are created
            navigate("/login");
        } catch (err) {
            // surface network or backend error messages in the UI
            setError(err.message);
        } finally {
            // re-enable the submit button regardless of success or error
            setIsSubmitting(false);
        }
    }

    // render sign up card
    return (
        // outer wrapper that centers the card within main section
        <section className="auth-page">
            {/* card box styled by `.auth-card` in theme.css */}
            <div className="auth-card">
                {/* page heading */}
                <h1 className="auth-title">Create your account</h1>
                {/* short subtitle */}
                <p className="auth-subtitle">Start creating pages in Breeze</p>

                {/* form element submitting via handleSubmit */}
                <form className="auth-form" onSubmit={handleSubmit}>
                    {/* render error message banner when an error exists */}
                    {error && <p className="form-error">{error}</p>}

                    {/* name input group */}
                    <div className="form-group">
                        {/* htmlFor connects label to <input id="name"> */}
                        <label htmlFor="name" className="form-label">
                            Name
                        </label>
                        <input
                            id="name"               // match label's htmlFor
                            name="name"             // match name key in formData
                            type="text"             // plain text field
                            className="form-input"  // styled in theme.css
                            value={formData.name}   // controlled by React state
                            onChange={handleChange} // updates formData.name as the user types
                            maxLength={100}         // match validation limit
                            required                // requires non-empty value on submit
                        />
                    </div>

                    {/* username input group */}
                    <div className="form-group">
                        <label htmlFor="username" className="form-label">
                            Username
                        </label>
                        <input
                            id="username"               
                            name="username"
                            type="text"
                            className="form-input"
                            value={formData.username}
                            onChange={handleChange}
                            minLength={4}
                            maxLength={20}
                            required
                        />
                    </div>

                    {/* email input group */}
                    <div className="form-group">
                        <label htmlFor="email" className="form-label">
                            Email
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            className="form-input"
                            value={formData.email}
                            onChange={handleChange}
                            maxLength={100}
                            required
                        />
                    </div>

                    {/* password input group */}
                    <div className="form-group">
                        <label htmlFor="password" className="form-label">
                            Password
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            className="form-input"
                            value={formData.password}
                            onChange={handleChange}
                            minLength={8}
                            required
                        />
                    </div>

                    {/* submit button */}
                    <button
                        type="submit"               // submits form
                        className="btn-primary"     // styled button in theme.css
                        disabled={isSubmitting}     // prevents duplicate submissions while awaiting response
                    >
                        {/* show progress text while request is pending */}
                        {isSubmitting ? "Creating account..." : "Sign Up"}
                    </button>
                </form>

                {/* link to `/login` for users who already have an account */}
                <p className="auth-footer-text">
                    Already have an account?{" "}
                    <Link to="/login" className="site-link">
                        Sign in
                    </Link>
                </p>
            </div>
        </section>
    );
}