// data access object for scrapbooks table
// backend/dao/scrapbookDAO.js

class ScrapbookDAO {
    // have caller pass the database connection as an argument when instantiating a new ScrapbookDAO class
    // (dependency injection)
    constructor(conn) {
        // handle no conn
        if (!conn) {
            throw new Error("ScrapbookDAO requires a database connection");
        }

        this.conn = conn;
    }

    /**
     * inserts a new scrapbook into the database
     * @param {Object} scrapbookData plain object or model data for a scrapbook
     * @returns {Promise<Object>} resolves with query result or rejects with database error
     */
    async createScrapbook(scrapbookData = {}) {
        const {
            user_id,
            title,
            description = null,
            is_public = true,
        } = scrapbookData;

        // parameterized (for preventing injection) sql command
        const sql = `
            INSERT INTO scrapbooks (user_id, title, description, is_public)
            VALUES (?, ?, ?, ?)
        `;

        // wrap query in a Promise so async/await callers can await the db result
        return new Promise((resolve, reject) => {
            this.conn.query(
                sql,
                [user_id, title, description, is_public],
                (err, result) => {
                    if (err) {
                        // pass database error up to service layer
                        return reject(err);
                    }
                    resolve(result);
                }
            );
        });
    }

    /**
     * finds a single scrapbook by id
     * @param {number} scrapbookId primary key of scrapbook
     * @returns {Promise<Object|null>} resolves with scrapbook row or null if not found
     */
    async findById(scrapbookId) {
        const sql = `
            SELECT id, user_id, title, description, is_public, created_at
            FROM scrapbooks
            WHERE id = ?
            LIMIT 1
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [scrapbookId], (err, rows) => {
                // handle database error
                if (err) {
                    return reject(err);
                }
                // handle no match found
                if (!rows || rows.length === 0) {
                    return resolve(null);
                }
                resolve(rows[0]);
            });
        });
    }

    /**
     * lists scrapbooks belonging to a user, optionally including private ones
     * @param {number} userId id of scrapbook owner
     * @param {Object} [options] optional query filters
     * @param {boolean} [options.includePrivate=false] include private scrapbooks when true
     * @returns {Promise<Array<Object>>} resolves with array of scrapbook rows
     */
    async findByUserId(userId, { includePrivate = false } = {}) {
        // filter out private scrapbooks unless explicitly requested by service layer
        const visibilityClause = includePrivate ? "" : " AND is_public = TRUE";
        const sql = `
            SELECT id, user_id, title, description, is_public, created_at
            FROM scrapbooks
            WHERE user_id = ?${visibilityClause}
            ORDER BY created_at DESC, id DESC
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [userId], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows || []);
            });
        });
    }

    /**
     * searches scrapbooks by owner username and/or scrapbook title
     * @param {Object} [filters] search filter criteria
     * @param {string} [filters.username] owner username match
     * @param {string} [filters.title] scrapbook title substring match
     * @param {Object} [options] visibility options
     * @param {boolean} [options.includePrivate=false] include private scrapbooks when true
     * @returns {Promise<Array<Object>>} resolves with array of matching scrapbook rows
     */
    async searchScrapbooks({ username = "", title = "" } = {}, { includePrivate = false } = {}) {
        // join users so search supports owner username without exposing raw ids in UI
        const conditions = [];
        const params = [];

        if (!includePrivate) {
            conditions.push("s.is_public = TRUE");
        }

        if (username && username.trim() !== "") {
            conditions.push("u.username LIKE ?");
            params.push(`%${username.trim()}%`);
        }

        if (title && title.trim() !== "") {
            conditions.push("s.title LIKE ?");
            params.push(`%${title.trim()}%`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const sql = `
            SELECT
                s.id,
                s.user_id,
                s.title,
                s.description,
                s.is_public,
                s.created_at,
                u.username AS owner_username
            FROM scrapbooks s
            INNER JOIN users u ON s.user_id = u.id
            ${whereClause}
            ORDER BY s.created_at DESC, s.id DESC
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, params, (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows || []);
            });
        });
    }

    /**
     * updates allowed fields on a scrapbook (title, description, is_public)
     * @param {number} scrapbookId primary key of scrapbook
     * @param {Object} updates key/value map of fields to update
     * @returns {Promise<Object>} resolves with query update result
     */
    async updateScrapbook(scrapbookId, updates = {}) {
        // whitelist allowed columns so unexpected properties never enter SQL
        const allowedColumns = ["title", "description", "is_public"];
        const setClauses = [];
        const params = [];

        // loop through allowed columns and only include keys that were passed
        for (const col of allowedColumns) {
            if (Object.prototype.hasOwnProperty.call(updates, col) && updates[col] !== undefined) {
                setClauses.push(`${col} = ?`);
                params.push(updates[col]);
            }
        }

        // nothing to update
        if (setClauses.length === 0) {
            return { affectedRows: 0 };
        }

        params.push(scrapbookId);
        const sql = `UPDATE scrapbooks SET ${setClauses.join(", ")} WHERE id = ?`;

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
     * deletes a scrapbook by id (cascades child pages via foreign key)
     * @param {number} scrapbookId primary key of scrapbook
     * @returns {Promise<Object>} resolves with delete query result
     */
    async deleteScrapbook(scrapbookId) {
        const sql = "DELETE FROM scrapbooks WHERE id = ?";

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [scrapbookId], (err, result) => {
                if (err) {
                    return reject(err);
                }
                resolve(result);
            });
        });
    }
}

// export the ScrapbookDAO class blueprint to any file that calls require() to import it
module.exports = ScrapbookDAO;