require("dotenv").config();

const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose")
const { authMiddleware } = require("./middleware")
const { userModel, organizationModel, boardModel, issueModel } = require("./models");
const z = require("zod")

const app = express();
app.use(express.json());

const signupSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6)
})

// CREATE ENDPOINTS- 
app.post("/signup", async (req, res) => {
    const {data, success, error} = signupSchema.safeParse(req.body);
    if(!success){
        res.status(403).json({
            message: "Invalid Inputs",
            error: JSON.parse(error)
        })
        return;
    }

    const username = data.username
    const password = data.password

    const userExists = await userModel.findOne({
        username
    })
    if (userExists) {
        res.status(411).json({
            message: "User with this username already exists."
        })
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await userModel.create({
        username,
        password: hashedPassword
    })

    res.json({
        message: "Sign-up successful.",
        id: newUser._id
    })
})

app.post("/signin", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const userExists = await userModel.findOne({
        username
    })

    if (!userExists) {
        res.status(403).json({
            message: "Incorrect credentials used."
        })
        return;
    }

    const validatePassword = await bcrypt.compare(password, userExists.password);

    if(!validatePassword){
        res.status(403).json({
            message: "Incorrect credentials used."
        })
        return;
    }

    const token = jwt.sign({
        userId: userExists._id
    }, process.env.JWT_SECRET)

    res.json({
        token,
        userId: userExists._id
    })
})

app.post("/organization", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const title = req.body.title;
    const description = req.body.description;

    const organization = await organizationModel.create({
        title,
        description,
        admin: userId,
        members: []
    })

    res.json({
        message: "Organization created",
        id: organization._id
    })
})

app.post("/add-member-to-org", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const orgId = req.body.orgId;
    const memberUsername = req.body.memberUsername;

    const organization = await organizationModel.findOne({
        _id: orgId
    })
    if (!organization || organization.admin.toString() !== userId) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    const member = await userModel.findOne({
        username: memberUsername
    })
    if (!member) {
        res.status(411).json({
            message: "Member doesnot exist."
        })
        return;
    }

    const memberAlreadyExits = await organization.members.find(m => m.toString() === member._id.toString())
    if (memberAlreadyExits) {
        res.status(411).json({
            message: "Member already exists in the organization."
        })
        return;
    }

    organization.members.push(member._id);
    await organization.save()
    res.json({
        message: "Member added"
    })
})

app.post("/board", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const orgId = req.body.orgId;

    const organization = await organizationModel.findOne({
        _id: orgId
    })
    if (!organization) {
        res.status(411).json({
            message: "Given organization doesnot exist."
        })
        return;
    }

    const hasRights = await organization.members.find(u => u.toString() === userId) || organization.admin.toString() === userId
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to edit the organization"
        })
        return;
    }

    const newBoard = await boardModel.create({
        title: req.body.title,
        orgId
    })

    res.json({
        message: "Board added succesfully",
        id: newBoard._id
    })
})

app.post("/issue", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const boardId = req.body.boardId;

    const board = await boardModel.findOne({
        _id: boardId
    });
    if (!board) {
        res.status(411).json({
            message: "Given board doesnot exist."
        })
        return;
    }

    const organization = await organizationModel.findOne({
        _id: board.orgId
    })
    if (!organization) {
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = await organization.members.find(u => u.toString() === userId) || organization.admin.toString() === userId;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to edit the board"
        })
        return;
    }

    if (req.body.state !== "next-up" && req.body.state !== "in-progress" && req.body.state !== "done" && req.body.state !== "archived") {
        res.status(411).json({
            message: "Issue status invalid"
        })
        return;
    }

    const newIssue = await issueModel.create({
        title: req.body.title,
        description: req.body.description,
        state: req.body.state,
        boardId
    })
    res.json({
        message: "Issue added succesfully",
        id: newIssue._id
    })
})

// READ ENDPOINT- (query params)

app.get("/organization", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const orgId = req.query.orgId;

    const organization = await organizationModel.findOne({
        _id: orgId
    });
    if (!organization || organization.admin.toString() !== userId) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    const members = await userModel.find({
        _id: organization.members
    })

    const admin = await userModel.findOne({
        _id: organization.admin
    }).select("username _id")

    res.json({
        organization: {
            title: organization.title,
            description: organization.description,
            admin : admin,
            members: members.map(m => ({
                username: m.username,
                id: m._id
            }))
        }
    })
})

app.get("/board", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const boardId = req.query.boardId;

    const board = await boardModel.findOne({
        _id: boardId
    })
    if (!board) {
        res.status(411).json({
            message: "Given board doesnot exist."
        })
        return;
    }

    const organization = await organizationModel.findOne({
        _id: board.orgId
    })
    if (!organization) {
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = await organization.members.find(u => u.toString() === userId) || organization.admin.toString() === userId;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to view the board"
        })
        return;
    }

    res.json({
        board: {
            title: board.title,
            orgId: board.orgId,
            _id: board._id
        }
    })
})

app.get("/issue", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const issueId = req.query.issueId;

    const issue = await issueModel.findOne({
        _id: issueId
    })
    if (!issue) {
        res.status(411).json({
            message: "Given issue doesnot exist."
        })
        return;
    }

    const board = await boardModel.findOne({
        _id: issue.boardId
    })
    if (!board) {
        res.status(411).json({
            message: "Given issue exists in a board which doesnot exist."
        })
        return;
    }

    const organization = await organizationModel.findOne({
        _id: board.orgId
    })
    if (!organization) {
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = await organization.members.find(u => u.toString() === userId.toString()) || organization.admin.toString() === userId;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to view the issue"
        })
        return;
    }

    res.json({
        issue: {
            title: issue.title,
            description: issue.description,
            state: issue.state,
            boardId: issue.boardId,
            _id: issue._id
        }
    })
})

app.get("/members", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const orgId = req.query.orgId;

    const organization = await organizationModel.findOne({
        _id: orgId
    });
    if (!organization || (organization.admin.toString() !== userId && !organization.members.find(u => u.toString() === userId))) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin/the member of the organization."
        })
        return;
    }

    const members = await Promise.all(
        organization.members.map(async memberId => {
            const user = await userModel.findOne({
                _id: memberId
            })
            return {
                id: user._id,
                username: user.username
            }
        })
    )
    res.json({
        members
    })
})

// UPDATE ENDPOINTS - 
app.put("/issue", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const issueId = req.body.issueId;

    const issue = await issueModel.findOne({
        _id: issueId
    })
    if (!issue) {
        res.status(411).json({
            message: "Given issue doesnot exist."
        })
        return;
    }

    const board = await boardModel.findOne({
        _id: issue.boardId
    })
    if (!board) {
        res.status(411).json({
            message: "Given issue exists in a board which doesnot exist."
        })
        return;
    }

    const organization = await organizationModel.findOne({
        _id: board.orgId
    })
    if (!organization) {
        res.status(411).json({
            message: "Given board exists in an organization which doesnot exist."
        })
        return;
    }

    const hasRights = await organization.members.find(u => u.toString() === userId) || organization.admin.toString() === userId;
    if (!hasRights) {
        res.status(411).json({
            message: "User doesnot has right to update the issue"
        })
        return;
    }

    if (req.body.state !== "next-up" && req.body.state !== "in-progress" && req.body.state !== "done" && req.body.state !== "archived") {
        res.status(411).json({
            message: "Issue status invalid"
        })
        return;
    }

    issue.state = req.body.state;
    await issue.save();

    res.json({
        message: "Issue state has been updated"
    })
})

// DELETE ENDPOINTS -
app.delete("/members", authMiddleware, async (req, res) => {
    const userId = req.userId;
    const orgId = req.body.orgId;
    const memberUsername = req.body.memberUsername;

    const organization = await organizationModel.findOne({
        _id: orgId
    });
    if (!organization || organization.admin.toString() !== userId) {
        res.status(411).json({
            message: "Either organization doesnot exist or you are not the admin."
        })
        return;
    }

    const member = await userModel.findOne({
        username: memberUsername
    })
    if (!member) {
        res.status(411).json({
            message: "Member does not exist."
        })
        return;
    }

    if (!organization.members.find(u => u.toString() === member._id.toString())) {
        res.status(411).json({
            message: "Member not present in the organization"
        })
        return;
    }

    organization.members = organization.members.filter(u => u.toString() !== member._id.toString())
    await organization.save()
    res.json({
        message: "Member deleted succesfully"
    })

})

mongoose
    .connect(process.env.MONGO_URI)
    .then(()=>{
        app.listen(process.env.PORT || 3000, ()=>{
            console.log("Server is running")
        })
    })
    .catch(err =>{
        console.log("MongoDB connection failed - ", err)
    })