// service layer for canvas component placement, layering (z_index), and ownership checks
// backend/services/componentService.js

const ServiceError = require("../utils/ServiceError");

class ComponentService {
    // inject component and page dao
    constructor(componentDAO, pageDAO) {
        if (!componentDAO) {
            throw new ServiceError("ComponentService requires a ComponentDAO instance", 500, null, "MISSING_DEPENDENCY");
        }
        if (!pageDAO) {
            throw new ServiceError("ComponentService requires a PageDAO instance", 500, null, "MISSING_DEPENDENCY");
        }

        this.componentDAO = componentDAO;
        this.pageDAO = pageDAO;
    }

    /**
     * helper to ensure caller owns the target page before mutating its components
     * @param {number} pageId
     * @param {number} actorUserId
     * @returns {Promise<Page>}
     */
    async assertPageOwner(pageId, actorUserId) {
        const page = await this.pageDAO.findById(pageId);
        if (!page) {
            throw new ServiceError("Page not found", 404, "pageId", "NOT_FOUND");
        }
        if (page.user_id !== actorUserId) {
            throw new ServiceError("Not authorized to modify components on this page", 403, "user_id", "FORBIDDEN");
        }
        return page;
    }

    /**
     * lists components on a page, respecting page visibility for non-owners
     * @param {number} pageId
     * @param {number|null} [requesterUserId=null]
     * @returns {Promise<Array<Object>>}
     */
    async getComponentsByPage(pageId, requesterUserId = null) {
        const page = await this.pageDAO.findById(pageId);
        if (!page) {
            throw new ServiceError("Page not found", 404, "pageId", "NOT_FOUND");
        }

        const isOwner = requesterUserId !== null && page.user_id === requesterUserId;
        if (!page.is_public && !isOwner) {
            throw new ServiceError("Page is private", 403, "is_public", "FORBIDDEN");
        }

        return this.componentDAO.findByPageId(pageId);
    }

    /**
     * creates a new component on a page owned by actorUserId
     * @param {number} pageId
     * @param {Object} payload
     * @param {number} actorUserId
     * @returns {Promise<Object>}
     */
    async createComponent(pageId, payload = {}, actorUserId) {
        await this.assertPageOwner(pageId, actorUserId);

        const componentType = payload.component_type && String(payload.component_type).trim();
        if (!componentType) {
            throw new ServiceError("component_type is required", 400, "component_type", "VALIDATION_ERROR");
        }

        const existingComponents = await this.componentDAO.findByPageId(pageId);
        const maxZIndex = existingComponents.reduce(
            (max, item) => Math.max(max, Number(item.z_index) || 0),
            -1
        );

        const result = await this.componentDAO.createComponent({
            page_id: pageId,
            component_type: componentType,
            position_x: Number.isFinite(Number(payload.position_x)) ? Number(payload.position_x) : 0,
            position_y: Number.isFinite(Number(payload.position_y)) ? Number(payload.position_y) : 0,
            width: Number.isFinite(Number(payload.width)) ? Number(payload.width) : 200,
            height: Number.isFinite(Number(payload.height)) ? Number(payload.height) : 200,
            z_index: payload.z_index !== undefined && Number.isFinite(Number(payload.z_index))
                ? Number(payload.z_index)
                : maxZIndex + 1,
            content_data: payload.content_data ?? {},
        });

        return this.componentDAO.findById(result.insertId);
    }

    /**
     * updates position, size, z_index, or content_data on a component after ownership check
     * @param {number} componentId
     * @param {Object} updates
     * @param {number} actorUserId
     * @returns {Promise<Object>}
     */
    async updateComponent(componentId, updates = {}, actorUserId) {
        const existing = await this.componentDAO.findById(componentId);
        if (!existing) {
            throw new ServiceError("Component not found", 404, "componentId", "NOT_FOUND");
        }

        await this.assertPageOwner(existing.page_id, actorUserId);

        const safeUpdates = {};
        const numericFields = ["position_x", "position_y", "width", "height", "z_index"];

        for (const field of numericFields) {
            if (updates[field] !== undefined) {
                const num = Number(updates[field]);
                if (!Number.isFinite(num)) {
                    throw new ServiceError(`${field} must be a valid number`, 400, field, "VALIDATION_ERROR");
                }
                safeUpdates[field] = num;
            }
        }

        if (updates.component_type !== undefined) {
            const trimmedType = String(updates.component_type).trim();
            if (!trimmedType) {
                throw new ServiceError("component_type cannot be empty", 400, "component_type", "VALIDATION_ERROR");
            }
            safeUpdates.component_type = trimmedType;
        }

        if (updates.content_data !== undefined) {
            safeUpdates.content_data = updates.content_data;
        }

        await this.componentDAO.updateComponent(componentId, safeUpdates);
        return this.componentDAO.findById(componentId);
    }

    /**
     * deletes a component after verifying ownership of its parent page
     * @param {number} componentId
     * @param {number} actorUserId
     * @returns {Promise<{ deleted: boolean }>}
     */
    async deleteComponent(componentId, actorUserId) {
        const existing = await this.componentDAO.findById(componentId);
        if (!existing) {
            throw new ServiceError("Component not found", 404, "componentId", "NOT_FOUND");
        }

        await this.assertPageOwner(existing.page_id, actorUserId);
        await this.componentDAO.deleteComponent(componentId);
        return { deleted: true };
    }
}

module.exports = ComponentService;