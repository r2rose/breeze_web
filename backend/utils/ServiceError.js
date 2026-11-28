// custom error class for the service layer
// inherits js built-in Error class

/**
 * creates a new ServiceError instance
 * 
 * @param {string} message error message 
 * @param {number} [statusCode = 400] HTTP status code associated with the error
 * @param {?string} [field = null] input/field causing error
 * @param {string} [code = "SERVICE_ERROR"] error code
 */
class ServiceError extends Error {
    constructor(message, statusCode = 400, field = null, code = "SERVICE_ERROR") {
        // super - the custom class constructor calls parent class (js built-in Error class) with message as an argument
        super(message);
        // custom class attribute override
        this.name = "ServiceError";
        // custom class additional attributes
        this.statusCode = statusCode;
        this.field = field;
        this.code = code;
    }
}

// module export for importing in other files
module.exports = ServiceError