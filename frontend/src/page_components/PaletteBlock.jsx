import React, { useState } from "react";

export default function PaletteBlock({
	component,
	contentData = {},
	isEditing = false,
	isSelected = false,
	onUpdate,
}) {
	// read palette title, hex color list, label visibility toggle, and colors with defaults
	const {
		title = "Color Palette",
		colors = ["#ff85a1", "#fbb1bd", "#f7cad0", "#fae0e4", "#a8dadc"],
		showHexLabels = true,
		bgColor = "#ffffff",
		textColor = "#1e1e24",
	} = contentData;

	// normalize block id and ensure colors is an array before serializing
	const compId = component?.component_id ?? component?.id ?? "";
	const safeColors = Array.isArray(colors) ? colors : [];
	const serializedColors = JSON.stringify(safeColors);

	// stores the recently copied hex code so its badge can display "Copied" briefly
	const [copiedHex, setCopiedHex] = useState(null);

	// tracks whether the inline palette editor is open plus draft title and swatches
	const [isEditingPalette, setIsEditingPalette] = useState(false);
	const [draftTitle, setDraftTitle] = useState(title);
	const [draftColors, setDraftColors] = useState([...safeColors]);

	// sync draft title & colors during render when switching blocks or saved palette changes
	// (avoids calling setState synchronously inside a useEffect)
	const syncKey = `${compId}::${title}::${serializedColors}`;
	const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

	if (syncKey !== prevSyncKey) {
		setPrevSyncKey(syncKey);
		setDraftTitle(title);
		setDraftColors([...safeColors]);
		setIsEditingPalette(false);
	}

	// only show editor when in canvas edit mode, block is selected, and palette editor is open
	const showEditor = isEditing && isSelected && isEditingPalette;

	// copy clicked swatch hex code to clipboard and revert label after 1.2 seconds
	const handleCopySwatch = async (e, hex) => {
		e.stopPropagation();
		try {
			await navigator.clipboard?.writeText(hex);
			setCopiedHex(hex);
			setTimeout(() => {
				setCopiedHex((prev) => (prev === hex ? null : prev));
			}, 1200);
		} catch (err) {
			console.error("clipboard copy failed:", err);
		}
	};

	// open editor with fresh copies of current title and swatches
	const openEditor = (e) => {
		e.stopPropagation();
		setDraftTitle(title);
		setDraftColors([...safeColors]);
		setIsEditingPalette(true);
	};

	// update a single swatch hex at `index` inside draftColors
	const updateDraftColor = (index, nextHex) => {
		setDraftColors((prev) =>
			prev.map((hex, idx) => (idx === index ? nextHex : hex))
		);
	};

	// append a new default color swatch to draftColors
	const addDraftSwatch = (e) => {
		e.stopPropagation();
		setDraftColors((prev) => [...prev, "#6c63ff"]);
	};

	// remove a swatch at `index` as long as at least 1 swatch remains
	const removeDraftSwatch = (e, index) => {
		e.stopPropagation();
		setDraftColors((prev) =>
			prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev
		);
	};

	// save updated title and swatch colors into content_data
	const savePalette = (e) => {
		e.preventDefault();
		e.stopPropagation();
		setIsEditingPalette(false);
		onUpdate?.({
			content_data: {
				...contentData,
				title: draftTitle.trim() || "Color Palette",
				colors: draftColors,
			},
		});
	};

	return (
		<div
			className="breeze-palette-block"
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "10px",
				boxSizing: "border-box",
				borderRadius: "8px",
				border: "1px solid #e4e4ec",
				display: "flex",
				flexDirection: "column",
				gap: "8px",
				overflow: "hidden",
			}}
		>
			{showEditor ? (
				// stop pointerDown propagation so color pickers and buttons don't start a canvas drag
				<form
					onSubmit={savePalette}
					onPointerDown={(e) => e.stopPropagation()}
					style={{
						flex: 1,
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						fontSize: "11px",
						overflow: "auto",
					}}
				>
					{/* editable palette title */}
					<input
						type="text"
						value={draftTitle}
						onChange={(e) => setDraftTitle(e.target.value)}
						placeholder="Palette title"
						style={{ padding: "3px 6px", fontSize: "11px" }}
					/>

					{/* swatch color pickers + remove buttons */}
					<div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
						{draftColors.map((hex, idx) => (
							<div
								key={idx}
								style={{
									display: "flex",
									alignItems: "center",
									gap: "3px",
									background: "#f6f6fa",
									padding: "2px 4px",
									borderRadius: "4px",
								}}
							>
								<input
									type="color"
									value={hex}
									onChange={(e) => updateDraftColor(idx, e.target.value)}
								/>
								{draftColors.length > 1 && (
									<button
										type="button"
										onClick={(e) => removeDraftSwatch(e, idx)}
										title="Remove color"
										style={{ padding: "0 4px", fontSize: "11px" }}
									>
										x
									</button>
								)}
							</div>
						))}
					</div>

					{/* add swatch and save buttons */}
					<div style={{ display: "flex", gap: "6px", marginTop: "auto" }}>
						<button
							type="button"
							onClick={addDraftSwatch}
							style={{ padding: "3px 7px", fontSize: "11px" }}
						>
							+ Swatch
						</button>
						<button
							type="submit"
							style={{
								marginLeft: "auto",
								padding: "3px 8px",
								fontSize: "11px",
								fontWeight: "bold",
							}}
						>
							Save
						</button>
					</div>
				</form>
			) : (
				<>
					{/* header bar with palette title and edit button */}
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
								fontSize: "12px",
								fontWeight: "bold",
								whiteSpace: "nowrap",
								overflow: "hidden",
								textOverflow: "ellipsis",
							}}
						>
							{title}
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

					{/* clickable swatch columns; clicking any swatch copies its hex value */}
					<div
						style={{
							flex: 1,
							minHeight: 0,
							display: "flex",
							gap: "6px",
						}}
					>
						{safeColors.map((hex, idx) => {
							const isCopied = copiedHex === hex;
							return (
								<button
									key={`${hex}-${idx}`}
									type="button"
									title={`Copy ${hex}`}
									onPointerDown={(e) => e.stopPropagation()}
									onClick={(e) => handleCopySwatch(e, hex)}
									style={{
										flex: 1,
										minWidth: 0,
										height: "100%",
										backgroundColor: hex,
										border: "1px solid rgba(0, 0, 0, 0.08)",
										borderRadius: "6px",
										cursor: "pointer",
										display: "flex",
										flexDirection: "column",
										justifyContent: "flex-end",
										alignItems: "center",
										padding: "4px",
									}}
								>
									{/* optional hex code pill */}
									{showHexLabels && (
										<span
											style={{
												fontSize: "10px",
												padding: "1px 4px",
												borderRadius: "3px",
												backgroundColor: "rgba(255, 255, 255, 0.85)",
												color: "#1e1e24",
												maxWidth: "100%",
												overflow: "hidden",
												textOverflow: "ellipsis",
												whiteSpace: "nowrap",
											}}
										>
											{isCopied ? "Copied" : hex}
										</span>
									)}
								</button>
							);
						})}
					</div>
				</>
			)}
		</div>
	);
}