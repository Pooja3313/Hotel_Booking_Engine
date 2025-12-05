const RoomType = require("../models/room_type.model");
const Role = require("../models/role.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");

// Get all room type names for dropdown
exports.getAllRoomTypeNames = async (req, res) => {
  try {
    const user = req.user; // This comes from your auth middleware

    // Define query options
    let queryOptions = {
      attributes: ["id", "name"],
      where: { status: true, active: true }, // Only active room types
      order: [["name", "ASC"]],
    };

    // Get the user's role
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // Filter by hotel_id for hotel master and manager roles
    if (roleName === "hotel master" || roleName === "manager") {
      if (user.hotel_id) {
        // Only show room types for this hotel
        queryOptions.where = { ...queryOptions.where, hotel_id: user.hotel_id };
      } else {
        return res.status(200).json({ roomTypeNames: [] });
      }
    }
    // For admin, show all room types (no filter)

    // Get room types with the appropriate filter
    const roomTypes = await RoomType.findAll(queryOptions);

    res.status(200).json({ roomTypeNames: roomTypes });
  } catch (error) {
    console.error("Error fetching room type names:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all room types for dashboard display
exports.getAllRoomTypes = async (req, res) => {
  try {
    const user = req.user; // This comes from your auth middleware

    // Define query options
    let queryOptions = {
      attributes: [
        "id",
        "name",
        "description",
        "base_rate",
        "status",
        "max_adults",
        "max_children",
        "active",
        "createdAt",
      ],
      
      order: [["createdAt", "DESC"]],
    };
    console.log("queryOptions", queryOptions);

    // Get the user's role - first check if it's already included in the user object
    let roleName = "";

    if (user.Role && user.Role.role_name) {
      // Role is already included in the user object from the auth middleware
      roleName = user.Role.role_name.toLowerCase();
    } else {
      // Fallback: Get the role from the database
      const userRole = await Role.findByPk(user.role_id);
      roleName = userRole ? userRole.role_name.toLowerCase() : "";
    }

    // Filter by hotel_id for hotel master and manager roles
    if (roleName === "hotel master" || roleName === "manager") {
      if (user.hotel_id) {
        // Only show room types for this hotel
        queryOptions.where = { hotel_id: user.hotel_id, active:true };
      } else {
        return res.status(200).json({ roomTypes: [] });
      }
    } else {
      // For admin, show all room types (no filter)
    }

    // Get room types with the appropriate filter
    const roomTypes = await RoomType.findAll(queryOptions);
    console.log("roomtypes", roomTypes);

    res.status(200).json({ roomTypes });
  } catch (error) {
    console.error("Error fetching room types:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Create a new room type
exports.createRoomType = async (req, res) => {
  try {
    const { name, description, base_rate, status, max_adults, max_children } =
      req.body;
    const user = req.user; // Get user from auth middleware

    // Validate input
    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Room type name is required" });
    }

    // Get hotel_id from the authenticated user
    const hotel_id = user.hotel_id;

    // For non-admin users, hotel_id is required
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    if ((roleName === "hotel master" || roleName === "manager") && !hotel_id) {
      return res
        .status(400)
        .json({ message: "You don't have a hotel assigned to your account" });
    }

    // Check if room type with same name already exists for this hotel (case insensitive)
    const existingRoomType = await RoomType.findOne({
      where: {
        hotel_id: hotel_id,
        name: sequelize.where(
          sequelize.fn("LOWER", sequelize.col("name")),
          "=",
          sequelize.fn("LOWER", name)
        ),
      },
    });

    if (existingRoomType) {
      return res
        .status(400)
        .json({
          message: "A room type with this name already exists for this hotel",
        });
    }

    // Create new room type
    const newRoomType = await RoomType.create({
      name,
      description: description || null,
      hotel_id: hotel_id,
      base_rate: base_rate || 0,
      status: status !== undefined ? status : true,
      max_adults: max_adults || 1,
      max_children: max_children || 0,
    });

    res.status(201).json({
      message: "Room type created successfully",
      roomType: {
        id: newRoomType.id,
        name: newRoomType.name,
        description: newRoomType.description,
        base_rate: newRoomType.base_rate,
        status: newRoomType.status,
        max_adults: newRoomType.max_adults,
        max_children: newRoomType.max_children,
        createdAt: newRoomType.createdAt,
      },
    });
  } catch (error) {
    console.error("Error creating room type:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update a room type
exports.updateRoomType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, base_rate, status, max_adults, max_children } =
      req.body;
    const user = req.user; // Get user from auth middleware

    // Validate input
    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Room type name is required" });
    }

    // Get hotel_id from the authenticated user
    const hotel_id = user.hotel_id;

    // For non-admin users, hotel_id is required
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    if ((roleName === "hotel master" || roleName === "manager") && !hotel_id) {
      return res
        .status(400)
        .json({ message: "You don't have a hotel assigned to your account" });
    }

    // Check if room type exists
    const roomType = await RoomType.findByPk(id);

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    // Check if the room type belongs to the user's hotel (for non-admin users)
    if (
      (roleName === "hotel master" || roleName === "manager") &&
      roomType.hotel_id !== hotel_id
    ) {
      return res
        .status(403)
        .json({
          message: "You don't have permission to update this room type",
        });
    }

    // Check if another room type with the same name exists for this hotel (case insensitive)
    const existingRoomType = await RoomType.findOne({
      where: {
        id: { [Op.ne]: id },
        hotel_id: hotel_id,
        name: sequelize.where(
          sequelize.fn("LOWER", sequelize.col("name")),
          "=",
          sequelize.fn("LOWER", name)
        ),
      },
    });

    if (existingRoomType) {
      return res
        .status(400)
        .json({
          message:
            "Another room type with this name already exists for this hotel",
        });
    }

    // Update room type
    await RoomType.update(
      {
        name,
        description:
          description !== undefined ? description : roomType.description,
        base_rate: base_rate !== undefined ? base_rate : roomType.base_rate,
        status: status !== undefined ? status : roomType.status,
        max_adults: max_adults !== undefined ? max_adults : roomType.max_adults,
        max_children:
          max_children !== undefined ? max_children : roomType.max_children,
        // hotel_id remains unchanged
      },
      { where: { id } }
    );

    // Get updated room type
    const updatedRoomType = await RoomType.findByPk(id);

    res.status(200).json({
      message: "Room type updated successfully",
      roomType: {
        id: updatedRoomType.id,
        name: updatedRoomType.name,
        description: updatedRoomType.description,
        base_rate: updatedRoomType.base_rate,
        status: updatedRoomType.status,
        max_adults: updatedRoomType.max_adults,
        max_children: updatedRoomType.max_children,
        createdAt: updatedRoomType.createdAt,
      },
    });
  } catch (error) {
    console.error("Error updating room type:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a room type
exports.deleteRoomType = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if room type exists
    const roomType = await RoomType.findByPk(id);

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    // Delete room type
    await RoomType.update({ active: false }, { where: { id } });

    res.status(200).json({ message: "Room type deleted successfully" });
  } catch (error) {
    console.error("Error deleting room type:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all room types with their base rates
exports.getRoomTypesWithRates = async (req, res) => {
  try {
    const user = req.user;

    // Define query options
    let queryOptions = {
      attributes: ["id", "name", "base_rate"],
      where: { status: true }, // Only active room types
      order: [["name", "ASC"]],
    };

    // Get the user's role
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // Filter by hotel_id for hotel master and manager roles
    if (roleName === "hotel master" || roleName === "manager") {
      if (user.hotel_id) {
        // Only show room types for this hotel
        queryOptions.where = { ...queryOptions.where, hotel_id: user.hotel_id };
      } else {
        return res.status(200).json({ roomTypes: [] });
      }
    }
    // For admin, show all room types (no filter on hotel_id)

    // Get room types with the appropriate filter
    const roomTypes = await RoomType.findAll(queryOptions);

    // Format the response
    const formattedRoomTypes = roomTypes.map((roomType) => ({
      id: roomType.id,
      name: roomType.name,
      base_rate: roomType.base_rate,
    }));

    res.status(200).json({ roomTypes: formattedRoomTypes });
  } catch (error) {
    console.error("Error fetching room types with rates:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
