// data access object for users table
// backend/dao/userDAO.js

const User = require("../models/User");
class UserDAO{
    // have caller pass the database connection as an argument when instantiating a new UserDAO class
    // (dependency injection)
    // this is the mold
    constructor(conn) {
        // handle no conn 
        if (!conn) {
            throw new Error("UserDAO requires a database connection");
        }

        this.conn = conn;
    }

    /*  note: these are special js documentation markers (below)
        - tell code editor and doc generators that this is special documentation for the function below
        - parameter tag documents the arguments/parameters the function takes (input)
        - returns tag documents what the function returns (output) 
            - since database queries take time, the function is asynchronous and returns a Promise that later wraps an object
    */

    /**
     * inserts a new user into the database
     * @param {Object} userData User instance or object containing name, email, username, hashedPass, and salt
     * @returns {Promise<Object>} resolves with query result or rejects with database error
     */

    // DAO function for creating a user - inserts user into the database
    async createUser(userData) {

        const userRecord = userData && typeof userData.userDatabaseData === "function"
            ? userData.userDatabaseData()
            : userData || {};

        /*
        extract properties/data values from the userData object
        note: js object destructuring looks inside the userData object, finds the matching keys, takes the corresponding values, and creates local variables for each of them 
        */
        const {name, email, username, hashed_password, salt} = userRecord;

        // handle missing hashed password or salt
        if (!hashed_password || !salt) {
            throw new Error("UserDAO.createUser requires hashed_password and salt");
        }

        // paremeterized (for preventing injection) sql command
        const sql = "INSERT INTO users (name, email, username, hashed_password, salt) VALUES (?, ?, ?, ?, ?)";

        // wrap query in a Promise; promise represents task that will finish in the future; starts the job and waits for it to resolve or reject
        return new Promise((resolve, reject) => {
            // runs query and then calls arrow function with either an error or the query result
            this.conn.query(
                sql, 
                [name, email, username, hashed_password, salt], 
                (err, result) => {
                    if (err) {
                        // pass database error to service layer
                        return reject(err);
                    }
                    resolve(result);
                }
            );
        });
    }

    
    /**
     * looks up a user by username 
     * @param {string} username 
     * @return {Promise<User|null>}
     */
    async findByUsername(username) {
        const sql = `
            SELECT id, name, email, username, hashed_password, salt, created_at
            FROM users
            WHERE username = ?
            LIMIT 1
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [username], (err, rows) => {
                // handle database errors
                if (err) {
                    return reject(err);
                }
                // handle no match found
                if (!rows || rows.length === 0) {
                    return resolve(null);
                }
                resolve(new User(rows[0]));
            });
        });
    }


    /**
     * 
     * @param {string} email 
     * @returns {Promise<User|null>}
     */
    async findByEmail(email) {
        const sql = `
            SELECT id, name, email, username, hashed_password, salt, created_at
            FROM users
            WHERE email = ?
            LIMIT 1
        `;

        return new Promise((resolve, reject) => {
            this.conn.query(sql, [email], (err, rows) => {
                // handle database error
                if (err) {
                    return reject(err);
                }
                // handle no matches
                if (!rows || rows.length === 0) {
                    return resolve(null);
                }
                return resolve(new User(rows[0]));
            });
        });
    }

}

// export the UserDAO class blueprint to any file that calls require() to import it
module.exports = UserDAO;