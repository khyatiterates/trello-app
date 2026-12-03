const express = require("express");
const { authMiddleware } = require("./middleware")
const jwt = require("jsonwebtoken");

// S1. DESIGN THE DB SCHEMA
// users - id, username, password
// orgs - id, title,description, admin, members
// boards - id, title, orgId
// issues - id, title, boardId, state (nextup, in_progress, done, archived)

let USER_ID = 1;
let ORAGNIZATIONS_ID = 1;
let BOARDS_ID = 1;
let ISSUES_ID = 1;

const USERS = [];
const ORGANIZATIONS = [];
const BOARDS = [];
const ISSUES = [];

const app = express();
app.use(express.json());

// S2 : BACKEND - A) DESIGN ALL THE ROUTES
//                B) IMPLEMENT YOUR ROUTES

// CREATE ENDPOINTS- 
app.post("/signup", (req, res) => {
    const username = req.body.username
    const password = req.body.password

    const userExists = USERS.find(u => u.username === username)
    if (userExists) {
        res.status(411).json({
            message: "User with this username already exists."
        })
        return;
    }
    USERS.push({
        username,
        password,
        id: USER_ID++
    })
    res.json({
        message: "Sign-up successful."
    })
})

app.post("/signin", (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const userExits = USERS.find(u => u.username === username && u.password === password)

    if (!userExits) {
        res.status(403).json({
            message: "Incorrect credentials used."
        })
        return;
    }

    // create a jwt for the user
    const token = jwt.sign({
        userId: userExits.id
    }, "khyatiTrelloPassword123")

    res.json({
        token,
        username
    })
})

// authenticated route - middle ware
app.post("/organization", authMiddleware, (req, res) => {
    const userId = req.userId
    ORGANIZATIONS.push({
        id: `org-${ORAGNIZATIONS_ID++}`,
        title: req.body.title,
        description: req.body.description,
        admin: userId,
        members: []
    })
    res.json({
        message: "Organization created",
        id: `org-${ORAGNIZATIONS_ID - 1}`
    })
})

app.post("/add-member-to-org", authMiddleware, (req, res) => {
    const userID = req.userId;
    const orgId = req.body.orgId;
    const memberUsername = req.body.memberUsername;

    const organization = ORGANIZATIONS.find(o => o.id === orgId);
    if (!organization || organization.admin !== userID) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    const member = USERS.find(u => u.username === memberUsername)
    if (!member) {
        res.status(411).json({
            message: "Member doesnot exist."
        })
        return;
    }

    const memberAlreadyExits = organization.members.find(m => m === member.id)
    if (memberAlreadyExits) {
        res.status(411).json({
            message: "Member already exists in the organization."
        })
        return;
    }

    organization.members.push(member.id);
    res.json({
        message: "Member added"
    })
})

app.post("/board", (req, res) => {
    
})

app.post("/issue", (req, res) => {

})

// READ ENDPOINT- (query params)

app.get("/organization", authMiddleware, (req, res) => {
    const userID = req.userId;
    const orgID = req.query.orgId;

    const organization = ORGANIZATIONS.find(o => o.id === orgID);
    if (!organization || organization.admin !== userID) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    res.json({
        ...organization,
        members: organization.members.map(memberId => {
            const user = USERS.find(u => u.id === memberId)
            return {
                id: user.id,
                username: user.username
            }
        })
    })
})

app.get("/board", (req, res) => {

})

app.get("/issue", (req, res) => {

})

app.get("/members", (req, res) => {

})

// UPDATE ENDPOINTS - 
app.put("/issues", (req, res) => {

})

// DELETE ENDPOINTS -
app.delete("/members", authMiddleware, (req, res) => {
    const userID = req.userId;
    const orgId = req.body.orgId;
    const memberUsername = req.body.memberUsername;

    const organization = ORGANIZATIONS.find(o => o.id === orgId);
    if (!organization || organization.admin !== userID) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    const member = USERS.find(u => u.username === memberUsername)
    if (!member) {
        res.status(411).json({
            message: "Member does not exist."
        })
        return;
    }

    if (!organization.members.find(u => u === member.id)) {
        res.status(411).json({
            message: "Member not present in the organization"
        })
        return;
    }

    organization.members = organization.members.filter(u => u !== member.id)
    res.json({
        message: "Member deleted succesfully"
    })
})


app.listen(3000)