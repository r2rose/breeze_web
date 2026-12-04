// routes for public feed discovery, search, and shared page likes
// backend/routes/feedRoutes.js

const express = require("express");

module.exports = function createFeedRoutes(conn) {
	const router = express.Router();

	// ensure a page_likes table exists so like counts persist across sessions and users
	conn.query(
		`
		CREATE TABLE IF NOT EXISTS page_likes (
			id INT AUTO_INCREMENT PRIMARY KEY,
			page_id INT NOT NULL,
			user_id INT NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			UNIQUE KEY unique_page_user_like (page_id, user_id)
		)
		`,
		(err) => {
			if (err) {
				console.error("Note on page_likes table:", err.message);
			}
		}
	);

	// helper to map page + user + like count rows into feed items
	function buildFeedItems(rows, likeCountMap, search, typeFilter) {
		const list = Array.isArray(rows) ? [...rows].reverse() : [];

		return list
			.map((row, idx) => {
				const pageId = row.page_id ?? row.id ?? idx + 1;
				const ownerId = row.user_id ?? "";
				const resolvedType = row.page_type === "profile" ? "profile" : "page";
				const resolvedUsername =
					row.username ||
					row.user_name ||
					row.handle ||
					(ownerId ? `user_${ownerId}` : "creator");

				return {
					id: pageId,
					page_id: pageId,
					user_id: ownerId,
					type: resolvedType,
					title: row.title || "Untitled Page",
					username: resolvedUsername,
					summary: resolvedType === "profile" ? "Creator profile canvas" : "Public page",
					likes_count: Number(likeCountMap.get(String(pageId)) ?? row.likes_count ?? 0),
				};
			})
			.filter((item) => {
				if (typeFilter !== "all" && item.type !== typeFilter) {
					return false;
				}
				if (!search) {
					return true;
				}
				const hay = `${item.title} ${item.username} ${item.summary}`.toLowerCase();
				return hay.includes(search);
			});
	}

	// GET /api/feed — returns public pages with real creator usernames and shared like counts
	router.get("/", (req, res) => {
		const search = String(req.query.q || "").trim().toLowerCase();
		const typeFilter = String(req.query.type || "all").trim().toLowerCase();

		const sql = `
			SELECT p.*, u.username
			FROM pages p
			LEFT JOIN users u ON p.user_id = u.user_id
			WHERE p.is_public = 1 OR p.is_public IS NULL
			LIMIT 100
		`;

		conn.query(sql, (err, rows) => {
			if (err) {
				// fallback query if users table uses `id` instead of `user_id`
				const fallbackSql = `
					SELECT p.*, u.username
					FROM pages p
					LEFT JOIN users u ON p.user_id = u.id
					WHERE p.is_public = 1 OR p.is_public IS NULL
					LIMIT 100
				`;
				return conn.query(fallbackSql, (err2, rows2) => {
					if (err2) {
						console.error("Error fetching /api/feed:", err2);
						return res.status(500).json({ error: err2.sqlMessage || "Failed to load feed items" });
					}
					return attachCountsAndRespond(rows2, search, typeFilter, res);
				});
			}

			return attachCountsAndRespond(rows, search, typeFilter, res);
		});
	});

	function attachCountsAndRespond(rows, search, typeFilter, res) {
		conn.query(
			"SELECT page_id, COUNT(*) AS total_likes FROM page_likes GROUP BY page_id",
			(countErr, countRows) => {
				const likeCountMap = new Map();
				if (!countErr && Array.isArray(countRows)) {
					for (const r of countRows) {
						likeCountMap.set(String(r.page_id), Number(r.total_likes) || 0);
					}
				}
				const items = buildFeedItems(rows, likeCountMap, search, typeFilter);
				return res.json({ items });
			}
		);
	}

	// POST /api/feed/like — toggles like for current session user and returns updated count
	router.post("/like", (req, res) => {
		const userId = req.session?.userId ?? req.session?.user?.user_id ?? req.session?.user?.id;
		const pageId = Number(req.body?.page_id ?? req.body?.targetId);

		if (!userId) {
			return res.status(401).json({ error: "Not authenticated" });
		}
		if (!pageId) {
			return res.status(400).json({ error: "page_id is required" });
		}

		conn.query(
			"SELECT id FROM page_likes WHERE page_id = ? AND user_id = ?",
			[pageId, userId],
			(selErr, existing) => {
				if (selErr) {
					console.error("Error checking like:", selErr);
					return res.status(500).json({ error: "Failed to toggle like" });
				}

				const afterMutation = () => {
					conn.query(
						"SELECT COUNT(*) AS total_likes FROM page_likes WHERE page_id = ?",
						[pageId],
						(cntErr, cntRows) => {
							const likesCount = cntErr ? 0 : Number(cntRows?.[0]?.total_likes ?? 0);
							return res.json({ likes_count: likesCount, liked: !existing?.length });
						}
					);
				};

				if (existing && existing.length > 0) {
					conn.query(
						"DELETE FROM page_likes WHERE page_id = ? AND user_id = ?",
						[pageId, userId],
						(delErr) => {
							if (delErr) {
								console.error("Error removing like:", delErr);
								return res.status(500).json({ error: "Failed to remove like" });
							}
							afterMutation();
						}
					);
				} else {
					conn.query(
						"INSERT INTO page_likes (page_id, user_id) VALUES (?, ?)",
						[pageId, userId],
						(insErr) => {
							if (insErr) {
								console.error("Error adding like:", insErr);
								return res.status(500).json({ error: "Failed to add like" });
							}
							afterMutation();
						}
					);
				}
			}
		);
	});

	return router;
};