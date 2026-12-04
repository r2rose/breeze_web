import React, { useRef, useState } from "react";

// TextBlock renders editable or display-only text inside a canvas block
export default function TextBlock({
	component,
	contentData = {},
	isEditing = false,
	onUpdate,
}) {
	const {
		text = "Double-click to edit note...",
		fontFamily = "inherit",
		fontSize = 16,
		fontWeight = "normal",
		textAlign = "left",
		color = "#1e1e24",
		bgColor = "transparent",
	} = contentData;

	// identify this block so switching blocks resets local draft text cleanly
	const compId = String(component?.component_id ?? component?.id ?? "");
	const textareaRef = useRef(null);

	const [prevCompId, setPrevCompId] = useState(compId);
	const [isEditingText, setIsEditingText] = useState(false);
	const [draftText, setDraftText] = useState(text);
	// localSavedText reflects newly typed text immediately even before parent re-render echoes back
	const [localSavedText, setLocalSavedText] = useState(null);

	// reset draft state during render only when switching to a different block id
	if (prevCompId !== compId) {
		setPrevCompId(compId);
		setDraftText(text);
		setLocalSavedText(null);
		setIsEditingText(false);
	}

	const displayedText = localSavedText !== null ? localSavedText : text;

	// enter edit mode and focus the textarea on double-click
	const openTextEditor = (e) => {
		if (e) {
			e.stopPropagation();
		}
		if (!isEditing) return;
		setDraftText(displayedText);
		setIsEditingText(true);
		setTimeout(() => {
			textareaRef.current?.focus();
		}, 0);
	};

	// save edited text back to local display state and parent canvas state
	const commitText = (e) => {
		if (e) {
			e.stopPropagation();
		}
		setIsEditingText(false);
		setLocalSavedText(draftText);
		onUpdate?.({
			content_data: {
				...contentData,
				text: draftText,
			},
		});
	};

	// update font weight or size immediately
	const updateStyleField = (field, value) => {
		onUpdate?.({
			content_data: {
				...contentData,
				text: isEditingText ? draftText : displayedText,
				[field]: value,
			},
		});
	};

	// block drag/canvas shortcuts from stealing events while typing inside textarea
	const stopCanvasEvent = (e) => {
		e.stopPropagation();
	};

	return (
		<div
			className="breeze-text-block"
			onDoubleClick={openTextEditor}
			onMouseDown={(e) => {
				if (isEditingText) {
					e.stopPropagation();
				} else if (e.detail >= 2 && isEditing) {
					openTextEditor(e);
				}
			}}
			onPointerDown={(e) => {
				if (isEditingText) {
					e.stopPropagation();
				}
			}}
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color,
				fontFamily,
				fontSize: `${fontSize}px`,
				fontWeight,
				textAlign,
				padding: "8px",
				boxSizing: "border-box",
				display: "flex",
				flexDirection: "column",
				position: "relative",
				userSelect: isEditingText ? "text" : "none",
			}}
		>
			{isEditingText && (
				<div
					style={{
						display: "flex",
						gap: "4px",
						marginBottom: "6px",
						fontSize: "11px",
					}}
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					onClick={stopCanvasEvent}
				>
					<button
						type="button"
						onClick={() =>
							updateStyleField(
								"fontWeight",
								fontWeight === "bold" ? "normal" : "bold"
							)
						}
					>
						{fontWeight === "bold" ? "Unbold" : "Bold"}
					</button>
					<button
						type="button"
						onClick={() =>
							updateStyleField("fontSize", Math.max(12, Number(fontSize) - 2))
						}
					>
						A-
					</button>
					<button
						type="button"
						onClick={() =>
							updateStyleField("fontSize", Math.min(48, Number(fontSize) + 2))
						}
					>
						A+
					</button>
					<button
						type="button"
						onClick={commitText}
						style={{ marginLeft: "auto" }}
					>
						Done
					</button>
				</div>
			)}

			{isEditingText ? (
				<textarea
					ref={textareaRef}
					value={draftText}
					readOnly={false}
					disabled={false}
					onPointerDown={stopCanvasEvent}
					onMouseDown={stopCanvasEvent}
					onClick={stopCanvasEvent}
					onDoubleClick={stopCanvasEvent}
					onChange={(e) => {
						e.stopPropagation();
						setDraftText(e.target.value);
					}}
					onKeyDown={(e) => {
						e.stopPropagation();
						if (e.key === "Escape") {
							setDraftText(displayedText);
							setIsEditingText(false);
						}
					}}
					style={{
						flex: 1,
						width: "100%",
						resize: "none",
						border: "1px dashed #6c63ff",
						borderRadius: "4px",
						background: "#ffffff",
						color: "#1e1e24",
						fontFamily,
						fontSize: `${fontSize}px`,
						fontWeight,
						textAlign,
						padding: "6px",
						boxSizing: "border-box",
					}}
				/>
			) : (
				<div
					style={{
						flex: 1,
						whiteSpace: "pre-wrap",
						wordBreak: "break-word",
						overflow: "hidden",
						cursor: isEditing ? "text" : "default",
					}}
				>
					{displayedText}
				</div>
			)}
		</div>
	);
}