// user model
// backend/models/User.js

// models are used for holding and formatting data across requests and responses

class User {
    /**
     * User model
     * 
     * @param {Object} data
     * @param {number|null} [data.id]
     * @param {string} data.name
     * @param {string} data.email
     * @param {string} data.username
     * @param {string|null} [data.hashed_password]
     * @param {string|null} [data.salt]
     * @param {string|Date|null} [data.created_at]
     */
    constructor({
        id = null,
        name,
        email,
        username,
        hashed_password = null,
        salt = null,
        created_at = null
    // = {} is a safe fallback; service layer handles validation
    } = {}) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.username = username;
        this.hashed_password = hashed_password;
        this.salt = salt;
        this.created_at = created_at;
    }

    // hashed_password and salt should not leave the backend
    /**
     * public JSON user data representation with no password or salt data
     */ 
    userPublicJSON() {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
            username: this.username,
        };
    }

    /**
     * full user record representation
     */
    userDatabaseData() {
        return{
            id: this.id,
            name: this.name,
            email: this.email,
            username: this.username,
            hashed_password: this.hashed_password,
            salt: this.salt,
            created_at: this.created_at
        };
    }
}

module.exports = User;