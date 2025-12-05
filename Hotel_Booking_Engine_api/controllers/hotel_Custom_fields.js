const HotelCustomField = require("../models/hotel_custom_field.model");
const User = require("../models/user.model");
const { Op } = require("sequelize");
// Get custom fields for a hotel
exports.getCustomFields = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const hotelId = req.params.hotelId;

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to access custom fields",
        isPremium: false,
      });
    }

    // Check if the hotel exists and belongs to the user
    const user = await User.findOne({
      where: { id: userId, active: true },
    });

    if (!user || user.hotel_id !== parseInt(hotelId)) {
      return res.status(404).json({
        message: "Hotel not found or you don't have permission to access it",
      });
    }

    // Get custom fields
    const customFields = await HotelCustomField.findAll({
     
      where: { hotel_id: hotelId, active: true },
      attributes: ["id", "field_key", "field_value"],
    });

    res.status(200).json({
      customFields,
      isPremium: true,
    });
  } catch (error) {
    console.error("Error fetching custom fields:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Create a custom field
exports.createCustomField = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const hotelId = req.params.hotelId;
    const { field_key, field_value } = req.body;

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to create custom fields",
        isPremium: false,
      });
    }

    // Check if the hotel exists and belongs to the user
    const user = await User.findOne({
      where: { id: userId, active:true },
    });

    if (!user || user.hotel_id !== parseInt(hotelId)) {
      return res.status(404).json({
        message: "Hotel not found or you don't have permission to access it",
      });
    }

    // List of reserved field names (columns in the Hotel table)
    const reservedFieldNames = ["Hotel_name", "location", "email", "phone"];

    // Check if the field_key is a reserved name
    if (reservedFieldNames.includes(field_key.toLowerCase())) {
      return res.status(400).json({
        message: `"${field_key}" is a reserved field name. Please use a different key.`,
      });
    }

    // Check if a field with the same key already exists for this hotel (case-insensitive)
    const existingFields = await HotelCustomField.findAll({
      where: { hotel_id: hotelId, active:true},
    });

    // Check case-insensitively if the field key already exists
    const duplicateField = existingFields.find(
      (existingField) =>
        existingField.field_key.toLowerCase() === field_key.toLowerCase()
    );

    if (duplicateField) {
      return res.status(400).json({
        message: `A field with the key "${duplicateField.field_key}" already exists. Field names are case-insensitive.`,
      });
    }

    // Create the custom field
    const newField = await HotelCustomField.create({
      hotel_id: hotelId,
      field_key,
      field_value,
    });

    res.status(201).json({
      message: "Custom field created successfully",
      customField: {
        id: newField.id,
        field_key: newField.field_key,
        field_value: newField.field_value,
      },
      isPremium: true,
    });
  } catch (error) {
    console.error("Error creating custom field:", error);

    // Check for Sequelize unique constraint error as a fallback
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({
        message:
          "A field with this key already exists. Please use a different key.",
      });
    }

    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update a custom field
exports.updateCustomField = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const hotelId = req.params.hotelId;
    const fieldId = req.params.fieldId;
    const { field_key, field_value } = req.body;

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to update custom fields",
        isPremium: false,
      });
    }
    // Check if the hotel exists and belongs to the user
    const user = await User.findOne({
      where: { id: userId, active: true },
    });

    if (!user || user.hotel_id !== parseInt(hotelId)) {
      return res.status(404).json({
        message: "Hotel not found or you don't have permission to access it",
      });
    }

    // Check if the field exists
    const field = await HotelCustomField.findOne({
      where: { id: fieldId, hotel_id: hotelId, active:true  },
    });

    if (!field) {
      return res.status(404).json({ message: "Custom field not found" });
    }

    // If field_key is being changed, perform validations
    if (field_key && field_key !== field.field_key) {
      // List of reserved field names (columns in the Hotel table)
      const reservedFieldNames = ["Hotel_name", "location", "email", "phone"];

      // Check if the field_key is a reserved name
      if (reservedFieldNames.includes(field_key.toLowerCase())) {
        return res.status(400).json({
          message: `"${field_key}" is a reserved field name. Please use a different key.`,
        });
      }

      // Check if a field with the same key already exists for this hotel (case-insensitive)
      const existingFields = await HotelCustomField.findAll({
        where: {
          hotel_id: hotelId,
          id: { [Op.ne]: fieldId },// Exclude the current field
          active:true 
        },
      });

      // Check case-insensitively if the field key already exists
      const duplicateField = existingFields.find(
        (existingField) =>
          existingField.field_key.toLowerCase() === field_key.toLowerCase()
      );

      if (duplicateField) {
        return res.status(400).json({
          message: `A field with the key "${duplicateField.field_key}" already exists. Field names are case-insensitive.`,
        });
      }
    }

    // Update the field
    await HotelCustomField.update(
      { field_key, field_value },
      { where: { id: fieldId, hotel_id: hotelId } }
    );

    const updatedField = await HotelCustomField.findOne({
      where: { id: fieldId },
      attributes: ["id", "field_key", "field_value"],
    });

    res.status(200).json({
      message: "Custom field updated successfully",
      customField: updatedField,
      isPremium: true,
    });
  } catch (error) {
    console.error("Error updating custom field:", error);

    // Check for Sequelize unique constraint error
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({
        message:
          "A field with this key already exists. Please use a different key.",
      });
    }

    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a custom field
exports.deleteCustomField = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const hotelId = req.params.hotelId;
    const fieldId = req.params.fieldId;

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to delete custom fields",
        isPremium: false,
      });
    }

    // Check if the hotel exists and belongs to the user
    const user = await User.findOne({
      where: { id: userId },
    });

    if (!user || user.hotel_id !== parseInt(hotelId)) {
      return res.status(404).json({
        message: "Hotel not found or you don't have permission to access it",
      });
    }

    // Check if the field exists
    const field = await HotelCustomField.findOne({
      where: { id: fieldId, hotel_id: hotelId },
    });

    if (!field) {
      return res.status(404).json({ message: "Custom field not found" });
    }

    // Delete the field
    await HotelCustomField.update(
      { active: false },
      { where: { id: fieldId, hotel_id: hotelId } }
    );

    res.status(200).json({
      message: "Custom field deleted successfully",
      isPremium: true,
    });
  } catch (error) {
    console.error("Error deleting custom field:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
