import React, { useRef, useState } from "react";
import BlockRenderer from "./BlockRenderer";

const MIN_WIDTH = 48;
const MIN_HEIGHT = 36;

// helper so we always get the id whether it comes back as component_id or id
function getCompId(component) {
	return component?.component_id ?? component?.id;
}

// don't hijack pointer drag when clicking actual form/button/link controls inside a block
function isInteractiveTarget(target) {
	if (!target || typeof target.closest !== "function") return false;
	return Boolean(
		target.closest("input, textarea, select, button, option, label, a")
	);
}

export default function CanvasBoard({
	components = [],
	isEditing = true,
	selectedId = null,
	onSelect,
	onUpdateComponent,
	onCommitComponent,
	onDeleteComponent,
	renderBlock,
	user = null,
	canvasHeight = 800,
}) {
	const boardRef = useRef(null);
	// stores active drag/resize gesture details without re-rendering on every pixel
	const interactionRef = useRef(null);
	const [isInteracting, setIsInteracting] = useState(false);

	// sort ascending so higher z_index renders on top
	const sortedComponents = [...components].sort(
		(a, b) => (Number(a.z_index) || 1) - (Number(b.z_index) || 1)
	);

	// starts either dragging a block or resizing from a handle
	const startInteraction = (e, component, mode, axis = null) => {
		if (!isEditing) return;

		// let inputs/textareas/buttons receive normal pointer & focus events
		if (mode === "drag" && isInteractiveTarget(e.target)) {
			const compId = getCompId(component);
			if (compId != null) onSelect?.(compId);
			e.stopPropagation();
			return;
		}

		e.stopPropagation();
		const compId = getCompId(component);
		if (compId == null) return;

		onSelect?.(compId);

		if (e.currentTarget?.setPointerCapture && e.pointerId != null) {
			try {
				e.currentTarget.setPointerCapture(e.pointerId);
			} catch {
				// safe fallback if pointer capture isn't supported on synthetic events
			}
		}

		const width = Number(component.width) || 200;
		const height = Number(component.height) || 160;
		const savedRatio = Number(component.content_data?.aspectRatio);
		const currentRatio = height > 0 ? width / height : 1;
		const ratio = savedRatio > 0 ? savedRatio : currentRatio;

		interactionRef.current = {
			mode,
			axis,
			componentId: compId,
			pointerId: e.pointerId,
			captureEl: e.currentTarget,
			startClientX: e.clientX,
			startClientY: e.clientY,
			startX: Number(component.position_x) || 0,
			startY: Number(component.position_y) || 0,
			startW: width,
			startH: height,
			ratio,
			lockAspectRatio: Boolean(component.content_data?.lockAspectRatio),
			latestPatch: null,
		};

		setIsInteracting(true);
	};

	// computes new position or width/height during pointer movement
	const handlePointerMove = (e) => {
		const active = interactionRef.current;
		if (!active) return;

		const dx = e.clientX - active.startClientX;
		const dy = e.clientY - active.startClientY;

		let patch = {};

		if (active.mode === "drag") {
			patch = {
				position_x: Math.max(0, Math.round(active.startX + dx)),
				position_y: Math.max(0, Math.round(active.startY + dy)),
			};
		} else if (active.mode === "resize") {
			let nextW = active.startW;
			let nextH = active.startH;

			if (active.axis === "x") {
				nextW = Math.max(MIN_WIDTH, Math.round(active.startW + dx));
				if (active.lockAspectRatio) {
					nextH = Math.max(MIN_HEIGHT, Math.round(nextW / active.ratio));
				}
			} else if (active.axis === "y") {
				nextH = Math.max(MIN_HEIGHT, Math.round(active.startH + dy));
				if (active.lockAspectRatio) {
					nextW = Math.max(MIN_WIDTH, Math.round(nextH * active.ratio));
				}
			} else if (active.axis === "diagonal") {
				// diagonal handle always keeps aspect ratio
				nextW = Math.max(MIN_WIDTH, Math.round(active.startW + dx));
				nextH = Math.max(MIN_HEIGHT, Math.round(nextW / active.ratio));
			}

			patch = { width: nextW, height: nextH };
		}

		active.latestPatch = patch;
		onUpdateComponent?.(active.componentId, patch);
	};

	// releases pointer capture and persists the final patch on pointer up / cancel
	const finishInteraction = (e) => {
		const active = interactionRef.current;
		if (!active) return;

		if (active.captureEl?.releasePointerCapture) {
			const pid = e?.pointerId ?? active.pointerId;
			if (pid != null) {
				try {
					if (active.captureEl.hasPointerCapture?.(pid)) {
						active.captureEl.releasePointerCapture(pid);
					}
				} catch {
					// avoid throwing if capture already ended
				}
			}
		}

		if (active.latestPatch) {
			onCommitComponent?.(active.componentId, active.latestPatch);
		}

		interactionRef.current = null;
		setIsInteracting(false);
	};

	// move block above all other blocks and persist z_index
	const handleBringToFront = (e, component) => {
		e.stopPropagation();
		const compId = getCompId(component);
		if (compId == null) return;

		const maxZ = components.reduce(
			(max, item) => Math.max(max, Number(item.z_index) || 1),
			1
		);
		const patch = { z_index: maxZ + 1 };
		onUpdateComponent?.(compId, patch);
		onCommitComponent?.(compId, patch);
	};

	// push block behind other blocks and persist z_index
	const handleSendToBack = (e, component) => {
		e.stopPropagation();
		const compId = getCompId(component);
		if (compId == null) return;

		const minZ = components.reduce(
			(min, item) => Math.min(min, Number(item.z_index) || 1),
			1
		);
		const patch = { z_index: Math.max(0, minZ - 1) };
		onUpdateComponent?.(compId, patch);
		onCommitComponent?.(compId, patch);
	};

	return (
		<div
			ref={boardRef}
			className={`breeze-canvas-board ${isEditing ? "is-editing" : ""} ${
				isInteracting ? "is-interacting" : ""
			}`}
			style={{
				position: "relative",
				width: "100%",
				minHeight: `${canvasHeight}px`,
			}}
			// clicking empty canvas background in edit mode clears selection
			onPointerDown={() => {
				if (isEditing) onSelect?.(null);
			}}
		>
			{sortedComponents.map((component, index) => {
				const compId = getCompId(component);
				const rowKey = compId != null ? `comp-${compId}` : `comp-idx-${index}`;
				const isSelected = isEditing && compId != null && compId === selectedId;

				return (
					<div
						key={rowKey}
						className={`breeze-canvas-item ${isSelected ? "is-selected" : ""}`}
						style={{
							position: "absolute",
							left: `${Number(component.position_x) || 0}px`,
							top: `${Number(component.position_y) || 0}px`,
							width: `${Number(component.width) || 200}px`,
							height: `${Number(component.height) || 160}px`,
							zIndex: Number(component.z_index) || 1,
							outline: isSelected ? "2px solid #6c63ff" : "none",
							userSelect: isEditing ? "none" : "auto",
						}}
						onPointerDown={(e) => startInteraction(e, component, "drag")}
						onPointerMove={handlePointerMove}
						onPointerUp={finishInteraction}
						onPointerCancel={finishInteraction}
					>
						{isSelected && (
							<div
								className="breeze-canvas-item-toolbar"
								style={{
									position: "absolute",
									top: "-32px",
									left: 0,
									display: "flex",
									gap: "4px",
									background: "#1e1e24",
									color: "#fff",
									padding: "2px 6px",
									borderRadius: "6px",
									fontSize: "12px",
									zIndex: 9999,
								}}
								onPointerDown={(e) => e.stopPropagation()}
							>
								<button
									type="button"
									title="Bring to Front"
									onClick={(e) => handleBringToFront(e, component)}
								>
									Front
								</button>
								<button
									type="button"
									title="Send to Back"
									onClick={(e) => handleSendToBack(e, component)}
								>
									Back
								</button>
								{onDeleteComponent && compId != null && (
									<button
										type="button"
										title="Delete Block"
										onClick={(e) => {
											e.stopPropagation();
											onDeleteComponent(compId);
										}}
									>
										Delete
									</button>
								)}
							</div>
						)}

						<div style={{ width: "100%", height: "100%", overflow: "hidden" }}>
							{renderBlock ? (
								renderBlock(component, { isSelected })
							) : (
								<BlockRenderer
									component={component}
									isEditing={isEditing}
									isSelected={isSelected}
									onUpdate={
										compId != null
											? (patch) => onUpdateComponent?.(compId, patch)
											: undefined
									}
									onCommit={
										compId != null
											? (patch) => onCommitComponent?.(compId, patch)
											: undefined
									}
									user={user}
								/>
							)}
						</div>

						{/* resize handles only show when selected in edit mode */}
						{isSelected && (
							<>
								<div
									title="Resize width (X)"
									onPointerDown={(e) =>
										startInteraction(e, component, "resize", "x")
									}
									onPointerMove={handlePointerMove}
									onPointerUp={finishInteraction}
									onPointerCancel={finishInteraction}
									style={{
										position: "absolute",
										right: "-5px",
										top: "50%",
										transform: "translateY(-50%)",
										width: "10px",
										height: "24px",
										background: "#6c63ff",
										borderRadius: "4px",
										cursor: "ew-resize",
									}}
								/>

								<div
									title="Resize height (Y)"
									onPointerDown={(e) =>
										startInteraction(e, component, "resize", "y")
									}
									onPointerMove={handlePointerMove}
									onPointerUp={finishInteraction}
									onPointerCancel={finishInteraction}
									style={{
										position: "absolute",
										bottom: "-5px",
										left: "50%",
										transform: "translateX(-50%)",
										width: "24px",
										height: "10px",
										background: "#6c63ff",
										borderRadius: "4px",
										cursor: "ns-resize",
									}}
								/>

								<div
									title="Resize proportionally (diagonal)"
									onPointerDown={(e) =>
										startInteraction(e, component, "resize", "diagonal")
									}
									onPointerMove={handlePointerMove}
									onPointerUp={finishInteraction}
									onPointerCancel={finishInteraction}
									style={{
										position: "absolute",
										right: "-6px",
										bottom: "-6px",
										width: "12px",
										height: "12px",
										background: "#ffffff",
										border: "2px solid #6c63ff",
										borderRadius: "50%",
										cursor: "nwse-resize",
									}}
								/>
							</>
						)}
					</div>
				);
			})}
		</div>
	);
}