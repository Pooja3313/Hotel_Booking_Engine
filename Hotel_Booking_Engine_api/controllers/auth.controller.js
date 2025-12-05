const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Hotel = require("../models/hotel.model");
const Role = require("../models/role.model");

// Register User
exports.register = async (req, res) => {
    try {
        const { first_name, last_name, phone, email, password, hotel_name } = req.body;

        // Check if the email already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "Email already exists" });
        }

        // Format phone number - add +91 prefix with space to 10-digit numbers
        let formattedPhone = phone;
        if (phone && phone.length === 10 && /^\d{10}$/.test(phone)) {
            formattedPhone = '+91 ' + phone;
        }

        // Validate hotel_name
        if (!hotel_name || hotel_name.trim() === "") {
            return res.status(400).json({ message: "Hotel name is required" });
        }

        // Create a new hotel entry in the hotels table
        const newHotel = await Hotel.create({
            Hotel_name: hotel_name,
            location: "To be updated", // Default values
            email: email, // Use the user's email as default
            phone: formattedPhone // Use the user's phone as default
        });

        // Get the hotel_id from the newly created hotel
        const hotel_id = newHotel.id;

        // Create user with Hotel Master role (role_id: 2)
        const newUser = await User.create({
            first_name,
            last_name,
            phone: formattedPhone,
            email,
            password,
            role_id: 2, // Hotel Master role
            hotel_id: hotel_id
        });

        res.status(201).json({
            message: "Registration as Hotel Master successful!",
            user: {
                id: newUser.id,
                first_name: newUser.first_name,
                last_name: newUser.last_name,
                email: newUser.email
            },
            hotel: {
                id: newHotel.id,
                name: newHotel.Hotel_name,
                location: newHotel.location
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: "Error registering user", error });
    }
};


// Login User
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if the user exists with role information
        const user = await User.findOne({
            where: { email },
            include: [
                {
                    model: Role,
                    attributes: ["role_name"]
                }
            ]
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        // is_active check removed as per requirement

        // Compare password
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        // Get role name
        const roleName = user.Role ? user.Role.role_name : "Unknown Role";

        // Generate JWT Token
        const tokenPayload = { userId: user.id, email: user.email, role_id: user.role_id, hotel_id: user.hotel_id };

        const token = jwt.sign(
            tokenPayload,
            process.env.JWT_SECRET_KEY,
            { expiresIn: "30d" }
        );

        res.status(200).json({
            message: `Login successful as ${roleName}`,
            token,
            role_name: roleName,
            hotel_id: user.hotel_id
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error", error });
    }
};