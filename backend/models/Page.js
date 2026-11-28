// page model
// backend/models/Page.js

class Page {
    /**
     * Page models
     * 
     * @param {Object} data
     * @param {number|null} [data.id]
     * @param {number|null} [data.user_id]
     * @param {number|null} [data.scrapbook_id]
     * @param {string|null} [data.title]
     * @param {number|null} [data.page_type]
     * @param {number|null} [data.page_order]
     * @param {boolean|null} [data.is_blendable]
     * @param {number|null} [data.source_page_id]
     * @param {boolean|null} [data.is_public]
     * @param {Object|string|null} [data.page_config]
     * @param {Date|string|null} [data.created_at]
     */
    constructor({
        id = null,
        user_id = null,
        scrapbook_id = null,
        title = null,
        page_type = null,
        page_order = null,
        is_blendable = null,
        source_page_id = null,
        is_public = null,
        page_config = null,
        created_at = null,

    } = {}) {
        this.id = id;
        this.user_id = user_id;
        this.scrapbook_id = scrapbook_id;
        this.title = title;
        this.page_type = page_type;
        this.page_order = page_order;
        this.is_blendable = is_blendable;
        this.source_page_id = source_page_id;
        this.is_public = is_public;
        this.page_config = page_config;
        this.created_at = created_at;
    }

    /**
     * builds a default profile page instance for a user
     * @param {{userId: number|string, username: string}} params
     * @returns {Page}
     */
    static defaultProfile({userId, username}) {
        return new Page({
            user_id: userId,
            scrapbook_id: null,
            title: `${username}'s Profile`,
            page_type: 1,
            page_order: 0,
            is_blendable: false,
            source_page_id: null,
            is_public: true,
            page_config: {theme: "default_profile"},
        });
    }

    pageDatabaseData() {
        return {
            id: this.id,
            user_id: this.user_id,
            scrapbook_id: this.scrapbook_id,
            title: this.title,
            page_type: this.page_type,
            page_order: this.page_order,
            is_blendable: this.is_blendable,
            source_page_id: this.source_page_id,
            is_public: this.is_public,
            page_config: this.page_config,
            created_at: this.created_at
        };
    }
}

module.exports = Page;