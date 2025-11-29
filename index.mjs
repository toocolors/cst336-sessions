// Imports
import express from 'express';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import session from 'express-session';

// global variables

// Setup app
const app = express();
app.set('view engine', 'ejs');
app.use(express.static('public'));

// for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

// Setting up session settings
app.set('trust proxy', 1);
app.use(session({
    secret: 'keyboard cat',
    resave: false,
    saveUninitialized: true
}));

// Setting up database connection pool
const pool = mysql.createPool({
    host: "uc13jynhmkss3nve.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "p7aa7s6tzbltwbel",
    password: "m44soeu3klikxe8c",
    database: "nhqpjxnataa2zuy1",
    connectionLimit: 10,
    waitForConnections: true
});
const conn = await pool.getConnection();

// GET Routes
app.get('/', isNotAuthenticated, (req, res) => {
    // Send/Render
    res.render('login');
}); // root

// logout
app.get('/logout', isAuthenticated, (req, res) => {
    // Destroy session
    req.session.destroy();

    // Redirect to login
    res.redirect('/');
})

// myProfile
app.get('/myProfile', isAuthenticated, (req, res) => {
    res.render('profile', {
        "user": req.session.user
    });
}); // myProfile

// welcome
app.get('/welcome', isAuthenticated, (req, res) => {
    res.render('welcome');
}); // welcome

// signup
app.get('/signup', isNotAuthenticated, (req, res) => {
    // Render page
    res.render('signup');
}); // signup

// POST ROUTES
// post login
app.post('/login', async (req, res) => {
    // Get username and password
    let username = req.body.username;
    let password = req.body.password;
    
    let passwordHash = '';

    // Get passwordHash
    // Build SQL Statement
    let sql = `
        SELECT *
        FROM admin
        WHERE username = ?`;

    // Execute SQL
    const [rows] = await conn.query(sql, [username]);
    if(rows.length > 0) {
        passwordHash = rows[0].password;
    }

    // Compare hash
    let match = await bcrypt.compare(password, passwordHash);

    // Check password
    if (match) {
        req.session.authenticated = true;
        req.session.user = username;
        res.render('welcome');
    } else {
        res.redirect('/');
    }
}); // post login

// post signup
app.post('/signup', async (req, res) => {
    // Get username and password
    let username = req.body.username;
    let password = req.body.password;

    // Check if username and password are valid
    if (username == '' || username.length > 8) {
        // Rerender signup page with message
        res.render('signup', {
            'error': 'Invalid username'
        });
        return;
    }
    if (password == '') {
        // Rerender signup page with message
        res.render('signup', {
            'error': 'Invalid password'
        });
        return;
    }

    // Check if username exists
    // Build SQL Statement
    let sql = `
        SELECT *
        FROM admin
        WHERE username = ?`;

    // Execute SQL
    const [rows] = await conn.query(sql, [username]);

    // Check if user exists
    if (rows.length > 0) {
        // Rerender signup page with message
        res.render('signup', {
            'error': 'Username not available.'
        });
        return;
    }

    // Hash password
    const hash = bcrypt.hashSync(password, 10);

    // Insert user into database
    // Build SQL statement
    let sqlInsert = `
        INSERT INTO admin (username, password)
        VALUES (?, ?)`;

    // Execute SQL
    const [rowsInsert] = await conn.query(sqlInsert, [username, hash]);

    // Render login page
    res.redirect('/');
}); // post signup

// TEST ROUTES
// dbTest
app.get('/dbTest', async (req, res) => {
    // Get SQL Data
    // Build SQL Statement
    let sql = `
        SELECT *
        FROM q_authors`;

    // Execute SQL
    const [rows] = await conn.query(sql);

    // Send data
    res.send(rows);
}); // dbTest

// Listen on port 3000
app.listen(3000, () => {
   console.log('server started');
});


// Functions
function isAuthenticated(req, res, next) {
    if(!req.session.authenticated) {
        res.redirect('/');
    } else {
        next();
    }
} // isAuthenticated

function isNotAuthenticated(req, res, next) {
    if(req.session.authenticated) {
        res.redirect('welcome')
    } else {
        next();
    }
}