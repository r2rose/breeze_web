import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

// base api url from Vite environment variable (empty string falls back to relative paths)
const API_BASE = import.meta.env.VITE_API_BASE || "";

// helper to fetch feed items from /api/feed with fallbacks to /feed and /api/pages
async function fetchFeedData() {
	const candidatePaths = ["/api/feed", "/feed", "/api/pages", "/pages"];
	let lastStatus = 404;

	for (const path of candidatePaths) {
		const res = await fetch(`${API_BASE}${path}`, {
			credentials: "include",
		});
		if (res.ok) {
			return res.json();
		}
		lastStatus = res.status;
		if (res.status !== 404) {
			throw new Error(`Could not load feed items (${res.status}).`);
		}
	}

	throw new Error(`Could not load feed items (${lastStatus}).`);
}

// normalize rows regardless of whether backend returns pages, profiles, or feed entries
function normalizeFeedEntries(rawList) {
	return rawList.map((entry, index) => {
		const resolvedType =
			entry.type ||
			(entry.page_id != null || entry.title || entry.page_title
				? "page"
				: "profile");

		return {
			id: entry.id ?? entry.page_id ?? entry.user_id ?? `feed-${index}`,
			type: resolvedType,
			title:
				entry.title ||
				entry.page_title ||
				entry.display_name ||
				entry.username ||
				"Untitled Page",
			username: String(
				entry.username ||
					entry.owner_username ||
					entry.author_username ||
					"creator"
			)
				.replace(/^@/, "")
				.trim(),
			summary: entry.summary || entry.bio || entry.description || "",
			likesCount: Number(entry.likes_count ?? entry.likeCount ?? 0),
		};
	});
}

// Feed page lists public pages/profiles with instant search, type filters, and persistent likes
export default function Feed({ user }) {
	const [items, setItems] = useState([]);
	const [searchQuery, setSearchQuery] = useState("");
	const [filterType, setFilterType] = useState("all");
	// starts true so initial load does not call setLoading(true) inside useEffect
	const [loading, setLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState("");
	const [likedIds, setLikedIds] = useState(() => new Set());

	useEffect(() => {
		let cancelled = false;

		fetchFeedData()
			.then((data) => {
				if (cancelled) return;
				const rawList = Array.isArray(data)
					? data
					: data.items || data.pages || data.feed || data.data || [];

				setItems(normalizeFeedEntries(rawList));
				setErrorMessage("");
			})
			.catch((err) => {
				if (!cancelled) {
					setErrorMessage(err.message || "Failed to load feed.");
				}
			})
			.finally(() => {
				if (!cancelled) {
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, []);

	// toggle like optimistically and persist to /api/feed/like
	async function handleToggleLike(item) {
		const alreadyLiked = likedIds.has(item.id);
		const delta = alreadyLiked ? -1 : 1;

		setLikedIds((prev) => {
			const next = new Set(prev);
			if (alreadyLiked) {
				next.delete(item.id);
			} else {
				next.add(item.id);
			}
			return next;
		});

		setItems((prev) =>
			prev.map((entry) =>
				entry.id === item.id
					? { ...entry, likesCount: Math.max(0, entry.likesCount + delta) }
					: entry
			)
		);

		try {
			const res = await fetch(`${API_BASE}/api/feed/like`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ page_id: item.id }),
			});

			if (res.ok) {
				const data = await res.json();
				if (typeof data.likes_count === "number") {
					setItems((prev) =>
						prev.map((entry) =>
							entry.id === item.id
								? { ...entry, likesCount: data.likes_count }
								: entry
						)
					);
				}
			}
		} catch (err) {
			console.error("failed to sync like:", err);
		}
	}

	const filteredItems = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		return items.filter((item) => {
			const matchesType = filterType === "all" || item.type === filterType;
			if (!matchesType) return false;
			if (!q) return true;

			const searchableText =
				`${item.title} ${item.username} ${item.summary}`.toLowerCase();
			return searchableText.includes(q);
		});
	}, [items, searchQuery, filterType]);

	return (
		<section className="feed-page">
			<div className="feed-banner">
				<div>
					<h1>Feed & Search</h1>
					<p className="feed-subtitle">
						Explore public pages and creators
						{user?.username ? `, @${user.username}` : ""}.
					</p>
				</div>
				<Link to="/profile" className="feed-primary-link">
					My Profile
				</Link>
			</div>

			<div className="feed-toolbar">
				<input
					type="search"
					className="feed-search-input"
					value={searchQuery}
					onChange={(e) => setSearchQuery(e.target.value)}
					placeholder="Search pages or @username..."
					aria-label="Search feed"
				/>

				{searchQuery && (
					<button
						type="button"
						className="feed-clear-btn"
						onClick={() => setSearchQuery("")}
					>
						Clear
					</button>
				)}

				<div className="feed-filter-group">
					<button
						type="button"
						className={filterType === "all" ? "active" : ""}
						onClick={() => setFilterType("all")}
					>
						All
					</button>
					<button
						type="button"
						className={filterType === "page" ? "active" : ""}
						onClick={() => setFilterType("page")}
					>
						Pages
					</button>
					<button
						type="button"
						className={filterType === "profile" ? "active" : ""}
						onClick={() => setFilterType("profile")}
					>
						Profiles
					</button>
				</div>
			</div>

			{loading ? (
				<p className="status-text">Loading feed...</p>
			) : errorMessage ? (
				<p className="error-text">{errorMessage}</p>
			) : filteredItems.length === 0 ? (
				<p className="status-text">
					{searchQuery
						? `No matches found for "${searchQuery}".`
						: "No public pages to display yet."}
				</p>
			) : (
				<div className="feed-grid">
					{filteredItems.map((item) => {
						const isLiked = likedIds.has(item.id);
						const creatorQuery = encodeURIComponent(item.username);
						return (
							<article key={item.id} className="feed-card">
								<div className="feed-card-top">
									<div>
										<h2 className="feed-card-title">{item.title}</h2>
										<p className="feed-card-handle">@{item.username}</p>
									</div>
									<span className="feed-badge">{item.type}</span>
								</div>

								{item.summary && (
									<p className="feed-card-summary">{item.summary}</p>
								)}

								<div className="feed-card-actions">
									<button
										type="button"
										onClick={() => handleToggleLike(item)}
										className={isLiked ? "liked" : ""}
									>
										{isLiked ? "Liked" : "Like"} ({item.likesCount})
									</button>

									{/* navigates to /profile?creator=<username> so Profile loads that creator's public pages */}
									<Link
										to={`/profile?creator=${creatorQuery}`}
										className="feed-open-link"
									>
										Open Canvas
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