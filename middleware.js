const jwt = require("jsonwebtoken")

function authMiddleware(req, res, next){
    const token = req.headers.token;

    try {
        const decoded = jwt.verify(token, "khyatiTrelloPassword123");
        const userId = decoded.userId;
        if(userId){
            req.userId = userId;
            next();
        }
    }  catch(err){
        res.status(403).json({
            message: "Token is incorrect"
        })
        return; 
    }
}

module.exports = {
    authMiddleware: authMiddleware
}