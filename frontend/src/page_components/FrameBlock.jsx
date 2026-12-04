import React, { useState } from "react";

export default function FrameBlock({
	component,
	contentData = {},
	isEditing = false,
	isSelected = false,
	onUpdate,
}) {
	// read frame preset, colors, image url, caption, and border metrics with defaults
	const {
		frameStyle = "polaroid",
		frameColor = "#ffffff",
		borderColor = "#2c2c36",
		accentColor = "#6c63ff",
		borderWidth = 3,
		innerBgColor = "#f6f6fa",
		caption = "",
		imageUrl = "",
		cornerRadius = 6,
	} = contentData;

	// normalize block id so switching blocks is detected accurately
	const compId = component?.component_id ?? component?.id ?? "";

	// tracks whether the inline frame style/image form is open
	const [isEditingFrame, setIsEditingFrame] = useState(false);

	// holds draft edits while tweaking frame style, colors, image, or caption
	const [draft, setDraft] = useState({
		frameStyle,
		frameColor,
		borderColor,
		caption,
		imageUrl,
	});

	// tracks file upload validation/reader errors and whether image rendering failed
	const [uploadError, setUploadError] = useState("");
	const [imgError, setImgError] = useState(false);

	// sync draft fields and reset error flags during render whenever block id or saved frame props change
	// (avoids calling setState synchronously inside a useEffect)
	const syncKey = `${compId}::${frameStyle}::${frameColor}::${borderColor}::${caption}::${imageUrl}`;
	const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

	if (syncKey !== prevSyncKey) {
		setPrevSyncKey(syncKey);
		setDraft({
			frameStyle,
			frameColor,
			borderColor,
			caption,
			imageUrl,
		});
		setUploadError("");
		setImgError(false);
		setIsEditingFrame(false);
	}

	// show editor only when canvas edit mode is on, this block is selected, and frame editor is open
	const showEditor = isEditing && isSelected && isEditingFrame;

	// open editor form populated with current saved values
	const openEditor = (e) => {
		e.stopPropagation();
		setDraft({
			frameStyle,
			frameColor,
			borderColor,
			caption,
			imageUrl,
		});
		setUploadError("");
		setIsEditingFrame(true);
	};

	// update a single field inside the draft object
	const handleDraftChange = (field, value) => {
		setDraft((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	// convert uploaded frame image file into a base64 data url for persistence in content_data
	const handleFrameImageUpload = (e) => {
		e.stopPropagation();
		const file = e.target.files?.[0];
		if (!file) return;

		// reject non-image files
		if (!file.type.startsWith("image/")) {
			setUploadError("Please select an image file.");
			return;
		}

		// enforce 2 mb max size for frame artwork
		if (file.size > 2 * 1024 * 1024) {
			setUploadError("Image must be under 2 MB.");
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				setUploadError("");
				setImgError(false);
				setDraft((prev) => ({
					...prev,
					imageUrl: reader.result,
				}));
			}
		};
		reader.onerror = () => {
			setUploadError("Failed to read image file.");
		};
		reader.readAsDataURL(file);
	};

	// commit draft frame properties upward to BlockRenderer / backend
	const saveFrameSettings = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsEditingFrame(false);
		setImgError(false);
		onUpdate?.({
			content_data: {
				...contentData,
				frameStyle: draft.frameStyle,
				frameColor: draft.frameColor,
				borderColor: draft.borderColor,
				caption: draft.caption,
				imageUrl: draft.imageUrl || "",
			},
		});
	};

	// show draft values while editing for live preview, otherwise use saved values
	const activeStyle = showEditor ? draft.frameStyle : frameStyle;
	const activeFrameColor = showEditor ? draft.frameColor : frameColor;
	const activeBorderColorRaw = showEditor ? draft.borderColor : borderColor;
	const activeCaption = showEditor ? draft.caption : caption;
	const activeImage = showEditor ? draft.imageUrl : imageUrl;

	// derive visual styling from the selected frame preset
	const isPolaroid = activeStyle === "polaroid";
	const isDashed = activeStyle === "dashed";
	const isFilm = activeStyle === "film";

	const outerBorderStyle = isDashed ? "dashed" : "solid";
	const outerBg = isFilm ? "#18181d" : activeFrameColor;
	const activeBorderColor = isFilm ? accentColor : activeBorderColorRaw;

	return (
		<div
			className={`breeze-frame-block breeze-frame-${activeStyle}`}
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: outerBg,
				border: `${borderWidth}px ${outerBorderStyle} ${activeBorderColor}`,
				borderRadius: `${cornerRadius}px`,
				// polaroid frames have extra bottom padding for a classic instant photo look
				paddingTop: `${isPolaroid ? 12 : 10}px`,
				paddingRight: `${isPolaroid ? 12 : 10}px`,
				paddingBottom: `${isPolaroid ? 28 : 10}px`,
				paddingLeft: `${isPolaroid ? 12 : 10}px`,
				boxSizing: "border-box",
				display: "flex",
				flexDirection: "column",
				position: "relative",
				boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
			}}
		>
			{showEditor ? (
				// prevent pointerDown bubbling so form interactions don't start a canvas drag
				<form
					onSubmit={saveFrameSettings}
					onPointerDown={(e) => e.stopPropagation()}
					style={{
						flex: 1,
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						fontSize: "11px",
						backgroundColor: "#ffffff",
						color: "#1e1e24",
						padding: "8px",
						borderRadius: "4px",
						overflow: "auto",
					}}
				>
					{/* frame style dropdown */}
					<label style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
						<span>Style</span>
						<select
							value={draft.frameStyle}
							onChange={(e) => handleDraftChange("frameStyle", e.target.value)}
							style={{ padding: "3px 4px", fontSize: "11px" }}
						>
							<option value="polaroid">Polaroid</option>
							<option value="classic">Classic</option>
							<option value="dashed">Dashed Mat</option>
							<option value="film">Film Border</option>
						</select>
					</label>

					{/* frame fill and outer border color pickers */}
					<div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
						<label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
							<span>Frame</span>
							<input
								type="color"
								value={draft.frameColor}
								onChange={(e) => handleDraftChange("frameColor", e.target.value)}
							/>
						</label>
						<label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
							<span>Border</span>
							<input
								type="color"
								value={draft.borderColor}
								onChange={(e) => handleDraftChange("borderColor", e.target.value)}
							/>
						</label>
					</div>

					{/* upload an image file into the inner mat */}
					<label style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
						<span>Upload Image into Frame</span>
						<input
							type="file"
							accept="image/*"
							onChange={handleFrameImageUpload}
							style={{ fontSize: "11px" }}
						/>
					</label>

					{/* button to clear the currently drafted frame image */}
					{draft.imageUrl && (
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								handleDraftChange("imageUrl", "");
							}}
							style={{
								alignSelf: "flex-start",
								padding: "2px 6px",
								fontSize: "11px",
							}}
						>
							Remove Image
						</button>
					)}

					{/* display upload errors if any */}
					{uploadError && (
						<div style={{ color: "#b91c1c", fontSize: "11px" }}>
							{uploadError}
						</div>
					)}

					{/* optional caption input */}
					<label style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
						<span>Label / Caption</span>
						<input
							type="text"
							value={draft.caption}
							onChange={(e) => handleDraftChange("caption", e.target.value)}
							placeholder="Optional frame label"
							style={{ padding: "3px 6px", fontSize: "11px" }}
						/>
					</label>

					{/* cancel and save action buttons */}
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
								setDraft({
									frameStyle,
									frameColor,
									borderColor,
									caption,
									imageUrl,
								});
								setIsEditingFrame(false);
							}}
							style={{ padding: "3px 8px", fontSize: "11px" }}
						>
							Cancel
						</button>
						<button
							type="submit"
							style={{
								padding: "3px 8px",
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
					{/* inner opening where uploaded artwork sits */}
					<div
						style={{
							flex: 1,
							width: "100%",
							minHeight: 0,
							backgroundColor: innerBgColor,
							border: `1px solid ${activeBorderColor}40`,
							borderRadius: `${Math.max(2, cornerRadius - 2)}px`,
							position: "relative",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							overflow: "hidden",
						}}
					>
						{activeImage && !imgError ? (
							<img
								src={activeImage}
								alt={activeCaption || "Framed artwork"}
								draggable={false}
								onError={() => setImgError(true)}
								style={{
									width: "100%",
									height: "100%",
									objectFit: "cover",
									display: "block",
								}}
							/>
						) : null}

						{/* style button lets selected blocks open frame settings in edit mode */}
						{isEditing && isSelected && (
							<button
								type="button"
								onPointerDown={(e) => e.stopPropagation()}
								onClick={openEditor}
								style={{
									position: "absolute",
									top: "6px",
									right: "6px",
									zIndex: 3,
									fontSize: "11px",
									padding: "2px 7px",
									borderRadius: "4px",
									border: "1px solid #d0d0dc",
									backgroundColor: "#ffffff",
									color: "#1e1e24",
									cursor: "pointer",
								}}
							>
								Style
							</button>
						)}
					</div>

					{/* optional caption text beneath the inner window */}
					{activeCaption && (
						<div
							style={{
								marginTop: "6px",
								fontSize: "12px",
								textAlign: "center",
								color: isFilm ? "#f4f4f8" : "#1e1e24",
								whiteSpace: "nowrap",
								overflow: "hidden",
								textOverflow: "ellipsis",
							}}
						>
							{activeCaption}
						</div>
					)}
				</>
			)}
		</div>
	);
}