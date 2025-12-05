const User = require("../models/user.model");
const Role =require("../models/role.model");
const Hotel = require("../models/hotel.model");
const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");

exports.getUserProfile = async (req, res) => {
    try {
        const userId = req.userId; // Assuming `userId` is set from JWT middleware

        const user = await User.findOne({
            where: { id: userId },
            attributes: ["first_name", "last_name", "phone", "email", "image",  "is_premium"], // Added is_premium field
            include: [
                {
                    model: Role,
                    attributes: ["role_name"], // Include role information
                },
                {
                    model: Hotel,
                    attributes: ["Hotel_name"], // Include hotel information
                },
            ],
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Get just the phone number without +91 prefix
        let displayPhone = user.phone;
        console.log('Original phone from DB:', displayPhone);

        // If phone has +91 prefix, remove it
        if (displayPhone && displayPhone.startsWith('+91')) {
            // Remove +91 and any spaces after it
            displayPhone = displayPhone.substring(3).trim();
        }

        res.status(200).json({
            user: {
                first_name: user.first_name,
                last_name: user.last_name,
                phone: displayPhone, // Use the formatted phone number
                email: user.email,
                image: user.image, // Include the image URL/path
                hotel_name: user.Hotel ? user.Hotel.Hotel_name : null,
                is_premium: user.is_premium, // Include premium status
                role_name: user.Role ? user.Role.role_name : "No Role Assigned", // Keep role name
            }
        });

    } catch (error) {
        res.status(500).json({ message: "Internal server error", error });
    }
};

exports.updateUserProfile = async (req, res) => {
    try {
        const { first_name, last_name, phone, email } = req.body;
        const userId = req.userId;

        console.log("Request file:", req.file);

        // Create update object
        const updateData = {
            first_name,
            last_name,
            phone,
            email
        };

        // Check if file was uploaded and add it to updateData
        if (req.file) {
            // Use image as the field name since that's what your DB is using
            // Store the path relative to the server root
            updateData.image = req.file.path.replace(/\\/g, '/');
            console.log("Image path being saved:", updateData.image);
        }

        await User.update(
            updateData,
            { where: { id: userId } }
        );

        const updatedUser = await User.findOne({ where: { id: userId } });

        res.status(200).json({
            message: "Profile updated successfully",
            user: {
                first_name: updatedUser.first_name,
                last_name: updatedUser.last_name,
                phone: updatedUser.phone,
                email: updatedUser.email,
                image: updatedUser.image
            }
        });
    } catch (error) {
        console.error("Update Profile Error:", error);
        res.status(500).json({ message: "Error updating profile", error });
    }
};

exports.getAllUsers = async (req, res) => {
    try {
        // Get the current user's ID and role from the JWT token
        const currentUserId = req.userId;

        // Get the current user's details including role and hotel_id
        const currentUser = await User.findOne({
            where: { id: currentUserId ,active: true},
            include: [
                {
                    model: Role,
                    attributes: ["role_name"],
                }
            ]
        });

        if (!currentUser) {
            return res.status(404).json({ message: "Current user not found" });
        }

        const currentUserRole = currentUser.Role.role_name;
        const currentUserHotelId = currentUser.hotel_id;

        // Get pagination parameters from query
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';

        // Build base where condition for search
        let whereCondition = search
            ? {
                [Op.or]: [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } }
                ]
              }
            : {};

        // Apply role-based filtering
        if (currentUserRole === 'Admin') {
            // Admin sees all users except themselves
            whereCondition = {
                ...whereCondition,
                id: { [Op.ne]: currentUserId } // Exclude current user
            };
        } else if (currentUserRole === 'Hotel Master') {
            // Hotel Master sees only Managers from their hotel
            const managerRole = await Role.findOne({ where: { role_name: 'Manager' } });

            if (!managerRole) {
                return res.status(404).json({ message: "Manager role not found" });
            }

            whereCondition = {
                ...whereCondition,
                active:true,
                role_id: managerRole.id, // Only show Managers
                hotel_id: currentUserHotelId // Only from the same hotel
            };
        } else {
            // Other roles don't see any users
            return res.status(403).json({ message: "You don't have permission to view users" });
        }

        // Get total count for pagination
        const totalCount = await User.count({
            where: whereCondition
        });

        // Get paginated users
        const users = await User.findAll({
            where: whereCondition,
            include: [
                {
                    model: Role,
                    attributes: ["role_name"],
                },
                {
                    model: Hotel,
                    attributes: ["Hotel_name"],
                    required: false
                }
            ],
            attributes: ["id", "first_name", "last_name", "phone", "email"],
            offset: offset,
            limit: limit,
            order: [['id', 'DESC']]
        });

        // Calculate total pages
        const totalPages = Math.ceil(totalCount / limit);

        // Process users to remove +91 prefix from phone numbers
        const formattedUsers = users.map(user => {
            const userData = user.toJSON();

            // Remove +91 prefix from phone number if it exists
            if (userData.phone && userData.phone.startsWith('+91')) {
                // Remove +91 and any spaces after it
                userData.phone = userData.phone.substring(3).trim();
            }

            // Add hotel_name from the joined Hotel model
            userData.hotel_name = userData.Hotel ? userData.Hotel.Hotel_name : null;

            // Remove the Hotel object to keep the response clean
            delete userData.Hotel;

            return userData;
        });

        res.status(200).json({
            users: formattedUsers,
            totalCount,
            currentPage: page,
            totalPages: totalPages
        });

    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
};

// Add a New User
exports.addUser = async (req, res) => {
    try {
        const { first_name, last_name, phone, email, password, role_name, hotel_name } = req.body;
        const loggedInUser = req.user;

        // Check if email already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "This email address is already in use. Please use a different email." });
        }

        // Find the Role
        const role = await Role.findOne({ where: { role_name } });
        if (!role) return res.status(400).json({ message: "Role not found" });

        // Role-based restrictions
        if (loggedInUser.role_id === 1) {
            // Admin can add any user
        } else if (loggedInUser.role_id === 2) {
            // Hotel Master can only add Manager
            if (role.role_name !== 'Manager') {
                return res.status(403).json({ message: "Hotel Master can only add Manager users" });
            }
        } else if (loggedInUser.role_id === 3) {
            // Manager can only add Manager
            if (role.role_name !== 'Manager') {
                return res.status(403).json({ message: "Manager can only add Manager users" });
            }
        } else {
            return res.status(403).json({ message: "You don't have permission to add users" });
        }

        // Format phone number - add +91 prefix to 10-digit numbers
        let formattedPhone = phone;
        if (phone && phone.length === 10 && /^\d{10}$/.test(phone)) {
            formattedPhone = '+91' + phone;
        }

        // Determine hotel_id based on user role
        let hotel_id = null;
        if (loggedInUser.role_id === 1) {
            // Admin can add users to any hotel
            if (hotel_name) {
                const hotel = await Hotel.findOne({
                    where: { Hotel_name: hotel_name }
                });
                if (hotel) {
                    hotel_id = hotel.id;
                } else {
                    return res.status(404).json({ message: "Hotel not found with the provided name" });
                }
            }
        } else {
            // Hotel Master and Manager can only add users to their own hotel
            hotel_id = loggedInUser.hotel_id;
            if (!hotel_id) {
                return res.status(400).json({ message: "Your account is not associated with any hotel" });
            }
        }

        // Create a new user with the selected role
        const newUser = await User.create({
            first_name,
            last_name,
            phone: formattedPhone,
            email,
            password, // Ensure password is hashed before saving
            role_id: role.id, // Assign the role_id
            hotel_id: hotel_id, // Store hotel_id instead of hotel_name
        });

        console.log("newUser", newUser);
        res.status(201).json({ message: "User added successfully", user: newUser });
    } catch (error) {
        console.error("Error adding user:", error);

        // Check for Sequelize unique constraint error
        if (error.name === 'SequelizeUniqueConstraintError') {
            // Find which field caused the unique constraint error
            const field = error.errors[0].path;
            if (field === 'email') {
                return res.status(400).json({ message: "This email address is already in use. Please use a different email." });
            } else if (field === 'phone') {
                return res.status(400).json({ message: "This phone number is already in use. Please use a different phone number." });
            }
            return res.status(400).json({ message: `This ${field} is already in use.` });
        }

        res.status(500).json({ message: "Internal server error" });
    }
};

// Edit an Existing User
exports.editUser = async (req, res) => {
    try {
        const userId = req.params.id;
        const { first_name, last_name, phone, email, password, role_name, hotel_name } = req.body;
        const loggedInUser = req.user;

        // Check if the user exists
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Role-based restrictions for editing users
        if (loggedInUser.role_id === 1) {
            // Admin can edit any user
        } else if (loggedInUser.role_id === 2) {
            // Hotel Master can only edit managers from their own hotel
            if (user.hotel_id !== loggedInUser.hotel_id) {
                return res.status(403).json({ message: "You can only edit users from your own hotel" });
            }
            if (user.role_id !== 3) { // role_id 3 = Manager
                return res.status(403).json({ message: "Hotel Master can only edit Manager users" });
            }
        } else if (loggedInUser.role_id === 3) {
            // Manager can only edit managers from their own hotel
            if (user.hotel_id !== loggedInUser.hotel_id) {
                return res.status(403).json({ message: "You can only edit users from your own hotel" });
            }
            if (user.role_id !== 3) { // role_id 3 = Manager
                return res.status(403).json({ message: "Manager can only edit Manager users" });
            }
        } else {
            return res.status(403).json({ message: "You don't have permission to edit users" });
        }

        // Check if email already exists for another user
        if (email !== user.email) {  // Only check if email is being changed
            const existingUser = await User.findOne({
                where: {
                    email,
                    id: { [Op.ne]: userId }  // Exclude the current user
                }
            });

            if (existingUser) {
                return res.status(400).json({
                    message: "This email address is already in use. Please use a different email."
                });
            }
        }

        // Find the Role if role_name is provided
        let roleId = user.role_id;
        if (role_name) {
            const role = await Role.findOne({ where: { role_name } });
            if (!role) {
                return res.status(400).json({ message: "Role not found" });
            }

            // Role change restrictions
            if (loggedInUser.role_id === 2 || loggedInUser.role_id === 3) {
                // Hotel Master and Manager can only assign Manager role
                if (role.role_name !== 'Manager') {
                    return res.status(403).json({ message: "You can only assign Manager role" });
                }
            }

            roleId = role.id;
        }

        // Format phone number - add +91 prefix to 10-digit numbers
        let formattedPhone = phone;
        if (phone && phone.length === 10 && /^\d{10}$/.test(phone)) {
            formattedPhone = '+91' + phone;
        }

        // Determine hotel_id based on user role
        let hotel_id = user.hotel_id; // Default to current hotel_id

        if (loggedInUser.role_id === 1) {
            // Admin can change hotel for any user
            if (hotel_name) {
                const hotel = await Hotel.findOne({
                    where: { Hotel_name: hotel_name }
                });
                if (hotel) {
                    hotel_id = hotel.id;
                } else {
                    return res.status(404).json({ message: "Hotel not found with the provided name" });
                }
            }
        } else {
            // Hotel Master and Manager can only edit users within their own hotel
            hotel_id = loggedInUser.hotel_id;
            if (!hotel_id) {
                return res.status(400).json({ message: "Your account is not associated with any hotel" });
            }
        }

        // Prepare update data
        const updateData = {
            first_name: first_name || user.first_name,
            last_name: last_name || user.last_name,
            phone: formattedPhone || user.phone,
            email: email || user.email,
            role_id: roleId,
            hotel_id: hotel_id // Store hotel_id instead of hotel_name
        };

        // Only update password if it's provided
        if (password) {
            updateData.password = password;  // Ensure password is hashed before saving
        }

        // Update the user
        await User.update(updateData, { where: { id: userId } });

        // Get the updated user
        const updatedUser = await User.findByPk(userId, {
            include: [
                {
                    model: Role,
                    attributes: ["role_name"]
                },
                {
                    model: Hotel,
                    attributes: ["Hotel_name"]
                }
            ]
        });

        // Format the response
        const formattedUser = {
            id: updatedUser.id,
            first_name: updatedUser.first_name,
            last_name: updatedUser.last_name,
            phone: updatedUser.phone,
            email: updatedUser.email,
            role_name: updatedUser.Role?.role_name,
            hotel_name: updatedUser.Hotel?.Hotel_name
        };

        res.status(200).json({
            message: "User updated successfully",
            user: formattedUser
        });
    } catch (error) {
        console.error("Error updating user:", error);

        // Check for Sequelize unique constraint error
        if (error.name === 'SequelizeUniqueConstraintError') {
            // Find which field caused the unique constraint error
            const field = error.errors[0].path;
            if (field === 'email') {
                return res.status(400).json({
                    message: "This email address is already in use. Please use a different email."
                });
            } else if (field === 'phone') {
                return res.status(400).json({
                    message: "This phone number is already in use. Please use a different phone number."
                });
            }
            return res.status(400).json({ message: `This ${field} is already in use.` });
        }

        res.status(500).json({ message: "Internal server error" });
    }
};
// Delete a User
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Find and delete the user
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ message: "User not found" });

        await user.update({ active: false });

        res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        // console.error("Error deleting user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Change Password
exports.changePassword = async (req, res) => {
    try {
        const userId = req.userId; // Extracted from authMiddleware
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // Validate request
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // Check if new password and confirm password match
        if (newPassword !== confirmPassword) {
            return res.status(400).json({ message: "New password and confirm password do not match" });
        }

        // Find the user
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Verify current password
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        // Hash the new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update the password
        await User.update(
            { password: hashedPassword },
            { where: { id: userId } }
        );

        res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
        console.error("Error changing password:", error);
        res.status(500).json({ message: "Internal server error", error });
    }
};