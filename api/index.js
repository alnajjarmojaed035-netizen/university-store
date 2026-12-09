let app;try{app=require("../server/src/index.js");}catch(e){app=function(req,res){res.statusCode=500;res.setHeader("Content-Type","application/json");res.end(JSON.stringify({bootError:e.message,stack:e.stack}));};}
module.exports=app;
