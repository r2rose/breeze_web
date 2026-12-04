import React from "react";
import TextBlock from "./TextBlock";
import FrameBlock from "./FrameBlock";
import ImageCardBlock from "./ImageCardBlock";
import PaletteBlock from "./PaletteBlock";
import GridStickerBlock from "./GridStickerBlock";
import LinkBlock from "./LinkBlock";
import ProfileCardBlock from "./ProfileCardBlock";

// BlockRenderer dispatches a canvas component record to its matching block component
export default function BlockRenderer({
	component,
	isEditing = false,
	isSelected = false,
	onUpdate,
	onCommit,
	user = null,
}) {
	const rawType = String(
		component?.component_type ?? component?.type ?? ""
	).toLowerCase();

	// parse content_data safely whether stored as an object or JSON string
	const rawContent = component?.content_data ?? component?.contentData ?? {};
	let contentData = rawContent;
	if (typeof rawContent === "string") {
		try {
			contentData = JSON.parse(rawContent);
		} catch {
			contentData = {};
		}
	}

	switch (rawType) {
		case "text":
		case "note":
			return (
				<TextBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "frame":
			return (
				<FrameBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "image":
		case "image_card":
		case "imagecard":
			return (
				<ImageCardBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "palette":
			return (
				<PaletteBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "grid_sticker":
		case "sticker_grid":
		case "stickergrid":
			return (
				<GridStickerBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "link":
			return (
				<LinkBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
				/>
			);

		case "profile_card":
		case "profilecard":
			return (
				<ProfileCardBlock
					component={component}
					contentData={contentData}
					isEditing={isEditing}
					isSelected={isSelected}
					onUpdate={onUpdate}
					onCommit={onCommit}
					user={user}
				/>
			);

		case "profile_nav":
		case "profilenav":
			// hidden for this sprint
			return null;

		default:
			return (
				<div style={{ padding: "8px", fontSize: "12px", color: "#555" }}>
					Unsupported block type: {rawType || "unknown"}
				</div>
			);
	}
}