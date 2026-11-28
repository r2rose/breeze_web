// transaction db helpers
// backend/utils/transactionHelpers.js


function beginTransaction(conn) {
    return new Promise((resolve, reject) => {
        // .beginTransaction comes from the mysql2 library
        conn.beginTransaction((err) => {
            if (err) return reject(err);
            resolve();
        });
    });
}

function commit(conn) {
    return new Promise((resolve, reject) => {
        // .commit comes from the mysql2 library
        conn.commit((err) => {
            if (err) return reject(err);
            resolve();
        });
    });
}

function rollback(conn) {
    return new Promise((resolve) => {
        // .rollback comes from the mysql2 library
        conn.rollback(() => resolve());
    });
}

/**
 * runs an async operation inside a SQL transaction on the given database connection
 */
async function transaction(conn, work) {
    await beginTransaction(conn);
    try {
        const result = await work(conn);
        await commit(conn);
        return result;
    } catch (err) {
        await rollback(conn);
        throw err;
    }
}

module.exports = {transaction};