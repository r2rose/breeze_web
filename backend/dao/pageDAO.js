// data access object for pages table
// backend/dao/pageDAO.js

const Page = require("../models/Page");
class PageDAO {
    // have caller pass the database connection as an argument when instantiating a new PageDAO class
    // (dependency injection)
    constructor(conn) {
        // handle no conn
        if (!conn) {
            throw new Error("PageDAO requires a database connection");
        }

        this.conn = conn;
    }

    /**
     * helper to format page_config before sending to database
     * @param {Object|Array|string|null|undefined} config 
     * @returns 
     */
    formatPageConfig(config) {
        // pass null when omitted so mysql json column. stores sql null cleanly
        if (config === undefined || config === null) {
            return null;
        }
        return typeof config === "object" ? JSON.stringify(config) : config;
    }

    /**
     * inserts a new page into the database
     * @param {Object} pageData Page instance ( via pageDatabaseData() ) or a plain object
     * @returns {Promise<Object>} resolves with query result or rejects with database error
     */
    async createPage(pageData) {
        const pageRecord = pageData && typeof pageData.pageDatabaseData === "function"
            ? pageData.pageDatabaseData()
            : pageData || {};

        // extract properties with defaults matching schema
        const {
            user_id, 
            scrapbook_id = null, 
            title, 
            page_type = "standalone", 
            page_order = 0, 
            is_blendable = true, 
            source_page_id = null, 
            is_public = true, 
            page_config = null
        } = pageRecord;
        
        const sql = `
            INSERT INTO pages (
                user_id,
                scrapbook_id,
                title,
                page_type,
                page_order,
                is_blendable,
                source_page_id,
                is_public,
                page_config
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            user_id,
            scrapbook_id,
            title,
            page_type,
            page_order,
            is_blendable,
            source_page_id,
            is_public,
            this.formatPageConfig(page_config),
        ];

        return new Promise( (resolve, reject) => {
            this.conn.query(sql, params, (err, result) => {
                if(err) {
                    return reject(err);
                }
                resolve(result);
            });
        });
    }

    /**
     * 
     * @param {number} pageId 
     * @returns {Promise<Page|null>} resolves with Page instance or null if not found
     */
    async findById(pageId) {
        const sql = `
            SELECT
                id,
                user_id,
                scrapbook_id,
                title,
                page_type,
                page_order,
                is_blendable,
                source_page_id,
                is_public,
                page_config,
                created_at
            FROM pages
            WHERE id = ?
            LIMIT 1
        `;

        return new Promise ((resolve, reject) => {
            this.conn.query(sql, [pageId], (err, rows) => {
                // handle db error
                if (err) {
                    return reject(err);
                }
                // handle no match found
                if (!rows || rows.length === 0) {
                    return resolve(null);
                }
                // page constructor 
                resolve(new Page(rows[0]));
            });
        });
    }

    /**
     * 
     * @param {number} scrapbookId id of a parent scrapbook
     * @param {Object} [options] optional query filters
     * @param {boolean} [options.includePrivate=false] include private pages when true 
     * @returns {Promise<Array<Page>>}
     */
    async findByScrapbookId(scrapbookId, {includePrivate=false} = {}) {
        // filter out private pages unless requested by page owner
        const visibilityClause = includePrivate ? "" : " AND is_public = TRUE";
        const sql = `
            SELECT
                id,
                user_id,
                scrapbook_id,
                title,
                page_type,
                page_order,
                is_blendable,
                source_page_id,
                is_public,
                page_config,
                created_at
            FROM pages
            WHERE scrapbook_id = ?${visibilityClause}
            ORDER BY page_order ASC, id ASC
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [scrapbookId], (err, rows) => {
                if(err) {
                    return reject(err);
                }
                resolve((rows || []).map((row) => new Page (row)));
            });
        });
    }

    /**
     * lists pages owned by a user ordered by page_order
     * @param {number} userId id of page owner
     * @param {Object} [options] optional query filters
     * @param {boolean} [options.includePrivate=false] include private pages when true
     * @returns {Promise<Array<Page>>} resolves with array of Page instances
     */
    async findByUserId(userId, { includePrivate = false } = {}) {
        const visibilityClause = includePrivate ? "" : " AND is_public = TRUE";
        const sql = `
            SELECT
                id,
                user_id,
                scrapbook_id,
                title,
                page_type,
                page_order,
                is_blendable,
                source_page_id,
                is_public,
                page_config,
                created_at
            FROM pages
            WHERE user_id = ?${visibilityClause}
            ORDER BY page_order ASC, id ASC
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [userId], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve((rows || []).map((row) => new Page(row)));
            });
        });
    }

    /**
     * searches pages by owner username and/or page title
     * @param {Object} [filters] search filter criteria
     * @param {string} [filters.username] owner username match
     * @param {string} [filters.title] page title substring match
     * @param {Object} [options] visibility options
     * @param {boolean} [options.includePrivate=false] include private pages when true
     * @returns {Promise<Array<Page>>} resolves with array of matching Page instances
     */
    async searchPages({ username = "", title = "" } = {}, { includePrivate = false } = {}) {
        // join users so callers can search by owner username without exposing raw ids in UI
        const conditions = [];
        const params = [];

        if (!includePrivate) {
            conditions.push("p.is_public = TRUE");
        }

        if (username && username.trim() !== "") {
            conditions.push("u.username LIKE ?");
            params.push(`%${username.trim()}%`);
        }

        if (title && title.trim() !== "") {
            conditions.push("p.title LIKE ?");
            params.push(`%${title.trim()}%`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const sql = `
            SELECT
                p.id,
                p.user_id,
                p.scrapbook_id,
                p.title,
                p.page_type,
                p.page_order,
                p.is_blendable,
                p.source_page_id,
                p.is_public,
                p.page_config,
                p.created_at,
                u.username AS owner_username
            FROM pages p
            INNER JOIN users u ON p.user_id = u.id
            ${whereClause}
            ORDER BY p.created_at DESC, p.page_order ASC, p.id ASC
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, params, (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve((rows || []).map((row) => new Page(row)));
            });
        });
    }

    /**
     * gets the next 0-indexed page_order for a scrapbook (0 if no pages exist yet)
     * @param {number} scrapbookId id of parent scrapbook
     * @returns {Promise<number>} next page_order index
     */
    async getNextPageOrder(scrapbookId) {
        const sql = `
            SELECT COALESCE(MAX(page_order) + 1, 0) AS nextOrder
            FROM pages
            WHERE scrapbook_id = ?
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [scrapbookId], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                const nextOrder = rows && rows[0] ? Number(rows[0].nextOrder) : 0;
                resolve(Number.isNaN(nextOrder) ? 0 : nextOrder);
            });
        });
    }

    /**
     * updates allowed fields on a page (such as title, page_order, is_public, page_config)
     * @param {number} pageId primary key of page
     * @param {Object} updates key/value map of fields to update
     * @returns {Promise<Object>} resolves with query update result
     */
    async updatePage(pageId, updates = {}) {
        // whitelist allowed columns so unexpected properties never enter SQL
        const allowedColumns = [
            "scrapbook_id",
            "title",
            "page_type",
            "page_order",
            "is_blendable",
            "source_page_id",
            "is_public",
            "page_config",
        ];

        const setClauses = [];
        const params = [];

        // loop through allowed columns and only include keys that were passed
        for (const col of allowedColumns) {
            if (Object.prototype.hasOwnProperty.call(updates, col) && updates[col] !== undefined) {
                setClauses.push(`${col} = ?`);
                params.push(col === "page_config" ? this.formatPageConfig(updates[col]) : updates[col]);
            }
        }

        // nothing to update
        if (setClauses.length === 0) {
            return { affectedRows: 0 };
        }

        params.push(pageId);
        const sql = `UPDATE pages SET ${setClauses.join(", ")} WHERE id = ?`;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, params, (err, result) => {
                if (err) {
                    return reject(err);
                }
                resolve(result);
            });
        });
    }

    /**
     * re-indexes remaining pages in a scrapbook to contiguous 0, 1, 2... order
     * @param {number} scrapbookId id of parent scrapbook
     * @returns {Promise<void>}
     */
    async reindexScrapbookPages(scrapbookId) {
        const pages = await this.findByScrapbookId(scrapbookId, { includePrivate: true });

        // keep cover at index 0 and renumber remaining pages cleanly after deletions/moves
        for (let index = 0; index < pages.length; index += 1) {
            if (pages[index].page_order !== index) {
                await this.updatePage(pages[index].id, { page_order: index });
            }
        }
    }

    /**
     * deletes a page by id
     * @param {number} pageId primary key of page
     * @returns {Promise<Object>} resolves with delete query result
     */
    async deletePage(pageId) {
        const sql = "DELETE FROM pages WHERE id = ?";

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [pageId], (err, result) => {
                if (err) {
                    return reject(err);
                }
                resolve(result);
            });
        });
    }
}

module.exports = PageDAO;