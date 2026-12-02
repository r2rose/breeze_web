// service layer for scrapbook creation, visibility, search, and ownership checks
// backend/services/scrapbookService.js

const ServiceError = require("../utils/ServiceError");

class ScrapbookService {
    // inject scrapbook dao for scrapbook CRUD + page loading; page dao is optional
    constructor(scrapbookDAO, pageDAO = null) {
        if (!scrapbookDAO) {
            throw new ServiceError("ScrapbookService requires a ScrapbookDAO instance", 500, null, "MISSING_DEPENDENCY");
        }

        this.scrapbookDAO = scrapbookDAO;
        this.pageDAO = pageDAO;
    }

    /**
     * creates a new scrapbook and optionally seeds an initial cover page at page_order 0
     * @param {Object} payload scrapbook fields
     * @param {number} actorUserId authenticated owner id
     * @returns {Promise<Object>} created scrapbook record
     */
    async createScrapbook(payload = {}, actorUserId) {
        const userId = payload.user_id ?? actorUserId;
        if (!userId) {
            throw new ServiceError("user_id is required to create a scrapbook", 400, "user_id", "VALIDATION_ERROR");
        }

        const title = payload.title && String(payload.title).trim();
        if (!title) {
            throw new ServiceError("Scrapbook title is required", 400, "title", "VALIDATION_ERROR");
        }

        const description = payload.description !== undefined && payload.description !== null
            ? String(payload.description).trim()
            : null;
        const isPublic = payload.is_public !== undefined ? Boolean(payload.is_public) : true;

        const result = await this.scrapbookDAO.createScrapbook({
            user_id: userId,
            title,
            description,
            is_public: isPublic,
        });

        const createdScrapbook = await this.scrapbookDAO.findById(result.insertId);

        // optionally create a cover page at index 0 when requested and PageDAO is available
        if (payload.createCoverPage && this.pageDAO) {
            await this.pageDAO.createPage({
                user_id: userId,
                scrapbook_id: createdScrapbook.id,
                title: `${title} Cover`,
                page_type: "scrapbook_page",
                page_order: 0,
                is_blendable: true,
                is_public: isPublic,
            });
        }

        return createdScrapbook;
    }

    /**
     * gets a scrapbook by id, attaching its pages and enforcing is_public for non-owners
     * @param {number} scrapbookId
     * @param {number|null} [requesterUserId=null]
     * @returns {Promise<Object>}
     */
    async getScrapbookById(scrapbookId, requesterUserId = null) {
        const scrapbook = await this.scrapbookDAO.findById(scrapbookId);
        if (!scrapbook) {
            throw new ServiceError("Scrapbook not found", 404, "scrapbookId", "NOT_FOUND");
        }

        const isOwner = requesterUserId !== null && scrapbook.user_id === requesterUserId;
        if (!scrapbook.is_public && !isOwner) {
            throw new ServiceError("Scrapbook is private", 403, "is_public", "FORBIDDEN");
        }

        if (this.pageDAO) {
            const pages = await this.pageDAO.findByScrapbookId(scrapbookId, {
                includePrivate: isOwner,
            });
            return { ...scrapbook, pages };
        }

        return scrapbook;
    }

    /**
     * lists scrapbooks for a user, including private ones only when viewing your own scrapbooks
     * @param {number} ownerUserId
     * @param {number|null} [requesterUserId=null]
     * @returns {Promise<Array<Object>>}
     */
    async getScrapbooksByUser(ownerUserId, requesterUserId = null) {
        const includePrivate = requesterUserId !== null && ownerUserId === requesterUserId;
        return this.scrapbookDAO.findByUserId(ownerUserId, { includePrivate });
    }

    /**
     * searches public scrapbooks by owner username and/or title
     * @param {Object} filters
     * @param {string} [filters.username]
     * @param {string} [filters.title]
     * @returns {Promise<Array<Object>>}
     */
    async searchScrapbooks(filters = {}) {
        return this.scrapbookDAO.searchScrapbooks(filters, { includePrivate: false });
    }

    /**
     * updates scrapbook metadata or is_public visibility after verifying ownership
     * @param {number} scrapbookId
     * @param {Object} updates
     * @param {number} actorUserId
     * @returns {Promise<Object>}
     */
    async updateScrapbook(scrapbookId, updates = {}, actorUserId) {
        const existing = await this.scrapbookDAO.findById(scrapbookId);
        if (!existing) {
            throw new ServiceError("Scrapbook not found", 404, "scrapbookId", "NOT_FOUND");
        }

        if (existing.user_id !== actorUserId) {
            throw new ServiceError("Not authorized to edit this scrapbook", 403, "user_id", "FORBIDDEN");
        }

        const safeUpdates = {};

        if (updates.title !== undefined) {
            const trimmedTitle = String(updates.title).trim();
            if (!trimmedTitle) {
                throw new ServiceError("Scrapbook title cannot be empty", 400, "title", "VALIDATION_ERROR");
            }
            safeUpdates.title = trimmedTitle;
        }

        if (updates.description !== undefined) {
            safeUpdates.description = updates.description === null
                ? null
                : String(updates.description).trim();
        }

        if (updates.is_public !== undefined) {
            safeUpdates.is_public = Boolean(updates.is_public);
        }

        await this.scrapbookDAO.updateScrapbook(scrapbookId, safeUpdates);
        return this.scrapbookDAO.findById(scrapbookId);
    }

    /**
     * deletes a scrapbook if owned by actorUserId
     * @param {number} scrapbookId
     * @param {number} actorUserId
     * @returns {Promise<{ deleted: boolean }>}
     */
    async deleteScrapbook(scrapbookId, actorUserId) {
        const existing = await this.scrapbookDAO.findById(scrapbookId);
        if (!existing) {
            throw new ServiceError("Scrapbook not found", 404, "scrapbookId", "NOT_FOUND");
        }

        if (existing.user_id !== actorUserId) {
            throw new ServiceError("Not authorized to delete this scrapbook", 403, "user_id", "FORBIDDEN");
        }

        await this.scrapbookDAO.deleteScrapbook(scrapbookId);
        return { deleted: true };
    }
}

module.exports = ScrapbookService;