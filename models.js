const mongoose = require("mongoose")

const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// users - id, username, password
// orgs - id, title,description, admin, members
// boards - id, title, orgId
// issues - id, title, boardId, state (next-up, in-progress, done, archived)

const userSchema = new mongoose.Schema({
    username: String,
    password: String
})

const organizationSchema = new mongoose.Schema({
    title: String,
    description: String,
    admin: mongoose.Schema.Types.ObjectId,
    members: [mongoose.Schema.Types.ObjectId]
})

const boardSchema = new mongoose.Schema({
    title: String,
    orgId: mongoose.Schema.Types.ObjectId
})

const issueSchema = new mongoose.Schema({
    title: String,
    description: String,
    boardId: mongoose.Schema.Types.ObjectId,
    state: String
})

const userModel = mongoose.model("users", userSchema)
const organizationModel = mongoose.model("organizations", organizationSchema)
const boardModel = mongoose.model("boards", boardSchema)
const issueModel = mongoose.model("issues", issueSchema)

module.exports ={
    userModel,
    organizationModel,
    boardModel,
    issueModel
}