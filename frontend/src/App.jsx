import { useEffect, useState } from "react";
// import BrowserRouter for multi-page url routing
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
// import static Landing and About pages for signed-out / informational views
import Landing from "./pages/Landing";
import About from "./pages/About";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
// import Feed page component used by the /feed route
import Feed from "./pages/Feed";

// baase api url from env
const API_BASE = import.meta.env.VITE_API_BASE || "";

// helper to extract user object whether /me returns { user }, { data: { user } }, or top-level user fields
function extractSessionUser(payload) {
	if (!payload || typeof payload !== "object") return null;
	if (payload.user && typeof payload.user === "object") return payload.user;
	if (payload.data?.user && typeof payload.data.user === "object") {
		return payload.data.user;
	}
	if (payload.username || payload.display_name || payload.email) {
		return payload;
	}
	return null;
}

// helper view showing the logged-in user's owned pages
function OwnedPagesView({ user }) {
	const [ownedPages, setOwnedPages] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;

		async function loadOwnedPages() {
			try {
				const candidateUrls = [
					`${API_BASE}/api/pages`,
					`${API_BASE}/api/pages/search${
						user?.username ? `?username=${encodeURIComponent(user.username)}` : ""
					}`,
					`${API_BASE}/pages`,
				];

				let data = null;
				let lastStatus = 404;

				for (const url of candidateUrls) {
					const res = await fetch(url, { credentials: "include" });
					if (res.ok) {
						data = await res.json();
						break;
					}
					lastStatus = res.status;
				}

				if (!data) {
					throw new Error(`Could not load pages (${lastStatus}).`);
				}
				if (!active) return;

				const list = Array.isArray(data)
					? data
					: data.pages || data.data || [];
				setOwnedPages(list);
			} catch (err) {
				if (active) {
					setError(err.message || "Failed to load pages.");
				}
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		}

		loadOwnedPages();
		return () => {
			active = false;
		};
	}, [user?.username]);

	return (
		<section className="profile-page">
			<div className="profile-header">
				<div>
					<h1>My Pages</h1>
					{user?.username && <p className="muted-handle">@{user.username}</p>}
				</div>
				<div className="profile-controls">
					<Link to="/profile" className="site-link">
						Open Profile Canvas
					</Link>
				</div>
			</div>

			{loading ? (
				<p className="status-text">Loading pages...</p>
			) : error ? (
				<p className="error-text">{error}</p>
			) : ownedPages.length === 0 ? (
				<p className="status-text">
					No pages found yet. Create one from your Profile canvas.
				</p>
			) : (
				<div className="feed-grid">
					{ownedPages.map((pg, idx) => {
						const pid = pg.page_id ?? pg.id ?? idx;
						return (
							<article key={pid} className="feed-card">
								<div className="feed-card-top">
									<h2 className="feed-card-title">
										{pg.title || `Page ${idx + 1}`}
									</h2>
									<span className="feed-badge">
										{pg.is_public === 0 || pg.is_public === false
											? "Private"
											: "Public"}
									</span>
								</div>
								<div className="feed-card-actions">
									<Link to="/profile" className="feed-open-link">
										Edit on Profile
									</Link>
								</div>
							</article>
						);
					})}
				</div>
			)}
		</section>
	);
}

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
				const meEndpoints = [
					`${API_BASE}/me`,
					`${API_BASE}/api/me`,
					`${API_BASE}/api/auth/me`,
				];
				let foundUser = null;

				for (const endpoint of meEndpoints) {
					const response = await fetch(endpoint, {
						credentials: "include", // sends and receives cookie
					});
					if (response.ok) {
						const data = await response.json();
						foundUser = extractSessionUser(data);
						if (foundUser) break;
					}
				}

				if (!active) {
					return;
				}

				setUser(foundUser);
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
	}, []);

	async function handleLogout() {
		try {
			await fetch(`${API_BASE}/logout`, {
				method: "POST",
				credentials: "include",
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
						{/* show static Landing when signed out, or redirect logged-in users to /profile */}
						<Route
							path="/"
							element={
								checkingAuth ? (
									<p className="status-text">loading...</p>
								) : user ? (
									<Navigate to="/profile" replace />
								) : (
									<Landing />
								)
							}
						/>

						{/* static about page viewable while logged out */}
						<Route path="/about" element={<About />} />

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

						{/* feed + search page */}
						<Route
							path="/feed"
							element={
								checkingAuth ? (
									<p className="status-text">loading...</p>
								) : user ? (
									<Feed user={user} />
								) : (
									<Navigate to="/login" replace />
								)
							}
						/>

						{/* owned pages view replacing scrapbooks for now */}
						<Route
							path="/scrapbooks"
							element={
								checkingAuth ? (
									<p className="status-text">loading...</p>
								) : user ? (
									<OwnedPagesView user={user} />
								) : (
									<Navigate to="/login" replace />
								)
							}
						/>

						{/* likes route */}
						<Route
							path="/likes"
							element={
								checkingAuth ? (
									<p className="status-text">loading...</p>
								) : user ? (
									<section className="profile-page">
										<div className="profile-header">
											<h1>Likes</h1>
											<div className="profile-controls">
												<Link to="/feed" className="site-link">
													Browse Feed
												</Link>
											</div>
										</div>
										<p className="status-text">
											Liked pages and scrapbooks from the feed show up here as you explore.
										</p>
									</section>
								) : (
									<Navigate to="/login" replace />
								)
							}
						/>

						{/* main profile canvas route */}
						<Route
							path="/profile"
							element={
								checkingAuth ? (
									<p className="status-text">loading...</p>
								) : user ? (
									<Profile user={user} />
								) : (
									<Navigate to="/login" replace />
								)
							}
						/>

						{/* static landing page at /home */}
						<Route path="/home" element={<Landing />} />

						{/* fallback redirect for unknown paths */}
						<Route
							path="*"
							element={<Navigate to={user ? "/profile" : "/"} replace />}
						/>
					</Routes>
				</main>
				{/* keep footer for logged-out visitors and hide on logged-in page/edit views */}
				{!user && <Footer />}
			</BrowserRouter>
		</div>
	);
}