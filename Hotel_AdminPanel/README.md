# ??? Hotel Booking Admin Panel (React + Tailwind CSS + TypeScript)

This is the Admin Panel for the Hotel Booking System built with **React**, **Vite**, **Tailwind CSS**, and **TypeScript**.

---

## ?? Project Setup

### 1. ?? Extract the Project
If this project is downloaded as a ZIP:
```bash
Extract it to your desired location.
<your-url> 
cd hotel_booking_adminpanel

# 2. ?? Install Dependencies
Make sure you have Node.js (v18 or higher) installed.

Then run:
npm install

# 3. ?? Set Up .env File
Inside the project root, create a .env file and define the backend API port like below:

VITE_BASE_URL=http://localhost:5000
?? Replace 5000 with the actual port of your backend (check server.js or index.js in your backend).

# 4. ?? Set Correct Port for Image Preview
To make images work correctly in the Admin Panel:

? Global Search for http://localhost:3000/
Use Ctrl + F in your code editor (like VS Code) and search:

http://localhost:3000/
Then replace it with the correct backend port:

http://localhost:5000/
Example:

<img src={`http://localhost:5000/uploads/${imageName}`} />

# 5. ?? Start the Development Server

npm run dev

# 6. ?? If You Get Vite Errors
Sometimes Vite can fail due to PostCSS or plugin issues. Try reinstalling Vite globally:

npm install -g vite
# ?? Build for Production
To build the production-ready files:

npm run build