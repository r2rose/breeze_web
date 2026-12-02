// express routes for canvas components on a page
// backend/routes/componentRoutes.js

const express = require("express");

const ComponentDAO = require("../dao/componentDAO");
const PageDAO = require("../dao/pageDAO");
const ComponentService = require("../services/componentService");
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

    // instantiate DAOs and service with injected database connection
    const componentDAO = new ComponentDAO(conn);
    const pageDAO = new PageDAO(conn);
    const componentService = new ComponentService(componentDAO, pageDAO);

    // COMPONENTS BY PAGE ENDPOINT - handle GET requests to /api/components/page/:pageId
    router.get("/page/:pageId", async function(req, res, next) {
        try {
            const pageId = parseId(req.params.pageId, "pageId");
            const requesterUserId = req.session?.user?.id ?? null;
            const components = await componentService.getComponentsByPage(pageId, requesterUserId);

            return res.status(200).json({ components });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // CREATE COMPONENT ENDPOINT - handle POST requests to /api/components/page/:pageId
    router.post("/page/:pageId", requireAuth, async function(req, res, next) {
        try {
            const pageId = parseId(req.params.pageId, "pageId");
            const actorUserId = req.session.user.id;
            const component = await componentService.createComponent(pageId, req.body, actorUserId);

            return res.status(201).json({ component });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // UPDATE COMPONENT ENDPOINT - handle PATCH requests to /api/components/:componentId
    router.patch("/:componentId", requireAuth, async function(req, res, next) {
        try {
            const componentId = parseId(req.params.componentId, "componentId");
            const actorUserId = req.session.user.id;
            const component = await componentService.updateComponent(componentId, req.body, actorUserId);

            return res.status(200).json({ component });
        } catch (err) {
            if (err instanceof ServiceError && err.statusCode) {
                return res.status(err.statusCode).json({ error: err.message, code: err.code, field: err.field });
            }
            return next(err);
        }
    });

    // DELETE COMPONENT ENDPOINT - handle DELETE requests to /api/components/:componentId
    router.delete("/:componentId", requireAuth, async function(req, res, next) {
        try {
            const componentId = parseId(req.params.componentId, "componentId");
            const actorUserId = req.session.user.id;
            const result = await componentService.deleteComponent(componentId, actorUserId);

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