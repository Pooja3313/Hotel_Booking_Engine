const Amenity = require("../models/amenity.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");

// Get all amenity names for dropdown
exports.getAllAmenityNames = async (req, res) => {
  try {
    const amenities = await Amenity.findAll({
      attributes: ["id", "name"],
      where: { active: true }, // Only active amenities
      order: [["name", "ASC"]],
    });

    res.status(200).json({ amenityNames: amenities });
  } catch (error) {
    console.error("Error fetching amenity names:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all amenities
exports.getAllAmenities = async (req, res) => {
  try {
    const amenities = await Amenity.findAll({
      attributes: ["id", "name", "status", "createdAt"],
      where: { status: true, active:true },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ amenities });
  } catch (error) {
    console.error("Error fetching amenities:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Create a new amenity
exports.createAmenity = async (req, res) => {
  try {
    const { name, status } = req.body;

    // Validate input
    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Amenity name is required" });
    }

    // Check if amenity with same name already exists (case insensitive)
    const existingAmenity = await Amenity.findOne({
      where: {
        name: sequelize.where(
          sequelize.fn("LOWER", sequelize.col("name")),
          "=",
          sequelize.fn("LOWER", name)
        ),
      },
    });

    if (existingAmenity) {
      return res
        .status(400)
        .json({ message: "An amenity with this name already exists" });
    }

    // Create new amenity
    const newAmenity = await Amenity.create({
      name,
      status: status !== undefined ? status : true, // Use provided status or default to true
    });

    res.status(201).json({
      message: "Amenity created successfully",
      amenity: {
        id: newAmenity.id,
        name: newAmenity.name,
        status: newAmenity.status,
        createdAt: newAmenity.createdAt,
      },
    });
  } catch (error) {
    console.error("Error creating amenity:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update an amenity
exports.updateAmenity = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, status } = req.body;

    // Validate input
    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Amenity name is required" });
    }

    // Check if amenity exists
    const amenity = await Amenity.findByPk(id);
    if (!amenity) {
      return res.status(404).json({ message: "Amenity not found" });
    }

    // Check if another amenity with the same name exists (case insensitive)
    const existingAmenity = await Amenity.findOne({
      where: {
        active: true,
        id: { [Op.ne]: id }, // Not equal to current amenity ID
        name: sequelize.where(
          sequelize.fn("LOWER", sequelize.col("name")),
          "=",
          sequelize.fn("LOWER", name)
        ),
      },
    });

    if (existingAmenity) {
      return res
        .status(400)
        .json({ message: "Another amenity with this name already exists" });
    }

    // Update amenity
    await Amenity.update(
      { name, status: status !== undefined ? status : amenity.status },
      { where: { id } }
    );

    // Get updated amenity
    const updatedAmenity = await Amenity.findByPk(id);

    res.status(200).json({
      message: "Amenity updated successfully",
      amenity: {
        id: updatedAmenity.id,
        name: updatedAmenity.name,
        status: updatedAmenity.status,
        createdAt: updatedAmenity.createdAt,
      },
    });
  } catch (error) {
    console.error("Error updating amenity:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete an amenity
exports.deleteAmenity = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if amenity exists
    const amenity = await Amenity.findByPk(id);
    if (!amenity) {
      return res.status(404).json({ message: "Amenity not found" });
    }

    // Delete amenity
    await Amenity.update(
      { active: false }, // or active: false, depending on your schema
      { where: { id } }
    );

    res.status(200).json({ message: "Amenity deleted successfully" });
  } catch (error) {
    console.error("Error deleting amenity:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
