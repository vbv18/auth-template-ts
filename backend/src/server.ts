import app from "./app.js";
import { ENV } from "./config/config.js";
import { connectToDB } from "./config/database.js";


async function startServer() {
    await connectToDB();

    app.listen(ENV.PORT, () => {
        console.log(`Server listening on ${ENV.PORT}`);
    });
}


startServer();