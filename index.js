const express = require("express");
const { authMiddleware } = require("./middleware")
const jwt = require("jsonwebtoken");

// S1. DESIGN THE DB SCHEMA
// users - id, username, password
// orgs - id, title,description, admin, members
// boards - id, title, orgId
// issues - id, title, boardId, state (next-up, in-progress, done, archived)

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
//                C) WRITE THE MIDDLEWARE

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

app.post("/board", authMiddleware, (req, res) => {
    const userId = req.userId;
    const orgId = req.body.orgId;

    const organization = ORGANIZATIONS.find(o => o.id === orgId)
    if (!organization) {
        res.status(411).json({
            message: "Given organization doesnot exist."
        })
        return;
    }

    const hasRights = organization.members.find(u => u === userId) || organization.admin === userId
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to edit the organization"
        })
        return;
    }

    BOARDS.push({
        id: `board-${BOARDS_ID++}`,
        title: req.body.title,
        orgId: orgId
    })

    res.json({
        message: "Board added succesfully",
        id: `board-${BOARDS_ID - 1}`
    })
})

app.post("/issue", authMiddleware, (req, res) => {
    const userId = req.userId;
    const boardId = req.body.boardId;
    
    const board = BOARDS.find(b => b.id === boardId);
    if(!board){
        res.status(411).json({
            message: "Given board doesnot exist."
        })
        return;
    }

    const organization = ORGANIZATIONS.find(o => o.id=== board.orgId)
    if(!organization){
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = organization.members.find(u => u===userId) || organization.admin === userId;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to edit the board"
        })
        return;
    }

    if(req.body.state !== "next-up" && req.body.state !== "in-progress" && req.body.state !== "done" && req.body.state !== "archived"){
        res.status(411).json({
            message: "Issue status invalid"
        })
        return;
    }

    ISSUES.push({
        id: `issue-${ISSUES_ID++}`,
        title : req.body.title,
        boardId, 
        state : req.body.state
    })
    res.json({
        message: "ISSUE added succesfully",
        id: `issue-${ISSUES_ID - 1}`
    })
})

// READ ENDPOINT- (query params)

app.get("/organization", authMiddleware, (req, res) => {
    const userID = req.userId;
    const orgID = req.query.orgId;

    const organization = ORGANIZATIONS.find(o => o.id === orgID);
    if (!organization || organization.admin !== userID ) {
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

app.get("/board", authMiddleware, (req, res) => {
    const userID = req.userId;
    const boardID = req.query.boardId;

    const board = BOARDS.find(b => b.id === boardID)
    if (!board) {
        res.status(411).json({
            message: "Given board doesnot exist."
        })
        return;
    }

    const organization = ORGANIZATIONS.find(o => o.id=== board.orgId)
    if(!organization){
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = organization.members.find(u => u===userID) || organization.admin === userID;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to view the board"
        })
        return;
    }

    res.json({
        ...board,
    })
})

app.get("/issue", authMiddleware, (req, res) => {
    const userID = req.userId;
    const issueID = req.query.issueId;

    const issue = ISSUES.find(i => i.id === issueID)
    if (!issue) {
        res.status(411).json({
            message: "Given issue doesnot exist."
        })
        return;
    }

    const board = BOARDS.find(b => b.id=== issue.boardId)
    if(!board){
        res.status(411).json({
            message: "Given issue exists in a board which doesnot exist."
        })
        return;
    }

    const organization = ORGANIZATIONS.find(o => o.id=== board.orgId)
    if(!organization){
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = organization.members.find(u => u===userID) || organization.admin === userID;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to view the issue"
        })
        return;
    }

    res.json({
        ...issue,
    })
})

app.get("/members", authMiddleware, (req, res) => {
    const userID = req.userId;
    const orgID = req.query.orgId;

    const organization = ORGANIZATIONS.find(o => o.id === orgID);
    if (!organization || (organization.admin !== userID && !organization.members.find(u => u===userID))) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin/the member of the organization."
        })
        return;
    }

    res.json({
        members: organization.members.map(memberId => {
            const user = USERS.find(u => u.id === memberId)
            return {
                id: user.id,
                username: user.username
            }
        })
    })
})

// UPDATE ENDPOINTS - 
app.put("/issues", authMiddleware, (req, res) => {
    const userID = req.userId;
    const issueID = req.body.issueId;

    const issue = ISSUES.find(i => i.id === issueID)
    if (!issue) {
        res.status(411).json({
            message: "Given issue doesnot exist."
        })
        return;
    }

    const board = BOARDS.find(b => b.id=== issue.boardId)
    if(!board){
        res.status(411).json({
            message: "Given issue exists in a board which doesnot exist."
        })
        return;
    }

    const organization = ORGANIZATIONS.find(o => o.id=== board.orgId)
    if(!organization){
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = organization.members.find(u => u===userID) || organization.admin === userID;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to update the issue"
        })
        return;
    }

    if(req.body.state !== "next-up" && req.body.state !== "in-progress" && req.body.state !== "done" && req.body.state !== "archived"){
        res.status(411).json({
            message: "Issue status invalid"
        })
        return;
    }

    issue.state = req.body.state;
    res.json({
        message: "Issue state has been updated"
    })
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