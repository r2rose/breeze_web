import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
// CanvasBoard lives inside page_components in this project
import CanvasBoard from "../page_components/CanvasBoard";

// base api url from Vite environment variable (empty string falls back to relative paths)
const API_BASE = import.meta.env.VITE_API_BASE || "";

// block templates available from the components toolbar while editing (profile_nav hidden for this sprint)
const BLOCK_TEMPLATES = [
	{
		type: "text",
		label: "+ Text",
		width: 240,
		height: 120,
		content_data: { text: "Double-click to edit note..." },
	},
	{
		type: "frame",
		label: "+ Frame",
		width: 220,
		height: 240,
		content_data: { frameStyle: "polaroid", caption: "" },
	},
	{
		type: "image",
		label: "+ Image",
		width: 260,
		height: 200,
		content_data: { imageUrl: "", alt: "Canvas image" },
	},
	{
		type: "palette",
		label: "+ Palette",
		width: 280,
		height: 130,
		content_data: {
			title: "Color Palette",
			colors: ["#ff85a1", "#fbb1bd", "#f7cad0", "#fae0e4", "#a8dadc"],
		},
	},
	{
		type: "grid_sticker",
		label: "+ Sticker Grid",
		width: 240,
		height: 180,
		content_data: { columns: 3 },
	},
	{
		type: "link",
		label: "+ Link",
		width: 240,
		height: 130,
		content_data: {
			title: "Saved Link",
			url: "https://example.com",
			description: "Add a short note or link destination.",
		},
	},
	{
		type: "profile_card",
		label: "+ Profile Card",
		width: 280,
		height: 150,
		content_data: { bio: "Artist & scrapbooker" },
	},
];

// extract an array of page objects from any common backend JSON shape
function extractPagesArray(payload) {
	if (Array.isArray(payload)) return payload;
	if (!payload || typeof payload !== "object") return [];
	if (Array.isArray(payload.pages)) return payload.pages;
	if (Array.isArray(payload.data)) return payload.data;
	if (Array.isArray(payload.items)) return payload.items;
	if (Array.isArray(payload.rows)) return payload.rows;
	if (Array.isArray(payload.results)) return payload.results;
	if (payload.page && typeof payload.page === "object") return [payload.page];
	return [];
}

// extract components array from a page detail or /api/components/page/:id response
function extractComponentsArray(payload) {
	if (!payload || typeof payload !== "object") return [];
	if (Array.isArray(payload.components)) return payload.components;
	if (Array.isArray(payload.page?.components)) return payload.page.components;
	if (Array.isArray(payload.data?.components)) return payload.data.components;
	if (Array.isArray(payload.items)) return payload.items;
	return [];
}

// try candidate routes for listing pages; matches pageRoutes.js (/api/pages/search, /api/pages/user/:id, /api/pages)
async function requestPagesList(creatorUsername = "", userId = "") {
	const cleanCreator = String(creatorUsername || "").replace(/^@/, "").trim();
	const searchQuery = cleanCreator
		? `?username=${encodeURIComponent(cleanCreator)}`
		: "";

	const candidatePaths = cleanCreator
		? [
				`/api/pages/search${searchQuery}`,
				`/api/pages${searchQuery}`,
				`/api/feed`,
				`/pages${searchQuery}`,
		  ]
		: [
				`/api/pages`,
				userId ? `/api/pages/user/${encodeURIComponent(userId)}` : null,
				`/api/pages/search`,
				`/pages`,
		  ].filter(Boolean);

	let lastStatus = 404;
	for (const path of candidatePaths) {
		try {
			const res = await fetch(`${API_BASE}${path}`, {
				credentials: "include",
			});
			if (res.ok) {
				return res.json();
			}
			lastStatus = res.status;
			if (res.status !== 404 && res.status !== 400) {
				throw new Error(`Could not load pages (${res.status}).`);
			}
		} catch (err) {
			if (!cleanCreator && path === "/api/pages") {
				throw err;
			}
		}
	}

	throw new Error(`Could not load pages (${lastStatus}).`);
}

// helper for single page fetch & page creation
async function requestPagesEndpoint(pathSuffix = "", options = {}) {
	const res = await fetch(`${API_BASE}/api/pages${pathSuffix}`, {
		credentials: "include",
		...options,
	});
	if (res.status !== 404) {
		return res;
	}
	return fetch(`${API_BASE}/pages${pathSuffix}`, {
		credentials: "include",
		...options,
	});
}

// fetch components for a page via /api/components/page/:pageId (with fallback to /components/page/:pageId)
async function requestPageComponents(pageId) {
	const paths = [
		`/api/components/page/${encodeURIComponent(pageId)}`,
		`/components/page/${encodeURIComponent(pageId)}`,
	];

	for (const path of paths) {
		try {
			const res = await fetch(`${API_BASE}${path}`, {
				credentials: "include",
			});
			if (res.ok) {
				return res.json();
			}
		} catch {
			// fall through to next path
		}
	}
	return { components: [] };
}

// create component on /api/components/page/:pageId (matches componentRoutes.js) or /api/components
async function createComponentRequest(pageId, payload) {
	const endpoints = [
		`${API_BASE}/api/components/page/${encodeURIComponent(pageId)}`,
		`${API_BASE}/api/components`,
		`${API_BASE}/components/page/${encodeURIComponent(pageId)}`,
		`${API_BASE}/components`,
	];

	for (const url of endpoints) {
		try {
			const res = await fetch(url, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(payload),
			});
			if (res.ok) {
				return res.json();
			}
			if (res.status !== 404) {
				break;
			}
		} catch {
			// try next endpoint
		}
	}
	return null;
}

// update component via PATCH /api/components/:componentId (matches componentRoutes.js) with PUT fallback
async function patchComponentRequest(componentId, patch) {
	const attempts = [
		{ url: `${API_BASE}/api/components/${encodeURIComponent(componentId)}`, method: "PATCH" },
		{ url: `${API_BASE}/api/components/${encodeURIComponent(componentId)}`, method: "PUT" },
		{ url: `${API_BASE}/components/${encodeURIComponent(componentId)}`, method: "PATCH" },
		{ url: `${API_BASE}/components/${encodeURIComponent(componentId)}`, method: "PUT" },
	];

	let lastError = "";
	for (const attempt of attempts) {
		try {
			const res = await fetch(attempt.url, {
				method: attempt.method,
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify(patch),
			});
			if (res.ok) {
				return { ok: true, data: await res.json().catch(() => null) };
			}
			if (res.status !== 404 && res.status !== 405) {
				const errBody = await res.json().catch(() => ({}));
				lastError =
					errBody.error ||
					errBody.message ||
					`Could not save changes (${res.status}).`;
				break;
			}
		} catch (err) {
			lastError = err.message || "Network error saving changes.";
		}
	}
	return { ok: false, error: lastError };
}

// delete component via DELETE /api/components/:componentId
async function deleteComponentRequest(componentId) {
	const urls = [
		`${API_BASE}/api/components/${encodeURIComponent(componentId)}`,
		`${API_BASE}/components/${encodeURIComponent(componentId)}`,
	];

	for (const url of urls) {
		try {
			const res = await fetch(url, {
				method: "DELETE",
				credentials: "include",
			});
			if (res.ok || res.status !== 404) {
				return;
			}
		} catch {
			// try next url
		}
	}
}

// Profile page renders owned pages (or another creator's pages via ?creator=), page creation, and CanvasBoard
export default function Profile({ user }) {
	const [searchParams, setSearchParams] = useSearchParams();
	const creatorParam = (searchParams.get("creator") || "")
		.replace(/^@/, "")
		.trim();

	// true when viewing another creator's canvas via ?creator=otheruser
	const isViewingOtherUser = Boolean(
		creatorParam &&
			(!user?.username ||
				creatorParam.toLowerCase() !== String(user.username).toLowerCase())
	);

	// only page owners can show edit menus, create pages, or mutate blocks
	const canEdit = !isViewingOtherUser;

	// monotonic counter ref for fallback block ids without calling impure Date.now()
	const tempIdCounterRef = useRef(1);

	// pages list, selected page id, and components on the active page
	const [pages, setPages] = useState([]);
	const [activePageId, setActivePageId] = useState(null);
	const [components, setComponents] = useState([]);
	const [isEditing, setIsEditing] = useState(true);
	const [selectedComponentId, setSelectedComponentId] = useState(null);

	// loading and status banners (initialized to true so initial mount doesn't call setState synchronously in useEffect)
	const [loadingPages, setLoadingPages] = useState(true);
	const [loadingComponents, setLoadingComponents] = useState(false);
	const [statusMessage, setStatusMessage] = useState("");
	const [errorMessage, setErrorMessage] = useState("");

	// "+ New Page" form state
	const [showNewPageForm, setShowNewPageForm] = useState(false);
	const [newPageTitle, setNewPageTitle] = useState("");
	const [newPagePublic, setNewPagePublic] = useState(true);
	const [creatingPage, setCreatingPage] = useState(false);

	const currentUserId = user?.user_id ?? user?.id ?? "";
	const currentUsername = user?.username ?? "";

	// run pages fetch via promise callbacks so useEffect has zero synchronous setState calls
	const runPagesFetch = useCallback(
		(isCancelled) => {
			requestPagesList(
				isViewingOtherUser ? creatorParam : "",
				isViewingOtherUser ? "" : currentUserId
			)
				.then((data) => {
					if (isCancelled()) return;
					const rawList = extractPagesArray(data);

					let filteredList = rawList;
					if (isViewingOtherUser) {
						const byHandle = rawList.filter((pg) => {
							const ownerHandle = String(
								pg.username || pg.owner_username || pg.author_username || ""
							)
								.replace(/^@/, "")
								.trim();
							return (
								ownerHandle &&
								ownerHandle.toLowerCase() === creatorParam.toLowerCase()
							);
						});
						filteredList = byHandle.length > 0 ? byHandle : rawList;
					} else if (currentUserId !== "" || currentUsername) {
						const ownedList = rawList.filter((pg) => {
							const ownerId = pg.user_id ?? pg.owner_id ?? pg.author_id;
							const ownerHandle = String(
								pg.username || pg.owner_username || ""
							)
								.replace(/^@/, "")
								.trim();
							const matchesId =
								currentUserId !== "" &&
								ownerId != null &&
								String(ownerId) === String(currentUserId);
							const matchesHandle =
								currentUsername &&
								ownerHandle &&
								ownerHandle.toLowerCase() ===
									String(currentUsername).toLowerCase();
							return matchesId || matchesHandle;
						});
						if (ownedList.length > 0) {
							filteredList = ownedList;
						}
					}

					setPages(filteredList);
					setErrorMessage("");

					if (filteredList.length > 0) {
						const firstId = filteredList[0].page_id ?? filteredList[0].id;
						setActivePageId((prev) => {
							const stillExists = filteredList.some(
								(pg) => (pg.page_id ?? pg.id) === prev
							);
							return stillExists ? prev : firstId;
						});
					} else {
						setActivePageId(null);
						setComponents([]);
					}
				})
				.catch((err) => {
					if (!isCancelled()) {
						setErrorMessage(err.message || "Failed to load pages.");
					}
				})
				.finally(() => {
					if (!isCancelled()) {
						setLoadingPages(false);
					}
				});
		},
		[isViewingOtherUser, creatorParam, currentUserId, currentUsername]
	);

	// load pages list whenever user or ?creator= changes
	useEffect(() => {
		let cancelled = false;
		runPagesFetch(() => cancelled);
		return () => {
			cancelled = true;
		};
	}, [runPagesFetch]);

	// keep edit mode off when viewing someone else's canvas
	useEffect(() => {
		if (isViewingOtherUser) {
			setIsEditing(false);
			setShowNewPageForm(false);
			setSelectedComponentId(null);
		}
	}, [isViewingOtherUser]);

	// load components for activePageId from /api/pages/:pageId and/or /api/components/page/:pageId
	useEffect(() => {
		if (!activePageId) {
			return undefined;
		}

		let cancelled = false;

		Promise.all([
			requestPagesEndpoint(`/${activePageId}`)
				.then((res) => (res.ok ? res.json() : null))
				.catch(() => null),
			requestPageComponents(activePageId),
		])
			.then(([pagePayload, compPayload]) => {
				if (cancelled) return;
				const fromPage = extractComponentsArray(pagePayload);
				const fromCompRoute = extractComponentsArray(compPayload);
				const mergedItems = fromCompRoute.length > 0 ? fromCompRoute : fromPage;

				setComponents(mergedItems);
				setSelectedComponentId(null);
				setErrorMessage("");
			})
			.catch((err) => {
				if (!cancelled) {
					setErrorMessage(err.message || "Failed to load page components.");
				}
			})
			.finally(() => {
				if (!cancelled) {
					setLoadingComponents(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [activePageId]);

	// switch active page and mark components loading before activePageId updates
	function selectPage(nextPageId) {
		setLoadingComponents(Boolean(nextPageId));
		setActivePageId(nextPageId);
	}

	// create a new page and switch to it immediately
	async function handleCreatePage(e) {
		e.preventDefault();
		if (!canEdit) return;
		const cleanTitle = newPageTitle.trim() || `Page ${pages.length + 1}`;
		setCreatingPage(true);
		setErrorMessage("");
		setStatusMessage("");

		try {
			const res = await requestPagesEndpoint("", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: cleanTitle,
					is_public: newPagePublic ? 1 : 0,
					isPublic: newPagePublic,
					page_order: pages.length,
				}),
			});

			if (!res.ok) {
				const errBody = await res.json().catch(() => ({}));
				throw new Error(
					errBody.error ||
						errBody.message ||
						`Could not create page (${res.status}).`
				);
			}

			const created = await res.json();
			const createdPage = created.page || created.data || created;
			const createdId = createdPage.page_id ?? createdPage.id;

			setPages((prev) => [...prev, createdPage]);
			if (createdId) {
				setLoadingComponents(true);
				setActivePageId(createdId);
			}

			setNewPageTitle("");
			setNewPagePublic(true);
			setShowNewPageForm(false);
			setIsEditing(true);
			setStatusMessage(`Created "${cleanTitle}".`);
		} catch (err) {
			setErrorMessage(err.message || "Failed to create page.");
		} finally {
			setCreatingPage(false);
		}
	}

	// spawn a new block onto the active page
	async function handleAddBlock(template) {
		if (!canEdit || !activePageId) return;
		setErrorMessage("");

		const offset = (components.length % 6) * 24;
		const nextTempNum = tempIdCounterRef.current++;
		const payload = {
			page_id: activePageId,
			component_type: template.type,
			type: template.type,
			position_x: 24 + offset,
			position_y: 24 + offset,
			x: 24 + offset,
			y: 24 + offset,
			width: template.width,
			height: template.height,
			z_index: components.length + 1,
			content_data: template.content_data,
		};

		const data = await createComponentRequest(activePageId, payload);
		if (data) {
			const createdBlock = data.component || data.data || data;
			const nextBlock =
				createdBlock && (createdBlock.component_id || createdBlock.id)
					? createdBlock
					: { ...payload, id: `temp-${nextTempNum}` };
			setComponents((prev) => [...prev, nextBlock]);
			setSelectedComponentId(nextBlock.component_id ?? nextBlock.id ?? null);
			return;
		}

		// fallback local block when backend component route isn't reachable
		const localBlock = { ...payload, id: `local-${nextTempNum}` };
		setComponents((prev) => [...prev, localBlock]);
		setSelectedComponentId(localBlock.id);
	}

	// delete the currently selected block from state and backend
	async function handleDeleteSelectedBlock() {
		if (!canEdit || !selectedComponentId) return;
		const targetId = selectedComponentId;

		setComponents((prev) =>
			prev.filter((item) => (item.component_id ?? item.id) !== targetId)
		);
		setSelectedComponentId(null);
		await deleteComponentRequest(targetId);
	}

	// merge partial updates into a block's state and persist via PATCH/PUT
	async function handleUpdateComponent(componentId, patch) {
		if (!canEdit || !componentId || !patch) return;

		setComponents((prev) =>
			prev.map((item) => {
				const id = item.component_id ?? item.id;
				if (id !== componentId) return item;

				const existingContent =
					typeof item.content_data === "string"
						? (() => {
								try {
									return JSON.parse(item.content_data);
								} catch {
									return {};
								}
						  })()
						: item.content_data || {};

				const incomingContent =
					typeof patch.content_data === "string"
						? (() => {
								try {
									return JSON.parse(patch.content_data);
								} catch {
									return {};
								}
						  })()
						: patch.content_data;

				const mergedContent = incomingContent
					? { ...existingContent, ...incomingContent }
					: existingContent;

				return {
					...item,
					...patch,
					content_data: mergedContent,
				};
			})
		);

		const result = await patchComponentRequest(componentId, patch);
		if (!result.ok && result.error) {
			setErrorMessage(result.error);
		}
	}

	const headerTitle = isViewingOtherUser
		? `@${creatorParam}'s Pages`
		: user?.display_name ||
		  user?.displayName ||
		  user?.name ||
		  user?.username ||
		  "My Profile";

	const headerHandle = isViewingOtherUser
		? `@${creatorParam}`
		: user?.username
		? `@${user.username}`
		: "";

	// pass real user object when viewing own profile, or creator object when viewing ?creator=
	const activeUserForCanvas = isViewingOtherUser
		? { username: creatorParam, display_name: creatorParam }
		: user;

	return (
		<section className="profile-page">
			<div className="profile-header">
				<div>
					<h1>{headerTitle}</h1>
					{headerHandle && <p className="muted-handle">{headerHandle}</p>}
				</div>

				<div className="profile-controls">
					{isViewingOtherUser && (
						<button
							type="button"
							onClick={() => {
								setSearchParams({});
								setActivePageId(null);
								setLoadingPages(true);
							}}
						>
							Back to My Profile
						</button>
					)}

					{/* dropdown for switching between pages */}
					<label className="page-selector-label">
						<span>Page:</span>
						<select
							value={activePageId ?? ""}
							onChange={(e) => {
								const raw = e.target.value;
								const numericId = Number(raw);
								selectPage(
									Number.isNaN(numericId) || raw === "" ? raw : numericId
								);
							}}
							disabled={loadingPages || pages.length === 0}
						>
							{pages.length === 0 ? (
								<option value="">No pages yet</option>
							) : (
								pages.map((pg, idx) => {
									const pid = pg.page_id ?? pg.id;
									return (
										<option key={pid} value={pid}>
											{pg.title || `Page ${idx + 1}`}
										</option>
									);
								})
							)}
						</select>
					</label>

					{/* create a new page (owner only) */}
					{canEdit && (
						<button
							type="button"
							className="create-page-btn"
							onClick={() => setShowNewPageForm((prev) => !prev)}
						>
							+ New Page
						</button>
					)}

					{/* toggle canvas edit mode (owner only) */}
					{canEdit && (
						<button type="button" onClick={() => setIsEditing((prev) => !prev)}>
							{isEditing ? "Done Editing" : "Edit Canvas"}
						</button>
					)}
				</div>
			</div>

			{/* components spawner toolbar shown while editing */}
			{canEdit && isEditing && activePageId && (
				<div
					className="block-spawner"
					role="toolbar"
					aria-label="Add page components"
				>
					<span className="block-spawner-label">Add Block:</span>
					{BLOCK_TEMPLATES.map((tpl) => (
						<button
							key={tpl.type}
							type="button"
							onClick={() => handleAddBlock(tpl)}
						>
							{tpl.label}
						</button>
					))}
					{selectedComponentId && (
						<button type="button" onClick={handleDeleteSelectedBlock}>
							Delete Selected
						</button>
					)}
				</div>
			)}

			{/* inline new-page creation form */}
			{canEdit && showNewPageForm && (
				<form className="new-page-form" onSubmit={handleCreatePage}>
					<input
						type="text"
						value={newPageTitle}
						onChange={(e) => setNewPageTitle(e.target.value)}
						placeholder="New page title (e.g., Moodboard or Notes)"
						autoFocus
					/>
					<label className="new-page-public-toggle">
						<input
							type="checkbox"
							checked={newPagePublic}
							onChange={(e) => setNewPagePublic(e.target.checked)}
						/>
						<span>Public</span>
					</label>
					<button type="submit" disabled={creatingPage}>
						{creatingPage ? "Creating..." : "Create Page"}
					</button>
					<button
						type="button"
						onClick={() => {
							setShowNewPageForm(false);
							setNewPageTitle("");
						}}
					>
						Cancel
					</button>
				</form>
			)}

			{statusMessage && <p className="status-text">{statusMessage}</p>}
			{errorMessage && <p className="error-text">{errorMessage}</p>}

			{loadingPages || loadingComponents ? (
				<p className="status-text">Loading canvas...</p>
			) : pages.length === 0 ? (
				<div className="empty-pages-state">
					<p className="status-text">You do not have any pages yet.</p>
					{canEdit && (
						<button
							type="button"
							className="create-page-btn"
							onClick={() => setShowNewPageForm(true)}
						>
							+ Create Your First Page
						</button>
					)}
				</div>
			) : (
				<CanvasBoard
					pageId={activePageId}
					components={components}
					isEditing={canEdit && isEditing}
					selectedId={canEdit ? selectedComponentId : null}
					onSelect={canEdit ? setSelectedComponentId : undefined}
					user={activeUserForCanvas}
					onUpdateComponent={canEdit ? handleUpdateComponent : undefined}
					onCommitComponent={canEdit ? handleUpdateComponent : undefined}
				/>
			)}
		</section>
	);
}