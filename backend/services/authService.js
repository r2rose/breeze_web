// service layer for user auth
// backend/services/authService.js

const User = require("../models/User");
const Page = require("../models/Page");
const UserDAO = require("../dao/userDAO");
const PageDAO = require("../dao/pageDAO");

const {transaction} = require("../utils/transactionHelpers");
const ServiceError = require("../utils/ServiceError");
const hashPassword = require("../utils/hashing");

class AuthService {
    /**
     * @param {Object} conn active database connection
     */
    constructor(conn) {
        if (!conn) {
            throw new Error("AuthService requires a database connection");
        }
        
        this.conn = conn;
    }

    async register(userData) {
        // -- 1. unpack and validate inputs -- //
        const {cleanName, cleanEmail, cleanUsername, password} = this.#validateRegistrationInput(userData);

        // -- 2. hash password -- //
        const {salt, hash} = await hashPassword(password);
        
        try {
            const result = await transaction(this.conn, async (txConn) => {
                const userDAO = new UserDAO(txConn);
                const pageDAO = new PageDAO(txConn);
                
                const userResult = await userDAO.createUser(
                    new User({
                        name: cleanName,
                        email: cleanEmail,
                        username: cleanUsername,
                        salt,
                        hashed_password: hash
                    })
                );
                
                const userId = userResult.insertId;

                // default profile page is made for new users
                const defaultProfilePage = Page.defaultProfile({
                    userId,
                    username: cleanUsername
                });

                const pageResult = await pageDAO.createPage(defaultProfilePage);

                // return safe data
                return {
                    user: {
                        id: userId,
                        name: cleanName,
                        email: cleanEmail,
                        username: cleanUsername
                    },
                    profilePage: {
                        id: pageResult.insertId,
                        user_id: userId,
                        title: defaultProfilePage.title
                    }
                };
            });
            return result;
        } catch (err) {
            if (err.code === "ER_DUP_ENTRY") {
                const details = `${err.sqlMessage || ""} ${err.message || ""}`.toLowerCase();

                if (details.includes("email")) {
                    throw new ServiceError("Email is already in use", 409);
                }

                if (details.includes("username")) {
                    throw new ServiceError("Username is already taken", 409);
                }

                throw new ServiceError("Username or email is already in use", 409);
            }
            throw err;
        }
    }

    #validateRegistrationInput(userData) {
        // input destructuring
        const {name, email, username, password} = userData || {};

        // if the name input is a string, trim (remove whitespace from beginning and end). otherwise set cleanName to an empty string
        const cleanName = typeof name === "string" ? name.trim() : "";
        // if the email input is a string, trim. otherwise set cleanEmail to an empty string
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        // if the username input is a string, trim. otherwise, set cleanUsername to an empty string
        const cleanUsername = typeof username === "string" ? username.trim() : "";

        // -- 1. enforce validation rules -- //
        /*
            name -> non-empty; 100 char max
            email -> email format
            username -> 4 chars minimum; 20 chars maximum; letters, numbers, and special characters (_, -, .)
            password -> 8 chars min
        */

        // throw errors if any rules are not met
        if (!cleanName || cleanName.length > 100) {
            throw new ServiceError("Name is required and must be 100 characters or fewer", 400);
        }

        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            throw new ServiceError("A valid email address is required", 400);
        }

        if (!cleanUsername || !/^[a-zA-Z0-9_.-]{4,20}$/.test(cleanUsername)) {
            throw new ServiceError("Username must be 4-20 characters and contain only letters, numbers, '-', '_', or '.'", 400);
        }

        if (typeof password !== "string" || password.length < 8 || password.trim().length === 0) {
            throw new ServiceError("Password must be at least 8 characters", 400)
        }

        return {cleanName, cleanEmail, cleanUsername, password};
    }

}

module.exports = AuthService;