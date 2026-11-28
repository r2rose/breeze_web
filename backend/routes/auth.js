// import express module for building web server and handling routing
const express = require("express");

const AuthService = require("../services/authService");
const ServiceError = require("../utils/ServiceError");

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
    router.post("/login", function(req, res) {
        // extract form field values
        let plainPass = req.body.password; 
        let username = req.body.username;
        
        // hash the entered password using the exact same algorithm and salt to compare it against the database
        let hashedPass = crypt.pbkdf2Sync(plainPass, salt, hashRounds, hashLength, 'sha512').toString('hex');
        
        // write a sql query to search for a user matching both the username and hashed password
        let sql = 'SELECT * FROM users WHERE username = ? AND password = ?';

        // execute the query using the username and newly hashed password
        conn.query(sql, [username, hashedPass], function(err, result) {
            // ff the query itself fails, send the error back as a response
            if(err) {
                res.send(err);
            } else {
                // check if no match user/password combination was found
                // if the result array is empty, it means no matching user/password combination was found
                if (result.length == 0) {
                    res.send('<p>The login credentials were incorrect. Please try again.<br><a href="login.html">Login here</a></p>');
                }
                else {
                    // upon successful login (with valid credentials), store the user object in the session
                    req.session.user = {
                        id: result[0].id,
                        username: result[0].username
                    };
                    // send success message and link to profile page
                    res.send(`<p>You have logged in successfully, ${username}! <br>Visit your <a href="/profile">Profile</a></p>`);
                }
            } 
        });
    });

    // PROFILE ENDPOINT - get logged-in user's data
    router.get("/profile", function(req, res) {
        // if user session does not exist
        if (!req.session.user) 
            // user is not logged in
            res.send('You are not logged in. Please <a href="login.html">login here</a>');
        else
            res.send(`Welcome ${req.session.user.username}! This is your profile. (More to come here soon) <br><a href="/logout">Logout</a>`);
    })

    // LOGOUT ENDPOINT - logout active user session
    router.get("/logout", function(req, res){
        // destroy active session on the server
        req.session.destroy((err) => {
            // logout error message
            if (err) res.send("Error logging out");
            else res.send('Logged out successfully! <a href="login.html">Login Here</a>');
        });
    })

    // export the configured router so it can be used in app.js
    return router;
};