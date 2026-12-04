/**
 * page component type identifiers matching `components.component_type` in MySQL.
 */
export const BLOCK_TYPES = {
    PROFILE_CARD: "profile_card",
    PROFILE_NAV: "profile_nav",
    TEXT: "text",
    FRAME: "frame",
    IMAGE_CARD: "image_card",
    PALETTE: "palette",
    GRID_STICKER: "grid_sticker",
    HIGHLIGHT: "highlight",
    LINK: "link",
};

/**
 * default canvas dimensions and initial `content_data` payloads for new page components
 */
export const BLOCK_CONFIGS = {
    [BLOCK_TYPES.PROFILE_CARD]: {
        label: "Profile Card",
        defaultSize: { width: 300, height: 170 },
        defaultContentData: {
            displayName: "Display Name",
            username: "username",
            bio: "Artist & scrapbooker",
            avatarUrl: "",
            bgColor: "#ffffff",
            textColor: "#1e1e24",
            accentColor: "#6c63ff",
        },
    },

    [BLOCK_TYPES.PROFILE_NAV]: {
        label: "Profile Nav",
        defaultSize: { width: 340, height: 56 },
        defaultContentData: {
            links: [
            { label: "Profile", target: "/profile" },
            { label: "Scrapbooks", target: "#scrapbooks" },
            { label: "Favorites", target: "#favorites" },
            ],
            bgColor: "#f4f4f8",
            pillColor: "#ffffff",
            textColor: "#1e1e24",
        },
    },

    [BLOCK_TYPES.TEXT]: {
        label: "Text Note",
        defaultSize: { width: 240, height: 120 },
        defaultContentData: {
            text: "Double-click to edit note...",
            fontFamily: "inherit",
            fontSize: 16,
            fontWeight: "normal",
            textAlign: "left",
            color: "#1e1e24",
            bgColor: "transparent",
        },
    },

    [BLOCK_TYPES.FRAME]: {
        label: "Frame",
        defaultSize: { width: 240, height: 260 },
        defaultContentData: {
            variant: "polaroid", // "polaroid" | "classic" | "dashed"
            imageUrl: "",
            caption: "Untitled memory",
            borderColor: "#ffffff",
            bgColor: "#ffffff",
            textColor: "#333333",
        },
    },

    [BLOCK_TYPES.IMAGE_CARD]: {
        label: "Image Card",
        defaultSize: { width: 260, height: 220 },
        defaultContentData: {
            imageUrl: "",
            alt: "Canvas image",
            caption: "",
            aspectRatio: null, // populated on image load: naturalWidth / naturalHeight
            lockAspectRatio: true,
            objectFit: "contain",
            borderRadius: 8,
        },
    },

    [BLOCK_TYPES.PALETTE]: {
        label: "Color Palette",
        defaultSize: { width: 260, height: 110 },
        defaultContentData: {
            title: "Color Palette",
            swatches: ["#FF6B6B", "#FFD93D", "#6BCB77", "#4D96FF", "#845EC2"],
            bgColor: "#ffffff",
            textColor: "#1e1e24",
        },
    },

    [BLOCK_TYPES.GRID_STICKER]: {
        label: "Grid / Sticker",
        defaultSize: { width: 160, height: 160 },
        defaultContentData: {
            mode: "grid", // "grid" | "asset"
            rows: 8,
            cols: 8,
            // Sparse or flat array of hex colors ("transparent" for empty cells)
            cells: Array(64).fill("transparent"),
            assetUrl: "",
            label: "Sticker",
        },
    },

    [BLOCK_TYPES.HIGHLIGHT]: {
        label: "Highlight Callout",
        defaultSize: { width: 280, height: 130 },
        defaultContentData: {
            heading: "Featured Note",
            body: "Pin a favorite quote, song lyric, or update here.",
            accentColor: "#6c63ff",
            bgColor: "#f7f6ff",
            textColor: "#1e1e24",
        },
    },

    [BLOCK_TYPES.LINK]: {
        label: "Link Card",
        defaultSize: { width: 280, height: 96 },
        defaultContentData: {
            url: "https://example.com",
            label: "My Portfolio / Link",
            description: "Check out this link",
            bgColor: "#ffffff",
            borderColor: "#dcdce4",
            textColor: "#1e1e24",
        },
    },
};

/**
 * builds a complete, ready-to-POST component payload for a given pageId and type
 *
 * @param {number} pageId
 * @param {string} componentType
 * @param {Object} [overrides={}]
 * @returns {Object}
 */
export function createDefaultComponent(pageId, componentType, overrides = {}) {
    const config = BLOCK_CONFIGS[componentType];
    if (!config) {
        throw new Error(`Unknown component_type: ${componentType}`);
    }

    return {
        page_id: pageId,
        component_type: componentType,
        position_x: overrides.position_x ?? 40,
        position_y: overrides.position_y ?? 40,
        width: overrides.width ?? config.defaultSize.width,
        height: overrides.height ?? config.defaultSize.height,
        z_index: overrides.z_index ?? 1,
        content_data: {
            ...structuredClone(config.defaultContentData),
            ...(overrides.content_data || {}),
        },
    };
}