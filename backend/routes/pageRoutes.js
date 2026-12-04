// express routes for pages crud, ordering, visibility, and search
// backend/routes/pageRoutes.js

const express = require("express");

const PageDAO = require("../dao/pageDAO");
const ScrapbookDAO = require("../dao/scrapbookDAO");
const PageService = require("../services/pageService");
const ServiceError = require("../utils/ServiceError");

const { requireAuth } = require("./auth");

// helper to validate positive integer route params so bad URLs return a clean 400 ServiceError
function parseId(rawId, fieldName = "id") {
	const parsed = Number(rawId);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		throw new ServiceError(`Invalid ${fieldName}`, 400, fieldName, "INVALID_ID");
	}
	return parsed;
}

// receive db conn as a parameter to match app.js and DAO dependency injection
module.exports = function (conn) {
	const router = express.Router();

	const pageDAO = new PageDAO(conn);
	const scrapbookDAO = new ScrapbookDAO(conn);
	const pageService = new PageService(pageDAO, scrapbookDAO);

	// SEARCH PAGES ENDPOINT - handle GET requests to /api/pages/search by owner username and/or title
	router.get("/search", async function (req, res, next) {
		try {
			const { username = "", title = "" } = req.query;
			const pages = await pageService.searchPages({ username, title });

			return res.status(200).json({ pages });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// PAGES BY USER ENDPOINT - handle GET requests to /api/pages/user/:userId
	router.get("/user/:userId", async function (req, res, next) {
		try {
			const ownerUserId = parseId(req.params.userId, "userId");
			const requesterUserId = req.session?.user?.id ?? null;

			let pages;
			if (typeof pageService.getPagesByUser === "function") {
				pages = await pageService.getPagesByUser(ownerUserId, requesterUserId);
			} else if (typeof pageDAO.findByUserId === "function") {
				const allUserPages = await pageDAO.findByUserId(ownerUserId);
				pages =
					requesterUserId === ownerUserId
						? allUserPages
						: (allUserPages || []).filter((p) => Boolean(p.is_public));
			} else {
				throw new ServiceError("Pages by user lookup is not implemented", 501);
			}

			return res.status(200).json({ pages });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// PAGES BY SCRAPBOOK ENDPOINT - handle GET requests to /api/pages/scrapbook/:scrapbookId
	router.get("/scrapbook/:scrapbookId", async function (req, res, next) {
		try {
			const scrapbookId = parseId(req.params.scrapbookId, "scrapbookId");
			const requesterUserId = req.session?.user?.id ?? null;
			const pages = await pageService.getPagesByScrapbook(scrapbookId, requesterUserId);

			return res.status(200).json({ pages });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// SINGLE PAGE ENDPOINT - handle GET requests to /api/pages/:pageId
	router.get("/:pageId", async function (req, res, next) {
		try {
			const pageId = parseId(req.params.pageId, "pageId");
			const requesterUserId = req.session?.user?.id ?? null;
			const page = await pageService.getPageById(pageId, requesterUserId);

			return res.status(200).json({ page });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// CREATE PAGE ENDPOINT - handle POST requests to /api/pages
	router.post("/", requireAuth, async function (req, res, next) {
		try {
			const actorUserId = req.session.user.id;
			const page = await pageService.createPage(req.body, actorUserId);

			return res.status(201).json({ page });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// UPDATE PAGE ENDPOINT - handle PATCH requests to /api/pages/:pageId
	router.patch("/:pageId", requireAuth, async function (req, res, next) {
		try {
			const pageId = parseId(req.params.pageId, "pageId");
			const actorUserId = req.session.user.id;
			const page = await pageService.updatePage(pageId, req.body, actorUserId);

			return res.status(200).json({ page });
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	// DELETE PAGE ENDPOINT - handle DELETE requests to /api/pages/:pageId
	router.delete("/:pageId", requireAuth, async function (req, res, next) {
		try {
			const pageId = parseId(req.params.pageId, "pageId");
			const actorUserId = req.session.user.id;
			const result = await pageService.deletePage(pageId, actorUserId);

			return res.status(200).json(result);
		} catch (err) {
			if (err instanceof ServiceError && err.statusCode) {
				return res.status(err.statusCode).json({
					error: err.message,
					code: err.code,
					field: err.field,
				});
			}
			return next(err);
		}
	});

	return router;
};