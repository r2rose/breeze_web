// data access object for pages table
// backend/dao/pageDAO.js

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
     * inserts a new page into the database
     * @param {Object} pageData Page instance ( via pageDatabaseData() ) or a plain object
     * @returns {Promise<Object>} resolves with query result or rejects with database error
     */
    async createPage(pageData) {
        const pageRecord = pageData && typeof pageData.pageDatabaseData === "function"
            ? pageData.pageDatabaseData()
            : pageData || {};

        // extract properties
        const {user_id, scrapbook_id, title, page_type, page_order, is_blendable, source_page_id, is_public, page_config} = pageRecord;

        // if page_config exists and is a js object, convert the js object to JSON. otherwise, store as is
        const formattedConfig = page_config && typeof page_config === "object"
            ? JSON.stringify(page_config)
            : page_config;
        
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
            formattedConfig,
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
}

module.exports = PageDAO;