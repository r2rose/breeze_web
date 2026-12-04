import React, { useState } from "react";

// ProfileCardBlock renders the user's real display name, @username, avatar, and bio
export default function ProfileCardBlock({
	component,
	contentData = {},
	isEditing = false,
	onUpdate,
	user = null,
}) {
	// read display name and username from live user object first, falling back to contentData if needed
	const resolvedDisplayName =
		user?.display_name ||
		user?.displayName ||
		user?.name ||
		user?.full_name ||
		contentData.displayName ||
		user?.username ||
		"Display Name";

	const resolvedUsername = String(
		user?.username || contentData.username || "username"
	)
		.replace(/^@/, "")
		.trim();

	const {
		bio = "Artist & scrapbooker",
		avatarUrl = "",
		bgColor = "#ffffff",
		textColor = "#1e1e24",
		accentColor = "#6c63ff",
	} = contentData;

	const compId = String(component?.component_id ?? component?.id ?? "");

	const [prevCompId, setPrevCompId] = useState(compId);
	const [isEditingCard, setIsEditingCard] = useState(false);
	const [draftBio, setDraftBio] = useState(bio);
	const [localSavedBio, setLocalSavedBio] = useState(null);
	const [draftAvatarUrl, setDraftAvatarUrl] = useState(avatarUrl);
	const [localSavedAvatarUrl, setLocalSavedAvatarUrl] = useState(null);
	const [uploadError, setUploadError] = useState("");
	const [avatarLoadError, setAvatarLoadError] = useState(false);

	// reset local draft fields during render only when switching to a different block
	if (prevCompId !== compId) {
		setPrevCompId(compId);
		setDraftBio(bio);
		setLocalSavedBio(null);
		setDraftAvatarUrl(avatarUrl);
		setLocalSavedAvatarUrl(null);
		setUploadError("");
		setAvatarLoadError(false);
		setIsEditingCard(false);
	}

	const displayedBio = localSavedBio !== null ? localSavedBio : bio;
	const displayedAvatarUrl =
		localSavedAvatarUrl !== null ? localSavedAvatarUrl : avatarUrl;
	const showEditor = isEditing && isEditingCard;

	// upload avatar image file into base64 data URL
	const handleAvatarUpload = (e) => {
		e.stopPropagation();
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			setUploadError("Please choose an image file.");
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				setUploadError("");
				setDraftAvatarUrl(reader.result);
				setAvatarLoadError(false);
			}
		};
		reader.onerror = () => setUploadError("Could not read image file.");
		reader.readAsDataURL(file);
	};

	// save bio and avatar updates while keeping display name & username synced to actual user
	const saveProfileFields = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsEditingCard(false);
		setAvatarLoadError(false);
		setLocalSavedBio(draftBio);
		setLocalSavedAvatarUrl(draftAvatarUrl);

		onUpdate?.({
			content_data: {
				...contentData,
				displayName: resolvedDisplayName,
				username: resolvedUsername,
				bio: draftBio,
				avatarUrl: draftAvatarUrl,
			},
		});
	};

	const initials = (resolvedDisplayName || "U")
		.split(" ")
		.filter(Boolean)
		.map((part) => part[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();

	const activeAvatar = showEditor ? draftAvatarUrl : displayedAvatarUrl;
	const showImg = Boolean(activeAvatar) && !avatarLoadError;

	const stopCanvasEvent = (e) => {
		e.stopPropagation();
	};

	return (
		<div
			className="breeze-profile-card"
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "14px",
				boxSizing: "border-box",
				borderRadius: "10px",
				border: `1px solid ${accentColor}33`,
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				overflow: "hidden",
				position: "relative",
			}}
		>
			{showEditor ? (
				<form
					onSubmit={saveProfileFields}
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					style={{
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						fontSize: "12px",
					}}
				>
					<div style={{ fontWeight: "bold", fontSize: "13px" }}>
						{resolvedDisplayName}{" "}
						<span style={{ fontWeight: "normal", opacity: 0.7 }}>
							@{resolvedUsername}
						</span>
					</div>

					<label style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
						<span>Upload Avatar</span>
						<input
							type="file"
							accept="image/*"
							onChange={handleAvatarUpload}
							style={{ fontSize: "11px" }}
						/>
					</label>

					{uploadError && (
						<div style={{ color: "#b91c1c", fontSize: "11px" }}>
							{uploadError}
						</div>
					)}

					<textarea
						rows={2}
						value={draftBio}
						onChange={(e) => setDraftBio(e.target.value)}
						onKeyDown={stopCanvasEvent}
						placeholder="Short bio"
						style={{ padding: "4px 6px", fontSize: "12px", resize: "none" }}
					/>

					<div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setDraftBio(displayedBio);
								setDraftAvatarUrl(displayedAvatarUrl);
								setUploadError("");
								setIsEditingCard(false);
							}}
							style={{ fontSize: "11px", padding: "3px 8px" }}
						>
							Cancel
						</button>
						<button
							type="submit"
							style={{
								fontSize: "11px",
								padding: "3px 8px",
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
					<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
						{showImg ? (
							<img
								src={activeAvatar}
								alt={`${resolvedDisplayName} avatar`}
								draggable={false}
								onError={() => setAvatarLoadError(true)}
								style={{
									width: "48px",
									height: "48px",
									borderRadius: "50%",
									objectFit: "cover",
									border: `2px solid ${accentColor}`,
									flexShrink: 0,
								}}
							/>
						) : (
							<div
								style={{
									width: "48px",
									height: "48px",
									borderRadius: "50%",
									backgroundColor: accentColor,
									color: "#ffffff",
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									fontWeight: "bold",
									fontSize: "16px",
									flexShrink: 0,
								}}
							>
								{initials}
							</div>
						)}

						<div style={{ minWidth: 0, flex: 1 }}>
							<div
								style={{
									fontWeight: "bold",
									fontSize: "16px",
									whiteSpace: "nowrap",
									overflow: "hidden",
									textOverflow: "ellipsis",
								}}
							>
								{resolvedDisplayName}
							</div>
							<div
								style={{
									fontSize: "12px",
									opacity: 0.7,
									whiteSpace: "nowrap",
									overflow: "hidden",
									textOverflow: "ellipsis",
								}}
							>
								@{resolvedUsername}
							</div>
						</div>

						{isEditing && (
							<button
								type="button"
								onPointerDown={stopCanvasEvent}
								onMouseDown={stopCanvasEvent}
								onClick={(e) => {
									e.stopPropagation();
									setDraftBio(displayedBio);
									setDraftAvatarUrl(displayedAvatarUrl);
									setUploadError("");
									setIsEditingCard(true);
								}}
								style={{
									fontSize: "11px",
									padding: "3px 8px",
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

					<p
						style={{
							margin: "8px 0 0",
							fontSize: "13px",
							lineHeight: 1.4,
							overflow: "hidden",
							display: "-webkit-box",
							WebkitLineClamp: 2,
							WebkitBoxOrient: "vertical",
						}}
					>
						{displayedBio}
					</p>
				</>
			)}
		</div>
	);
}