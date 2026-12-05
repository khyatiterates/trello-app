const jwt = require("jsonwebtoken")

function authMiddleware(req, res, next){
    const token = req.headers.token;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;
        if(!userId){
            res.status(403).json({
                message: "Invalid token payload"
            });
            return ;
        }
        req.userId = userId;
        next();
    }  catch(err){
        res.status(403).json({
            message: "Token is incorrect"
        })
        return; 
    }
}

module.exports = {
    authMiddleware
}