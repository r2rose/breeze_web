import { useEffect, useState } from "react";
// import BrowserRouter for multi-page url routing
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";

const API_BASE = import.meta.env.VITE_API_BASE;

// declare export function for App root component
// root App component holds shared UI and auth session state
export default function App() {
  // store current logged-in user object; hold null when user is signed out
  const [user, setUser] = useState(null);
  // track initial /me session check so routes wait before redirecting
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    // check session cookie on initial load
    async function loadSession() {
      try {
        const response = await fetch(`${API_BASE}/me`, {
          credentials: "include", // sends and receives cookie
        });

        if (!active) {
          return;
        }

        if (response.ok) {
          const data = await response.json();
          setUser(data.user || null);
        } else {
          setUser(null);
        }
      } catch {
        // network erros is treated as signed out
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setCheckingAuth(false);
        }
      }
    }

    loadSession();

    return () => {
      active = false;
    };
  },[]);

  async function handleLogout() {
    try {
      await fetch(`${API_BASE}/logout`, {
        method: "POST",
        credentials: "include"
      });
    } finally {
      setUser(null);
    }
  }

  return (
    <div className="app-shell">
      {/* wrap header inside a browser router because header links need the router contex */}
      <BrowserRouter>
        {/* render header at the top of the page */}
        <Header user={user} checkingAuth={checkingAuth} onLogout={handleLogout} />
        <main className="app-main">
          {/* define url routes */}
          <Routes>
            {/* redirect root path based on active session */}
            <Route
              path="/"
              element={<Navigate to={user ? "/profile" : "/login"} replace />}
            />

            {/* send logged-in users to /profile */}
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to="/profile" replace />
                ) : (
                  <Login onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />
                )
              }
            />

            {/* send logged-in users to /profile */}
            <Route
              path="/register"
              element={user ? <Navigate to="/profile" replace /> : <Register />}
            />

            {/* protect /profile route until session check resolves */}
            <Route
              path="/profile"
              element={
                checkingAuth ? (
                  <p className="status-text">Loading...</p>
                ) : user ? (
                  <Profile user={user} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            {/* fallback redirect for unknown paths */}
            <Route
              path="*"
              element={<Navigate to={user ? "/profile" : "/login"} replace />}
            />

            {/* temporary placeholder until the full Home landing page is built */}
            <Route
                path="/home"
                element={
                    <section className="home-page">
                        <h1>Welcome to Breeze</h1>
                        <p>Your creative scrapbooking space.</p>
                    </section>
                }
            />
          </Routes>
        </main>
        {/* keep footer for logged-out visitors and hide on logged-in page/edit views */}
        {!user && <Footer />}
      </BrowserRouter>
    </div>
  );
}
