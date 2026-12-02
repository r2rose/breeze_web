// service layer for page business rules, visibility, and ordering
// backend/services/pageService.js

const Page = require("../models/Page");
const ServiceError = require("../utils/ServiceError");

class PageService {
    // inject page dao so business logic stays decoupled from raw sql; scrapbookDAO is optional
    constructor(pageDAO, scrapbookDAO = null) {
        if (!pageDAO) {
            throw new ServiceError("PageService requires a PageDAO instance", 500, null, "MISSING_DEPENDENCY");
        }

        this.pageDAO = pageDAO;
        this.scrapbookDAO = scrapbookDAO;
    }

    /**
     * helper to check whether a user already owns a profile page
     * @param {number} userId
     * @returns {Promise<Page|null>}
     */
    async findUserProfilePage(userId) {
        const userPages = await this.pageDAO.findByUserId(userId, { includePrivate: true });
        return userPages.find((p) => p.page_type === "profile" || p.page_type === 1) || null;
    }

    /**
     * creates a new page while enforcing single-profile-per-user and scrapbook page_order
     * @param {Object} payload page creation data
     * @param {number} actorUserId authenticated user creating the page
     * @returns {Promise<Page>} created Page instance
     */
    async createPage(payload = {}, actorUserId) {
        const userId = payload.user_id ?? actorUserId;
        if (!userId) {
            throw new ServiceError("user_id is required to create a page", 400, "user_id", "VALIDATION_ERROR");
        }

        const pageType = payload.page_type || "scrapbook_page";
        let scrapbookId = payload.scrapbook_id ?? null;

        // enforce at most one profile page per user
        if (pageType === "profile") {
            const existingProfile = await this.findUserProfilePage(userId);
            if (existingProfile) {
                throw new ServiceError("User already has a profile page", 409, "page_type", "DUPLICATE_PROFILE_PAGE");
            }
            scrapbookId = null;
        }

        // if attached to a scrapbook, verify scrapbook exists and belongs to the user
        if (scrapbookId !== null && scrapbookId !== undefined) {
            if (this.scrapbookDAO) {
                const scrapbook = await this.scrapbookDAO.findById(scrapbookId);
                if (!scrapbook) {
                    throw new ServiceError("Parent scrapbook not found", 404, "scrapbook_id", "NOT_FOUND");
                }
                if (scrapbook.user_id !== userId) {
                    throw new ServiceError("Not authorized to add pages to this scrapbook", 403, "scrapbook_id", "FORBIDDEN");
                }
            }
        }

        // compute next 0-indexed page_order inside a scrapbook when not explicitly supplied
        let pageOrder = payload.page_order;
        if (pageOrder === undefined || pageOrder === null) {
            pageOrder = scrapbookId !== null
                ? await this.pageDAO.getNextPageOrder(scrapbookId)
                : 0;
        }

        const title = (payload.title && payload.title.trim()) ||
            (pageType === "profile" ? "Profile Page" : "Untitled Page");

        const isPublic = payload.is_public !== undefined ? Boolean(payload.is_public) : true;
        const isBlendable = payload.is_blendable !== undefined
            ? Boolean(payload.is_blendable)
            : pageType !== "profile";

        // Page constructor resolves page_config to default object or merges custom config
        const pageInstance = new Page({
            user_id: userId,
            scrapbook_id: scrapbookId,
            title,
            page_type: pageType,
            page_order: pageOrder,
            is_blendable: isBlendable,
            source_page_id: payload.source_page_id ?? null,
            is_public: isPublic,
            page_config: Page.resolvePageConfig(payload.page_config, pageType),
        });

        const result = await this.pageDAO.createPage(pageInstance);
        return this.pageDAO.findById(result.insertId);
    }

    /**
     * retrieves a single page by id, enforcing is_public when viewed by non-owners
     * @param {number} pageId
     * @param {number|null} [requesterUserId=null]
     * @returns {Promise<Page>}
     */
    async getPageById(pageId, requesterUserId = null) {
        const page = await this.pageDAO.findById(pageId);
        if (!page) {
            throw new ServiceError("Page not found", 404, "pageId", "NOT_FOUND");
        }

        const isOwner = requesterUserId !== null && page.user_id === requesterUserId;
        if (!page.is_public && !isOwner) {
            throw new ServiceError("Page is private", 403, "is_public", "FORBIDDEN");
        }

        return page;
    }

    /**
     * lists pages for a scrapbook, including private pages only if requester owns the scrapbook
     * @param {number} scrapbookId
     * @param {number|null} [requesterUserId=null]
     * @returns {Promise<Array<Page>>}
     */
    async getPagesByScrapbook(scrapbookId, requesterUserId = null) {
        let includePrivate = false;

        if (this.scrapbookDAO && requesterUserId !== null) {
            const scrapbook = await this.scrapbookDAO.findById(scrapbookId);
            if (!scrapbook) {
                throw new ServiceError("Scrapbook not found", 404, "scrapbookId", "NOT_FOUND");
            }
            includePrivate = scrapbook.user_id === requesterUserId;
        }

        return this.pageDAO.findByScrapbookId(scrapbookId, { includePrivate });
    }

    /**
     * searches pages by owner username and/or title without exposing raw ids in UI
     * @param {Object} filters
     * @param {string} [filters.username]
     * @param {string} [filters.title]
     * @returns {Promise<Array<Page>>}
     */
    async searchPages(filters = {}) {
        return this.pageDAO.searchPages(filters, { includePrivate: false });
    }

    /**
     * updates allowed fields on a page after verifying ownership
     * @param {number} pageId
     * @param {Object} updates
     * @param {number} actorUserId
     * @returns {Promise<Page>} updated Page instance
     */
    async updatePage(pageId, updates = {}, actorUserId) {
        const existingPage = await this.pageDAO.findById(pageId);
        if (!existingPage) {
            throw new ServiceError("Page not found", 404, "pageId", "NOT_FOUND");
        }

        if (existingPage.user_id !== actorUserId) {
            throw new ServiceError("Not authorized to edit this page", 403, "user_id", "FORBIDDEN");
        }

        const safeUpdates = {};

        if (updates.title !== undefined) {
            const trimmedTitle = String(updates.title).trim();
            if (!trimmedTitle) {
                throw new ServiceError("Page title cannot be empty", 400, "title", "VALIDATION_ERROR");
            }
            safeUpdates.title = trimmedTitle;
        }

        if (updates.is_public !== undefined) {
            safeUpdates.is_public = Boolean(updates.is_public);
        }

        if (updates.is_blendable !== undefined) {
            safeUpdates.is_blendable = Boolean(updates.is_blendable);
        }

        if (updates.page_order !== undefined) {
            const orderNum = Number(updates.page_order);
            if (Number.isNaN(orderNum) || orderNum < 0) {
                throw new ServiceError("page_order must be a non-negative number", 400, "page_order", "VALIDATION_ERROR");
            }
            safeUpdates.page_order = orderNum;
        }

        if (updates.page_config !== undefined) {
            // merge incoming config onto existing resolved config so partial updates stay safe
            safeUpdates.page_config = {
                ...existingPage.page_config,
                ...Page.resolvePageConfig(updates.page_config, existingPage.page_type),
            };
        }

        await this.pageDAO.updatePage(pageId, safeUpdates);

        if (safeUpdates.page_order !== undefined && existingPage.scrapbook_id !== null) {
            await this.pageDAO.reindexScrapbookPages(existingPage.scrapbook_id);
        }

        return this.pageDAO.findById(pageId);
    }

    /**
     * deletes a page if owned by actorUserId and re-indexes remaining pages in its scrapbook
     * @param {number} pageId
     * @param {number} actorUserId
     * @returns {Promise<{ deleted: boolean }>}
     */
    async deletePage(pageId, actorUserId) {
        const existingPage = await this.pageDAO.findById(pageId);
        if (!existingPage) {
            throw new ServiceError("Page not found", 404, "pageId", "NOT_FOUND");
        }

        if (existingPage.user_id !== actorUserId) {
            throw new ServiceError("Not authorized to delete this page", 403, "user_id", "FORBIDDEN");
        }

        const parentScrapbookId = existingPage.scrapbook_id;
        await this.pageDAO.deletePage(pageId);

        // keep remaining scrapbook page_order contiguous starting at 0
        if (parentScrapbookId !== null && parentScrapbookId !== undefined) {
            await this.pageDAO.reindexScrapbookPages(parentScrapbookId);
        }

        return { deleted: true };
    }
}

module.exports = PageService;