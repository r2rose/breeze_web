import React, { useState } from "react";

/**
 * Spotlight highlight block for featuring a key note, quote, or pinned moment
 * on a profile or scrapbook canvas. Supports inline editing in edit mode.
 *
 * @param {Object} props
 * @param {Object} props.contentData - Stored `content_data` JSON for this highlight block
 * @param {boolean} props.isEditing - Whether canvas edit mode is active
 * @param {boolean} props.isSelected - Whether this block is currently selected
 * @param {Function} props.onUpdate - Callback `(patch) => void` to update `content_data`
 */
export default function HighlightBlock({
	contentData = {},
	isEditing = false,
	isSelected = false,
	onUpdate,
}) {
	const {
		badge = "Featured",
		headline = "Spotlight Note",
		subtext = "Highlight a favorite moment, sketch, or quote right on your page.",
		tag = "#highlight",
		bgColor = "#fffaf0",
		textColor = "#1e1e24",
		accentColor = "#f59e0b",
	} = contentData;

	const [isEditingHighlight, setIsEditingHighlight] = useState(false);
	const [draft, setDraft] = useState({
		badge,
		headline,
		subtext,
		tag,
	});

	// Hide editor automatically if edit mode turns off or selection moves away
	const showEditor = isEditing && isSelected && isEditingHighlight;

	/**
	 * Opens inline editor seeded with the latest saved highlight values.
	 */
	const openEditor = (e) => {
		e.stopPropagation();
		setDraft({ badge, headline, subtext, tag });
		setIsEditingHighlight(true);
	};

	/**
	 * Updates one draft field inside the highlight editor form.
	 */
	const handleDraftChange = (field, value) => {
		setDraft((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	/**
	 * Saves updated highlight fields into `content_data` and closes the editor.
	 */
	const saveHighlight = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsEditingHighlight(false);
		onUpdate?.({
			content_data: {
				...contentData,
				badge: draft.badge.trim() || "Featured",
				headline: draft.headline.trim() || "Spotlight Note",
				subtext: draft.subtext,
				tag: draft.tag.trim(),
			},
		});
	};

	return (
		<div
			className="breeze-highlight-block"
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "12px",
				boxSizing: "border-box",
				borderRadius: "10px",
				borderLeft: `5px solid ${accentColor}`,
				borderTop: "1px solid rgba(0, 0, 0, 0.06)",
				borderRight: "1px solid rgba(0, 0, 0, 0.06)",
				borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				gap: "6px",
				overflow: "hidden",
			}}
		>
			{showEditor ? (
				<form
					onSubmit={saveHighlight}
					// Stop pointer propagation so form controls do not trigger CanvasBoard drag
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
					<div style={{ display: "flex", gap: "4px" }}>
						<input
							type="text"
							value={draft.badge}
							onChange={(e) => handleDraftChange("badge", e.target.value)}
							placeholder="Badge"
							style={{ width: "80px", padding: "3px 5px", fontSize: "11px" }}
						/>
						<input
							type="text"
							value={draft.tag}
							onChange={(e) => handleDraftChange("tag", e.target.value)}
							placeholder="#tag"
							style={{ flex: 1, minWidth: 0, padding: "3px 5px", fontSize: "11px" }}
						/>
					</div>

					<input
						type="text"
						value={draft.headline}
						onChange={(e) => handleDraftChange("headline", e.target.value)}
						placeholder="Headline"
						style={{ padding: "3px 5px", fontSize: "11px" }}
					/>

					<textarea
						rows={2}
						value={draft.subtext}
						onChange={(e) => handleDraftChange("subtext", e.target.value)}
						placeholder="Supporting note"
						style={{ padding: "3px 5px", fontSize: "11px", resize: "none" }}
					/>

					<div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "auto" }}>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setIsEditingHighlight(false);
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
					<div
						style={{
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "6px",
						}}
					>
						<span
							style={{
								fontSize: "10px",
								fontWeight: "bold",
								textTransform: "uppercase",
								letterSpacing: "0.04em",
								backgroundColor: accentColor,
								color: "#ffffff",
								padding: "2px 7px",
								borderRadius: "999px",
							}}
						>
							{badge}
						</span>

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
								}}
							>
								Edit
							</button>
						)}
					</div>

					<div
						style={{
							fontSize: "15px",
							fontWeight: "bold",
							lineHeight: 1.25,
							overflow: "hidden",
							textOverflow: "ellipsis",
						}}
					>
						{headline}
					</div>

					<p
						style={{
							margin: 0,
							fontSize: "12px",
							lineHeight: 1.35,
							opacity: 0.85,
							flex: 1,
							overflow: "hidden",
						}}
					>
						{subtext}
					</p>

					{tag && (
						<div style={{ fontSize: "11px", opacity: 0.65, fontWeight: 500 }}>
							{tag}
						</div>
					)}
				</>
			)}
		</div>
	);
}