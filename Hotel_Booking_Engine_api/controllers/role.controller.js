const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Role = require("../models/role.model");


// Get all roles
exports.GetAllRoles =  async (req, res) => {
    try {
        const roles = await Role.findAll({
             where: { active: true},
            attributes: ["id", "role_name"], // Fetch only id and name
        });
        res.status(200).json(roles);
    } catch (error) {
        res.status(500).json({ message: "Error fetching roles", error });
    }
};

exports.getRoleById = async (req, res) => {
    try {
        const { role_id } = req.query; // Get role_id from request body

        if (!role_id) {
            return res.status(400).json({ message: "role_id is required" });
        }

        const role = await Role.findOne({
            where: { id: role_id,active:true},
            attributes: ["role_name"], // Fetch only role_name
        });

        if (!role) {
            return res.status(404).json({ message: "Role not found" });
        }

        res.status(200).json({ role_name: role.role_name });
    } catch (error) {
        res.status(500).json({ message: "Error fetching role", error });
    }
};