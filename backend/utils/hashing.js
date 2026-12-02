// hashing utility
// backend/utils/hashing.js

// node.js built-in crypto hashing for passwords
const crypto = require("crypto")

// hashing variables
const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH = 64;
const DIGEST = "sha512"
const SALT_BYTES = 16;

function hashPassword(password) {
    // generate a salt
    const salt = crypto.randomBytes(SALT_BYTES).toString("hex");
    const derivedKey = crypto.pbkdf2Sync(
        password,
        salt,
        PBKDF2_ITERATIONS,
        KEY_LENGTH,
        DIGEST
    );
    return {
        salt,
        hash: derivedKey.toString("hex"),
    };
}

function verifyPassword(password, salt, storedHash) {
    // re-run pbkdf2 using user's saved salt
    // do not generate new salt on login
    const derivedKey = crypto.pbkdf2Sync(
        password,
        salt,
        PBKDF2_ITERATIONS,
        KEY_LENGTH,
        DIGEST
    );
    // convert saved hex string from mysql back into a raw byte buffer
    const storedKey = Buffer.from(storedHash, "hex");

    if (derivedKey.length !== storedKey.length) {
        return false;
    }

    // constant-time comparison prevents timing side-channel leaks when checking hashes
    return crypto.timingSafeEqual(derivedKey, storedKey);
}

module.exports = {hashPassword, verifyPassword};