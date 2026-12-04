import React, { useState } from "react";

// ImageCardBlock supports uploading a local image file or pasting an image URL on the canvas
export default function ImageCardBlock({
	component,
	contentData = {},
	isEditing = false,
	onUpdate,
}) {
	const {
		imageUrl = "",
		alt = "Canvas image",
		objectFit = "cover",
		borderRadius = 8,
	} = contentData;

	const compId = String(component?.component_id ?? component?.id ?? "");

	const [prevCompId, setPrevCompId] = useState(compId);
	// open editor automatically when a brand-new empty image block is added in edit mode
	const [isEditingImage, setIsEditingImage] = useState(() => !imageUrl);
	const [draftUrl, setDraftUrl] = useState(imageUrl);
	const [localSavedUrl, setLocalSavedUrl] = useState(imageUrl || "");
	const [uploadError, setUploadError] = useState("");
	const [imgError, setImgError] = useState(false);

	// reset local editor state during render only when switching to a different block
	if (prevCompId !== compId) {
		setPrevCompId(compId);
		setDraftUrl(imageUrl);
		setLocalSavedUrl(imageUrl || "");
		setUploadError("");
		setImgError(false);
		setIsEditingImage(!imageUrl);
	}

	const activeImageUrl = localSavedUrl || imageUrl;
	const showEditor = isEditing && isEditingImage;

	// read selected local file as data URL, show immediately, and save via onUpdate
	const handleFileChange = (e) => {
		e.stopPropagation();
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			setUploadError("Please select an image file.");
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				const dataUrl = reader.result;
				setUploadError("");
				setImgError(false);
				setDraftUrl(dataUrl);
				setLocalSavedUrl(dataUrl);
				setIsEditingImage(false);
				onUpdate?.({
					content_data: {
						...contentData,
						imageUrl: dataUrl,
					},
				});
			}
		};
		reader.onerror = () => setUploadError("Could not read image file.");
		reader.readAsDataURL(file);
	};

	// save typed/pasted image URL and display it right away
	const handleSaveUrl = (e) => {
		e.preventDefault();
		e.stopPropagation();
		const cleanedUrl = draftUrl.trim();
		setImgError(false);
		setLocalSavedUrl(cleanedUrl);
		setIsEditingImage(false);
		onUpdate?.({
			content_data: {
				...contentData,
				imageUrl: cleanedUrl,
			},
		});
	};

	const stopCanvasEvent = (e) => {
		e.stopPropagation();
	};

	return (
		<div
			className="breeze-image-block"
			onDoubleClick={(e) => {
				e.stopPropagation();
				if (!isEditing) return;
				setDraftUrl(activeImageUrl);
				setIsEditingImage(true);
			}}
			style={{
				width: "100%",
				height: "100%",
				boxSizing: "border-box",
				borderRadius: `${borderRadius}px`,
				overflow: "hidden",
				position: "relative",
				backgroundColor: "#f4f4f8",
				border: "1px dashed #c7c7d9",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
			}}
		>
			{showEditor ? (
				<form
					onSubmit={handleSaveUrl}
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					onClick={stopCanvasEvent}
					style={{
						width: "100%",
						height: "100%",
						padding: "10px",
						boxSizing: "border-box",
						background: "#ffffff",
						color: "#1e1e24",
						display: "flex",
						flexDirection: "column",
						justifyContent: "center",
						gap: "6px",
						fontSize: "11px",
					}}
				>
					<label style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
						<span>Upload Image</span>
						<input
							type="file"
							accept="image/*"
							onPointerDown={stopCanvasEvent}
							onMouseDown={stopCanvasEvent}
							onChange={handleFileChange}
							style={{ fontSize: "11px" }}
						/>
					</label>

					<input
						type="text"
						value={draftUrl}
						onPointerDown={stopCanvasEvent}
						onMouseDown={stopCanvasEvent}
						onChange={(e) => {
							e.stopPropagation();
							setDraftUrl(e.target.value);
						}}
						onKeyDown={stopCanvasEvent}
						placeholder="Or paste image URL..."
						style={{ padding: "4px 6px", fontSize: "11px" }}
					/>

					{uploadError && (
						<div style={{ color: "#b91c1c" }}>{uploadError}</div>
					)}

					<div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setDraftUrl(activeImageUrl);
								setIsEditingImage(false);
							}}
						>
							Cancel
						</button>
						<button type="submit">Save</button>
					</div>
				</form>
			) : activeImageUrl && !imgError ? (
				<>
					<img
						src={activeImageUrl}
						alt={alt}
						draggable={false}
						onError={() => setImgError(true)}
						style={{
							width: "100%",
							height: "100%",
							objectFit,
							display: "block",
						}}
					/>
					{isEditing && (
						<button
							type="button"
							onPointerDown={stopCanvasEvent}
							onMouseDown={stopCanvasEvent}
							onClick={(e) => {
								e.stopPropagation();
								setDraftUrl(activeImageUrl);
								setIsEditingImage(true);
							}}
							style={{
								position: "absolute",
								bottom: "8px",
								right: "8px",
								fontSize: "11px",
								padding: "3px 8px",
								borderRadius: "4px",
								border: "1px solid #d0d0dc",
								background: "rgba(255,255,255,0.92)",
								color: "#1e1e24",
								cursor: "pointer",
							}}
						>
							Change Image
						</button>
					)}
				</>
			) : (
				<button
					type="button"
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					onClick={(e) => {
						e.stopPropagation();
						if (!isEditing) return;
						setDraftUrl(activeImageUrl);
						setIsEditingImage(true);
					}}
					style={{
						padding: "8px 12px",
						fontSize: "12px",
						borderRadius: "6px",
						border: "1px solid #c7c7d9",
						background: "#ffffff",
						color: "#1e1e24",
						cursor: isEditing ? "pointer" : "default",
					}}
				>
					{isEditing ? "Add Image" : "No image set"}
				</button>
			)}
		</div>
	);
}