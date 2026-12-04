import React, { useState } from "react";

// prepend https:// when a user types a bare domain like "example.com"
// while leaving http(s):// urls and relative "/" paths as-is
function normalizeExternalUrl(rawUrl) {
	const trimmed = String(rawUrl || "").trim();
	if (!trimmed) return "https://example.com";
	if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
		return trimmed;
	}
	return `https://${trimmed}`;
}

export default function LinkBlock({
	component,
	contentData = {},
	isEditing = false,
	isSelected = false,
	onUpdate,
}) {
	// read saved link properties and card colors with sensible defaults
	const {
		title = "Saved Link",
		url = "https://example.com",
		description = "Add a short note or link destination.",
		openInNewTab = true,
		bgColor = "#ffffff",
		textColor = "#1e1e24",
		accentColor = "#6c63ff",
	} = contentData;

	const compId = component?.component_id ?? component?.id ?? "";

	// tracks whether the inline link editor form is open
	const [isEditingLink, setIsEditingLink] = useState(false);

	// holds draft edits while modifying link title, url, description, or new-tab setting
	const [draft, setDraft] = useState({
		title,
		url,
		description,
		openInNewTab,
	});

	// sync draft fields during render whenever block id or saved link fields change
	// (avoids calling setState synchronously inside a useEffect)
	const syncKey = `${compId}::${title}::${url}::${description}::${Boolean(openInNewTab)}`;
	const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

	if (syncKey !== prevSyncKey) {
		setPrevSyncKey(syncKey);
		setDraft({ title, url, description, openInNewTab });
		setIsEditingLink(false);
	}

	// only display editor when canvas edit mode is active, this block is selected, and link editor is open
	const showEditor = isEditing && isSelected && isEditingLink;
	const resolvedHref = normalizeExternalUrl(url);

	// open link editor with current saved values
	const openEditor = (e) => {
		e.stopPropagation();
		setDraft({ title, url, description, openInNewTab });
		setIsEditingLink(true);
	};

	// update a single field (`title`, `url`, `description`, or `openInNewTab`) inside draft
	const handleDraftChange = (field, value) => {
		setDraft((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	// normalize the url and commit updated link fields into content_data
	const saveLink = (e) => {
		e.preventDefault();
		e.stopPropagation();
		const normalizedUrl = normalizeExternalUrl(draft.url);
		setIsEditingLink(false);
		onUpdate?.({
			content_data: {
				...contentData,
				title: draft.title.trim() || "Saved Link",
				url: normalizedUrl,
				description: draft.description,
				openInNewTab: Boolean(draft.openInNewTab),
			},
		});
	};

	// clicking the card in view mode opens the url in a new tab or current tab
	const handleViewClick = (e) => {
		if (isEditing) {
			e.preventDefault();
			return;
		}
		e.stopPropagation();
		if (openInNewTab) {
			window.open(resolvedHref, "_blank", "noopener,noreferrer");
		} else {
			window.location.assign(resolvedHref);
		}
	};

	return (
		<div
			className="breeze-link-block"
			onClick={!isEditing && !showEditor ? handleViewClick : undefined}
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "12px",
				boxSizing: "border-box",
				borderRadius: "10px",
				border: "1px solid #e2e2ec",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				gap: "6px",
				overflow: "hidden",
				cursor: !isEditing && !showEditor ? "pointer" : "default",
			}}
		>
			{showEditor ? (
				// stop pointerDown propagation so form inputs don't trigger a canvas drag
				<form
					onSubmit={saveLink}
					onPointerDown={(e) => e.stopPropagation()}
					style={{
						flex: 1,
						display: "flex",
						flexDirection: "column",
						gap: "5px",
						fontSize: "11px",
						overflow: "auto",
					}}
				>
					{/* link title input */}
					<input
						type="text"
						value={draft.title}
						onChange={(e) => handleDraftChange("title", e.target.value)}
						placeholder="Link title"
						style={{ padding: "3px 5px", fontSize: "11px" }}
					/>

					{/* destination url input */}
					<input
						type="text"
						value={draft.url}
						onChange={(e) => handleDraftChange("url", e.target.value)}
						placeholder="https://..."
						style={{ padding: "3px 5px", fontSize: "11px" }}
					/>

					{/* short note / description input */}
					<input
						type="text"
						value={draft.description}
						onChange={(e) => handleDraftChange("description", e.target.value)}
						placeholder="Short description"
						style={{ padding: "3px 5px", fontSize: "11px" }}
					/>

					{/* toggle for opening in a new tab */}
					<label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
						<input
							type="checkbox"
							checked={draft.openInNewTab}
							onChange={(e) => handleDraftChange("openInNewTab", e.target.checked)}
						/>
						<span>Open in new tab</span>
					</label>

					{/* cancel and save buttons */}
					<div
						style={{
							display: "flex",
							gap: "6px",
							justifyContent: "flex-end",
							marginTop: "auto",
						}}
					>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setIsEditingLink(false);
							}}
							style={{ padding: "2px 7px", fontSize: "11px" }}
						>
							Cancel
						</button>
						<button
							type="submit"
							style={{
								padding: "2px 8px",
								fontSize: "11px",
								backgroundColor: accentColor,
								color: "#ffffff",
								border: "none",
								borderRadius: "4px",
							}}
						>
							Save
						</button>
					</div>
				</form>
			) : (
				<>
					{/* header row with link anchor and optional edit button */}
					<div
						style={{
							display: "flex",
							alignItems: "flex-start",
							justifyContent: "space-between",
							gap: "6px",
						}}
					>
						<a
							href={resolvedHref}
							target={openInNewTab ? "_blank" : "_self"}
							rel={openInNewTab ? "noopener noreferrer" : undefined}
							// prevent opening the link while dragging or selecting blocks in edit mode
							onClick={(e) => {
								if (isEditing) {
									e.preventDefault();
								} else {
									e.stopPropagation();
								}
							}}
							style={{
								color: accentColor,
								fontWeight: "bold",
								fontSize: "14px",
								textDecoration: "none",
								lineHeight: 1.3,
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
							}}
						>
							{title} ↗
						</a>

						{/* edit button only appears when block is selected in edit mode */}
						{isEditing && isSelected && (
							<button
								type="button"
								onPointerDown={(e) => e.stopPropagation()}
								onClick={openEditor}
								style={{
									fontSize: "10px",
									padding: "2px 6px",
									borderRadius: "4px",
									border: "1px solid #d0d0dc",
									background: "#ffffff",
									color: "#1e1e24",
									cursor: "pointer",
									flexShrink: 0,
								}}
							>
								Edit
							</button>
						)}
					</div>

					{/* optional description text */}
					<p
						style={{
							margin: 0,
							fontSize: "12px",
							lineHeight: 1.35,
							opacity: 0.85,
							overflow: "hidden",
							flex: 1,
						}}
					>
						{description}
					</p>

					{/* normalized destination url footer */}
					<div
						style={{
							fontSize: "11px",
							opacity: 0.65,
							whiteSpace: "nowrap",
							overflow: "hidden",
							textOverflow: "ellipsis",
						}}
					>
						{resolvedHref}
					</div>
				</>
			)}
		</div>
	);
}