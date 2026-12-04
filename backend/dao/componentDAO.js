// data access object for components table
// backend/dao/componentDAO.js

class ComponentDAO {
    // have caller pass the database connection as an argument when instantiating a new ComponentDAO class
    // (dependency injection)
    constructor(conn) {
        // handle no conn
        if (!conn) {
            throw new Error("ComponentDAO requires a database connection");
        }

        this.conn = conn;
    }

    /**
     * normalizes JSON content_data before writing to MySQL
     * @param {Object|Array|string|null|undefined} data component content_data payload
     * @returns {string|null} serialized JSON string, raw string, or null
     */
    formatContentData(data) {
        // pass null when omitted so MySQL JSON column stores SQL NULL cleanly
        if (data === undefined || data === null) {
            return null;
        }
        // convert plain JS objects/arrays into JSON strings for parameterized queries
        return typeof data === "object" ? JSON.stringify(data) : data;
    }

    /**
     * inserts a new component onto a page
     * @param {Object} componentData component fields including position, size, z_index, and content_data
     * @returns {Promise<Object>} resolves with insert query result or rejects with database error
     */
    async createComponent(componentData = {}) {
        // extract fields with defaults matching the components table schema
        const {
            page_id,
            component_type,
            position_x = 0,
            position_y = 0,
            width = 200,
            height = 200,
            z_index = 0,
            content_data = null,
        } = componentData;

        // parameterized (for preventing injection) sql command
        const sql = `
            INSERT INTO components (
                page_id,
                component_type,
                position_x,
                position_y,
                width,
                height,
                z_index,
                content_data
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            page_id,
            component_type,
            position_x,
            position_y,
            width,
            height,
            z_index,
            this.formatContentData(content_data),
        ];

        // wrap query in a Promise so async/await callers can await the db result
        return new Promise((resolve, reject) => {
            this.conn.query(sql, params, (err, result) => {
                if (err) {
                    // pass database error up to service layer
                    return reject(err);
                }
                resolve(result);
            });
        });
    }

    /**
     * finds a single component by id
     * @param {number} componentId primary key of component
     * @returns {Promise<Object|null>} resolves with component row or null if not found
     */
    async findById(componentId) {
        const sql = `
            SELECT
                id,
                page_id,
                component_type,
                position_x,
                position_y,
                width,
                height,
                z_index,
                content_data
            FROM components
            WHERE id = ?
            LIMIT 1
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [componentId], (err, rows) => {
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
- lists all components on a page ordered by z_index (back-to-front)
- @param {number} pageId id of parent page
- @returns {Promise<Array<Object>>} resolves with array of component rows
     */
    async findByPageId(pageId) {
        // omit ORDER BY in SQL so MySQL does not allocate extra sort memory over JSON content_data
        const sql = `
            SELECT
                id,
                page_id,
                component_type,
                position_x,
                position_y,
                width,
                height,
                z_index,
                content_data
            FROM components
            WHERE page_id = ?
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [pageId], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                const sorted = (rows || []).slice().sort((a, b) => {
                    const zDiff = (Number(a.z_index) || 0) - (Number(b.z_index) || 0);
                    if (zDiff !== 0) return zDiff;
                    return (Number(a.id) || 0) - (Number(b.id) || 0);
                });
                resolve(sorted);
            });
        });
    }

    /**
     * updates position, dimensions, z_index layer order, or content_data on a component
     * @param {number} componentId primary key of component
     * @param {Object} updates key/value map of allowed fields to update
     * @returns {Promise<Object>} resolves with update query result
     */
    async updateComponent(componentId, updates = {}) {
        // whitelist allowed columns so unexpected properties never enter SQL
        const allowedColumns = [
            "component_type",
            "position_x",
            "position_y",
            "width",
            "height",
            "z_index",
            "content_data",
        ];

        const setClauses = [];
        const params = [];

        // loop through allowed columns and only include keys that were passed
        for (const col of allowedColumns) {
            if (Object.prototype.hasOwnProperty.call(updates, col) && updates[col] !== undefined) {
                setClauses.push(`${col} = ?`);
                params.push(col === "content_data" ? this.formatContentData(updates[col]) : updates[col]);
            }
        }

        // nothing to update
        if (setClauses.length === 0) {
            return { affectedRows: 0 };
        }

        params.push(componentId);
        const sql = `UPDATE components SET ${setClauses.join(", ")} WHERE id = ?`;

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
     * deletes a component by id
     * @param {number} componentId primary key of component
     * @returns {Promise<Object>} resolves with delete query result
     */
    async deleteComponent(componentId) {
        const sql = "DELETE FROM components WHERE id = ?";

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [componentId], (err, result) => {
                if (err) {
                    return reject(err);
                }
                resolve(result);
            });
        });
    }
}

// export the ComponentDAO class blueprint to any file that calls require() to import it
module.exports = ComponentDAO;