// import express module for building web server and handling routing
const express = require("express");

const AuthService = require("../services/authService");
const ServiceError = require("../utils/ServiceError");

// block unauthenticated requests to protected routes
function requireAuth(req, res, next) {
    // check that an active user session exists before continuing
    if (!req.session || !req.session.user) {
        return res.status(401).json({error: "Authentication required"});
    }

    // if user is authenticated, proceed to route handler
    return next();
}

// receive db conn as a parameter 
module.exports = function(conn) {
    // create a router
    const router = express.Router();

    // REGISTRATION ENDPOINT - handle POST requests to /register
    // req == incoming http request object; res == response object created by express for the http request (used to send data back to client/frontend)
    router.post("/register", async function(req, res, next) {
        try {
            // create an instance of the Auth service
            const authService = new AuthService(conn);
            // save service result in result variable
            const result = await authService.register(req.body);

            // set http result status to 201 (new resource created standard code) and convert the result into JSON then returns that result to the client
            return res.status(201).json(result);

        } catch (err) {
            // handle expected errors (ex: duplicate entry and/or invalid input)
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({error: err.message});
            }

            // handle unexpected errors
            return next(err);
        }
    });

    // LOGIN ENDPOINT - handle post requests to /login
    router.post("/login", async function(req, res, next) {
        try {
            const authService = new AuthService(conn);
            const result = await authService.login(req.body);

            // attach safe user returned by auth service to the session
            req.session.user = result.user;

            // save session
            req.session.save((err) => {
                // pass session save errors to express error middleware
                if (err) {
                    return next(err);
                }
                return res.status(200).json(result);
            });
        } catch (err) {
            // handle expected errors (400 invalid input, 401 invalid credentials)
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({error: err.message});
            }
            return next(err);
        }
    });

    // CURRENT SESSION ENDPOINT - check if there is an active logged-in session
    router.get("/me", function(req, res) {
        if (!req.session || !req.session.user) {
            return res.status(401).json({user:null});
        }
        return res.status(200).json({user: req.session.user});
    });

    // LOGOUT ENDPOINT - logout active user session; destroy session on server and clear browser session cookie
    router.post("/logout", function(req, res, next) {
        if (!req.session) {
            return res.status(200).json({message: "Logged out"});
        }

        // destroy active session on the server
        req.session.destroy((err) => {
            // logout error message
            if (err) {
                return next(err);
            }
            res.clearCookie("connect.sid", {
                path:"/",
                httpOnly: true,
                sameSite: "lax"
            });
            return res.status(200).json({message: "Logged out successfully!"});
        });
    });

    // PROFILE ENDPOINT - get logged-in user's data
    router.get("/profile", requireAuth, function(req, res) {
        return res.status(200).json({user: req.session.user});
    });

    // export the configured router so it can be used in app.js
    return router;
};

module.exports.requireAuth = requireAuth;