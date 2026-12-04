import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// ProfileNavBlock lets visitors or page owners navigate to a user's pages
export default function ProfileNavBlock({
	component,
	contentData = {},
	isEditing = false,
	onUpdate,
	user = null,
}) {
	const navigate = useNavigate();

	const {
		targetUsername = "",
		pages = [],
		bgColor = "#ffffff",
		textColor = "#1e1e24",
		accentColor = "#6c63ff",
	} = contentData;

	const compId = String(component?.component_id ?? component?.id ?? "");

	// use explicit targetUsername when set; otherwise fall back to active user's username
	const cleanUsername = String(targetUsername || user?.username || "")
		.replace(/^@/, "")
		.trim();

	const [prevCompId, setPrevCompId] = useState(compId);
	const [isEditingNav, setIsEditingNav] = useState(false);
	const [draftUsername, setDraftUsername] = useState(cleanUsername);
	const [localSavedUsername, setLocalSavedUsername] = useState(null);

	// reset local draft username during render only when switching blocks
	if (prevCompId !== compId) {
		setPrevCompId(compId);
		setDraftUsername(cleanUsername);
		setLocalSavedUsername(null);
		setIsEditingNav(false);
	}

	const displayedUsername =
		localSavedUsername !== null ? localSavedUsername : cleanUsername;
	const showEditor = isEditing && isEditingNav;

	// navigate to /profile?creator=<username> so Profile loads that user's pages
	const handleOpenPages = (e) => {
		if (e) {
			e.preventDefault();
			e.stopPropagation();
		}
		const destination = displayedUsername
			? `/profile?creator=${encodeURIComponent(displayedUsername)}`
			: "/profile";
		navigate(destination);
	};

	// save customized target username on the nav block
	const handleSave = (e) => {
		e.preventDefault();
		e.stopPropagation();
		const cleaned = draftUsername.trim().replace(/^@/, "");
		setLocalSavedUsername(cleaned);
		setIsEditingNav(false);
		onUpdate?.({
			content_data: {
				...contentData,
				targetUsername: cleaned,
			},
		});
	};

	const stopCanvasEvent = (e) => {
		e.stopPropagation();
	};

	return (
		<nav
			aria-label="Profile navigation block"
			className="breeze-profile-nav-block"
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "10px 12px",
				boxSizing: "border-box",
				borderRadius: "10px",
				border: `1px solid ${accentColor}33`,
				display: "flex",
				flexDirection: "column",
				justifyContent: "center",
				gap: "8px",
				overflow: "hidden",
			}}
		>
			{showEditor ? (
				<form
					onSubmit={handleSave}
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					style={{
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						fontSize: "11px",
					}}
				>
					<label style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
						<span>Target Username</span>
						<input
							type="text"
							value={draftUsername}
							onChange={(e) => {
								e.stopPropagation();
								setDraftUsername(e.target.value);
							}}
							onKeyDown={stopCanvasEvent}
							placeholder="username"
							style={{ padding: "3px 6px", fontSize: "11px" }}
						/>
					</label>

					<div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setDraftUsername(displayedUsername);
								setIsEditingNav(false);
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
						<span style={{ fontSize: "11px", fontWeight: "bold", opacity: 0.75 }}>
							{displayedUsername
								? `@${displayedUsername}'s Pages`
								: "User Pages"}
						</span>

						{isEditing && (
							<button
								type="button"
								onPointerDown={stopCanvasEvent}
								onMouseDown={stopCanvasEvent}
								onClick={(e) => {
									e.stopPropagation();
									setDraftUsername(displayedUsername);
									setIsEditingNav(true);
								}}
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

					<div>
						<button
							type="button"
							onPointerDown={stopCanvasEvent}
							onMouseDown={stopCanvasEvent}
							onClick={handleOpenPages}
							style={{
								fontSize: "12px",
								fontWeight: "bold",
								color: "#ffffff",
								backgroundColor: accentColor,
								padding: "5px 12px",
								borderRadius: "6px",
								border: "none",
								cursor: "pointer",
							}}
						>
							Pages (
							{Array.isArray(pages) && pages.length > 0 ? pages.length : "Open"})
						</button>
					</div>
				</>
			)}
		</nav>
	);
}