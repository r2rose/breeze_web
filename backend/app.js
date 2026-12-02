require('dotenv').config(); // loads env variables into process.env
const express = require("express"); // imports the express module
const app = express(); // creates the express application object
const path = require('path'); //import node.js path module

const session = require("express-session");	// import express-session for tracking user login states across requests
const cookieParser = require("cookie-parser");	// import cookie-parser for parsing cookies sent by browser

//app.use(express.static(path.join(__dirname, 'html'))); // register breeze app html folder as the directory for static files
//console.log("Serving static files from:", path.join(__dirname, 'html')); // debugging

const cors = require("cors");

// allow vite dev server origin and send/receive session cookies
app.use(cors({
	origin: "http://localhost:5173",
	credentials: true
}))

// -- parsing functions --
app.use(express.urlencoded({ extended: true })); // use express middleware function for parsing url-encoded requests (used in standard HTML form submissions)
app.use(express.json()); // parse json requests (commonly used by react frontends)

app.use(cookieParser());	// enable cookie-parser so app can read cookies
app.use(session({
	secret: process.env.SESSION_SECRET || "dev-breeze-secret-change-me", // secret key to securely sign the session ID cookie
	resave: false, // prevent re-saving the session if nothing changed
	saveUninitialized: false, // prevent storing empty/uninitialized sessions
	rolling: true, // reset session maxAge timer on active requests
	cookie: {
		maxAge: 60000 * 60, //set the session cookie to last one hour
		httpOnly: true, // prevent cookie from being accessed by client-side js
		secure: false, // set false for running locally, for now; this is set to true behind HTTPS in prod
		sameSite: "lax" // allows the session cookie on normal top-level link navigation, but blocks sending it on cross-site subrequests/POSTs to help prevent cross-site request forgery
	}
}));

const mysql = require("mysql2"); // uses new mysql package
// create the connection
const conn = mysql.createConnection(
{host:"localhost",user:"root",password:process.env.ROOTPASS,database:"art_platform",port:3306});

// try to connect to MySQL DB and handle an error
conn.connect(function(err)
{
	if(err) {
		console.log("Couldnt connect to MySQL",err);
		process.exit(1); // stop the process/app if the database can't connect
	} else {
		console.log("Database connection established");
		// start Express web server
		// binds app to port 3000 and continuously listens for incoming HTTP requests
		app.listen(3000, () => {
			console.log("Server is running live on port 3000");
		});
	}
	
});

// import the auth routes file and pass database connection (conn) into it
const authRoutes = require("./routes/auth.js")(conn);

const scrapbookRoutes = require("./routes/scrapbookRoutes.js")(conn);
const pageRoutes = require("./routes/pageRoutes.js")(conn);
const componentRoutes = require("./routes/componentRoutes.js")(conn);

app.use("/", authRoutes);
app.use("/api/scrapbooks", scrabookRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/components", componentRoutes);