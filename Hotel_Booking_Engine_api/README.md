# ?? Hotel Booking Engine API ? Backend Setup Guide (Node.js)

> This is the backend service for the Hotel Booking Engine. Please follow the steps below to set up and run the project.

---

## ?? 1. Project Setup

### ? Step 1: Unzip the Folder

First, unzip the `Hotel_Booking_Engine_api` folder to your desired location.

### ? Step 2: Install Dependencies

Navigate to the project folder and install all required packages:


cd Hotel_Booking_Engine_api
npm install
?? 2. Environment Configuration
?? Edit .env File
Create a .env file in the root directory of the project and define the following variables:
env
PORT=5000
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost

?? 3. Run the Server
?? Development Mode (with auto-restart)
Make sure nodemon is installed locally:


npm install --save-dev nodemon  # For local install

# Then run the server using:

nodemon server.js