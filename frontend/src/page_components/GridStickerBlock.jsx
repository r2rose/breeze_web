import React, { useState } from "react";

// starter sticker set used when a sticker grid block has no custom stickers yet
const DEFAULT_STICKERS = [
	{ id: "s1", label: "Star", symbol: "★", bgColor: "#fff3b0", visible: true },
	{ id: "s2", label: "Heart", symbol: "♥", bgColor: "#ffd6e0", visible: true },
	{ id: "s3", label: "Sparkle", symbol: "✦", bgColor: "#e0fbfc", visible: true },
	{ id: "s4", label: "Ribbon", symbol: "✿", bgColor: "#ede7f6", visible: true },
	{ id: "s5", label: "Sun", symbol: "☀", bgColor: "#fff1d0", visible: true },
	{ id: "s6", label: "Moon", symbol: "☾", bgColor: "#e8eaf6", visible: true },
];

export default function GridStickerBlock({
	component,
	contentData = {},
	isEditing = false,
	isSelected = false,
	onUpdate,
}) {
	// read grid columns, stickers array, and surface colors with defaults
	const {
		columns = 3,
		stickers = DEFAULT_STICKERS,
		bgColor = "#ffffff",
		textColor = "#1e1e24",
	} = contentData;

	// normalize sticker items so missing properties (like `visible` on older rows) default safely
	const normalizedStickers = (Array.isArray(stickers) ? stickers : DEFAULT_STICKERS).map(
		(s, idx) => ({
			id: s.id || `s-${idx}`,
			label: s.label ?? "Sticker",
			symbol: s.symbol ?? "★",
			bgColor: s.bgColor || "#f5f5f9",
			visible: s.visible !== false,
		})
	);

	const compId = component?.component_id ?? component?.id ?? "";
	const serializedStickers = JSON.stringify(normalizedStickers);

	// tracks whether the inline sticker grid editor is open
	const [isEditingGrid, setIsEditingGrid] = useState(false);

	// draft copies of stickers and column count while editing
	const [draftStickers, setDraftStickers] = useState(() =>
		normalizedStickers.map((item) => ({ ...item }))
	);
	const [draftColumns, setDraftColumns] = useState(columns);

	// sync draft stickers and columns during render whenever block id, columns, or stickers change
	// (avoids calling setState synchronously inside a useEffect)
	const syncKey = `${compId}::${columns}::${serializedStickers}`;
	const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

	if (syncKey !== prevSyncKey) {
		setPrevSyncKey(syncKey);
		setDraftStickers(normalizedStickers.map((item) => ({ ...item })));
		setDraftColumns(columns);
		setIsEditingGrid(false);
	}

	// show editor only when canvas edit mode is on, this block is selected, and grid edit is open
	const showEditor = isEditing && isSelected && isEditingGrid;

	// open editor with cloned sticker objects so editing drafts won't mutate saved data
	const openEditor = (e) => {
		e.stopPropagation();
		setDraftStickers(normalizedStickers.map((item) => ({ ...item })));
		setDraftColumns(columns);
		setIsEditingGrid(true);
	};

	// update a single field (`visible`, `symbol`, `label`, or `bgColor`) on a draft sticker
	const updateDraftSticker = (index, field, value) => {
		setDraftStickers((prev) =>
			prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
		);
	};

	// append a new sticker badge to draftStickers
	const addDraftSticker = (e) => {
		e.stopPropagation();
		setDraftStickers((prev) => [
			...prev,
			{
				id: `s-${Date.now()}-${prev.length}`,
				label: "Badge",
				symbol: "◆",
				bgColor: "#f3f4f6",
				visible: true,
			},
		]);
	};

	// remove a sticker from draftStickers by index
	const removeDraftSticker = (e, index) => {
		e.stopPropagation();
		setDraftStickers((prev) => prev.filter((_, idx) => idx !== index));
	};

	// clamp column count between 1 and 6 and save updated stickers/columns to content_data
	const saveGrid = (e) => {
		e.preventDefault();
		e.stopPropagation();
		const safeCols = Math.max(1, Math.min(6, Number(draftColumns) || 3));
		setIsEditingGrid(false);
		onUpdate?.({
			content_data: {
				...contentData,
				columns: safeCols,
				stickers: draftStickers,
			},
		});
	};

	// only render stickers checked as visible in the grid
	const visibleStickers = normalizedStickers.filter((item) => item.visible !== false);

	return (
		<div
			className="breeze-grid-sticker-block"
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: bgColor,
				color: textColor,
				padding: "8px",
				boxSizing: "border-box",
				borderRadius: "8px",
				border: "1px solid #e4e4ec",
				display: "flex",
				flexDirection: "column",
				gap: "6px",
				overflow: "hidden",
			}}
		>
			{showEditor ? (
				// stop pointerDown propagation so form inputs don't start a canvas drag
				<form
					onSubmit={saveGrid}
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
					{/* column count input (clamped to 1..6 when saved) */}
					<label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
						<span>Columns:</span>
						<input
							type="number"
							min={1}
							max={6}
							value={draftColumns}
							onChange={(e) => setDraftColumns(e.target.value)}
							style={{ width: "48px", padding: "2px 4px", fontSize: "11px" }}
						/>
					</label>

					{/* rows for toggling visibility checkbox, icon symbol, label, or deleting */}
					<div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
						{draftStickers.map((item, idx) => (
							<div
								key={item.id || idx}
								style={{ display: "flex", alignItems: "center", gap: "4px" }}
							>
								{/* checkbox controls whether this sticker shows in the displayed grid */}
								<input
									type="checkbox"
									title="Display this sticker"
									checked={item.visible !== false}
									onChange={(e) =>
										updateDraftSticker(idx, "visible", e.target.checked)
									}
								/>
								{/* sticker icon / symbol */}
								<input
									type="text"
									value={item.symbol}
									onChange={(e) =>
										updateDraftSticker(idx, "symbol", e.target.value)
									}
									placeholder="Icon"
									style={{ width: "34px", padding: "2px 4px", fontSize: "11px" }}
								/>
								{/* sticker label */}
								<input
									type="text"
									value={item.label}
									onChange={(e) =>
										updateDraftSticker(idx, "label", e.target.value)
									}
									placeholder="Label"
									style={{
										flex: 1,
										minWidth: 0,
										padding: "2px 4px",
										fontSize: "11px",
									}}
								/>
								{/* remove sticker button */}
								<button
									type="button"
									onClick={(e) => removeDraftSticker(e, idx)}
									style={{ padding: "2px 5px", fontSize: "11px" }}
								>
									x
								</button>
							</div>
						))}
					</div>

					{/* add sticker and save buttons */}
					<div style={{ display: "flex", gap: "6px", marginTop: "auto" }}>
						<button
							type="button"
							onClick={addDraftSticker}
							style={{ padding: "3px 7px", fontSize: "11px" }}
						>
							+ Sticker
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
					{/* edit grid trigger shown only when selected in edit mode */}
					{isEditing && isSelected && (
						<div style={{ display: "flex", justifyContent: "flex-end" }}>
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
								Edit Grid
							</button>
						</div>
					)}

					{/* css grid displaying visible stickers */}
					<div
						style={{
							flex: 1,
							minHeight: 0,
							display: "grid",
							gridTemplateColumns: `repeat(${Math.max(1, Number(columns) || 3)}, minmax(0, 1fr))`,
							gap: "6px",
							alignContent: "start",
						}}
					>
						{visibleStickers.map((item, idx) => (
							<div
								key={item.id || idx}
								title={item.label}
								style={{
									backgroundColor: item.bgColor || "#f5f5f9",
									borderRadius: "8px",
									padding: "6px 4px",
									display: "flex",
									flexDirection: "column",
									alignItems: "center",
									justifyContent: "center",
									gap: "2px",
									border: "1px solid rgba(0, 0, 0, 0.05)",
								}}
							>
								<span style={{ fontSize: "16px", lineHeight: 1.1 }}>
									{item.symbol}
								</span>
								<span
									style={{
										fontSize: "10px",
										whiteSpace: "nowrap",
										overflow: "hidden",
										textOverflow: "ellipsis",
										maxWidth: "100%",
									}}
								>
									{item.label}
								</span>
							</div>
						))}
					</div>
				</>
			)}
		</div>
	);
}