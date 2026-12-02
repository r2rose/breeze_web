// express routes for scrapbooks crud, visibility, and search
// backend/routes/scrapbookRoutes.js

const express = require("express");

const ScrapbookDAO = require("../dao/scrapbookDAO");
const PageDAO = require("../dao/pageDAO");
const ScrapbookService = require("../services/scrapbookService");
const ServiceError = require("../utils/ServiceError");

const { requireAuth } = require("./auth");

// helper to validate positive integer route params so bad urls return a clean 400 ServiceError
function parseId(rawId, fieldName = "id") {
    const parsed = Number(rawId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new ServiceError(`Invalid ${fieldName}`, 400, fieldName, "INVALID_ID");
    }
    return parsed;
}

// receive db conn as a parameter to match app.js and DAO dependency injection
module.exports = function(conn) {
    // create a router
    const router = express.Router();

    // instantiate daos and service with injected database connection
    const scrapbookDAO = new ScrapbookDAO(conn);
    const pageDAO = new PageDAO(conn);
    const scrapbookService = new ScrapbookService(scrapbookDAO, pageDAO);

    // SEARCH SCRAPBOOKS ENDPOINT - handle GET requests to /api/scrapbooks/search by username and/or title
    router.get("/search", async function(req, res, next) {
        try {
            const { username = "", title = "" } = req.query;
            const results = await scrapbookService.searchScrapbooks({ username, title });

            return res.status(200).json({ scrapbooks: results });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // SCRAPBOOKS BY USERNAME ENDPOINT - handle GET requests to /api/scrapbooks/username/:username
    router.get("/username/:username", async function(req, res, next) {
        try {
            const targetUsername = String(req.params.username || "").trim();
            if (!targetUsername) {
                throw new ServiceError("Invalid username", 400, "username", "INVALID_USERNAME");
            }

            const results = await scrapbookService.searchScrapbooks({ username: targetUsername });
            return res.status(200).json({ scrapbooks: results });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // SCRAPBOOKS BY USER ID ENDPOINT - handle GET requests to /api/scrapbooks/user/:userId
    router.get("/user/:userId", async function(req, res, next) {
        try {
            const ownerUserId = parseId(req.params.userId, "userId");
            // pass logged-in user id if present so owners can see their own private scrapbooks
            const requesterUserId = req.session?.user?.id ?? null;
            const scrapbooks = await scrapbookService.getScrapbooksByUser(ownerUserId, requesterUserId);

            return res.status(200).json({ scrapbooks });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // SINGLE SCRAPBOOK ENDPOINT - handle GET requests to /api/scrapbooks/:scrapbookId
    router.get("/:scrapbookId", async function(req, res, next) {
        try {
            const scrapbookId = parseId(req.params.scrapbookId, "scrapbookId");
            const requesterUserId = req.session?.user?.id ?? null;
            const scrapbook = await scrapbookService.getScrapbookById(scrapbookId, requesterUserId);

            return res.status(200).json({ scrapbook });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // CREATE SCRAPBOOK ENDPOINT - handle POST requests to /api/scrapbooks
    router.post("/", requireAuth, async function(req, res, next) {
        try {
            // always derive actor from authenticated session rather than trusting body user_id
            const actorUserId = req.session.user.id;
            const scrapbook = await scrapbookService.createScrapbook(req.body, actorUserId);

            return res.status(201).json({ scrapbook });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // UPDATE SCRAPBOOK ENDPOINT - handle PATCH requests to /api/scrapbooks/:scrapbookId
    router.patch("/:scrapbookId", requireAuth, async function(req, res, next) {
        try {
            const scrapbookId = parseId(req.params.scrapbookId, "scrapbookId");
            const actorUserId = req.session.user.id;
            const scrapbook = await scrapbookService.updateScrapbook(scrapbookId, req.body, actorUserId);

            return res.status(200).json({ scrapbook });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // DELETE SCRAPBOOK ENDPOINT - handle DELETE requests to /api/scrapbooks/:scrapbookId
    router.delete("/:scrapbookId", requireAuth, async function(req, res, next) {
        try {
            const scrapbookId = parseId(req.params.scrapbookId, "scrapbookId");
            const actorUserId = req.session.user.id;
            const result = await scrapbookService.deleteScrapbook(scrapbookId, actorUserId);

            return res.status(200).json(result);
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // export configured router so it can be mounted in app.js
    return router;
};