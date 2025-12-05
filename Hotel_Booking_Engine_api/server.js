const express = require("express");
const app = express();
const dotenv = require("dotenv");
const cors = require("cors");
const sequelize = require("./DB/Conn");
dotenv.config({ path: './.env'});
const authRouter = require("./routes/routes");
const path = require('path');

// Import models to initialize relationships
require('./models/index');
const corsOptions = {
    origin: "http://localhost:5173",
    methods: "GET, POST, PUT, DELETE, PATCH, HEAD",
    credentials: true,
  };

  app.use(cors(corsOptions))




app.use(express.json());

app.use("/api/users", authRouter);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


const PORT = process.env.PORT || 5000;

sequelize.sync({ force: false }).then(() => {
    console.log("Database connected.");

    // Create server
    const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

    // Handle errors
    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.log(`Port ${PORT} is already in use. Trying port ${PORT + 1}`);
            // Try the next port
            server.close();
            app.listen(PORT + 1, () => console.log(`Server running on port ${PORT + 1}`));
        } else {
            console.error('Server error:', error);
        }
    });
});
