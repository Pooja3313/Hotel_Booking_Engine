const RoomAddOn = require("../models/room_addon.model");
const Room = require("../models/room.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");


// Get a single room add-on by ID
// exports.getRoomAddOnById = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const user = req.user;

//     // Find the room add-on without include
//     const roomAddOn = await RoomAddOn.findByPk(id);

//     if (!roomAddOn) {
//       return res.status(404).json({ message: "Room add-on not found" });
//     }

//     // Get the room separately
//     const room = await Room.findByPk(roomAddOn.room_id);

//     if (!room) {
//       return res.status(404).json({ message: "Associated room not found" });
//     }

//     // Check if user has permission to view this room add-on
//     if (user.role_id !== 1 && room.hotel_id !== user.hotel_id) {
//       return res.status(403).json({ message: "You don't have permission to view this room add-on" });
//     }

//     // Format the response to include room_number
//     const formattedRoomAddOn = {
//       id: roomAddOn.id,
//       room_number: room.room_number,
//       name: roomAddOn.name,
//       price: roomAddOn.price,
//       createdAt: roomAddOn.createdAt,
//       updatedAt: roomAddOn.updatedAt
//     };

//     res.status(200).json({ roomAddOn: formattedRoomAddOn });
//   } catch (error) {
//     console.error("Error fetching room add-on:", error);
//     res.status(500).json({ message: "Internal server error", error: error.message });
//   }
// };

// Get all room add-ons
exports.getAllRoomAddOns = async (req, res) => {
  try {
    const user = req.user;
    const { room_number } = req.query;

    // Simplified approach - don't use include
    let whereClause = {
        active: true,
    };

    // For hotel master or manager, filter by hotel_id
    if (user.role_id !== 1) { // Not admin
      // First get all rooms for this hotel
      const hotelRooms = await Room.findAll({
        where: { hotel_id: user.hotel_id},
        attributes: ['id']
      });

      const roomIds = hotelRooms.map(room => room.id);
      whereClause.room_id = { [Op.in]: roomIds };
    }

    // Filter by room_number if provided
    if (room_number) {
      const room = await Room.findOne({
        where: {
          room_number,
          ...(user.role_id !== 1 ? { hotel_id: user.hotel_id } : {})
        }
      });

      if (room) {
        whereClause.room_id = room.id;
      } else {
        // If room not found, return empty array
        return res.status(200).json({ roomAddOns: [] });
      }
    }

    // Get all room add-ons
    const roomAddOns = await RoomAddOn.findAll({
      where: whereClause,
      order: [["createdAt", "DESC"]]
    });

    // Get room details separately
    const roomAddOnsWithDetails = await Promise.all(roomAddOns.map(async (addon) => {
      const room = await Room.findByPk(addon.room_id, {
        attributes: ['room_number']
      });

      return {
        id: addon.id,
        room_number: room ? room.room_number : 'Unknown',
        name: addon.name,
        price: addon.price,
        createdAt: addon.createdAt,
        updatedAt: addon.updatedAt
      };
    }));

    res.status(200).json({ roomAddOns: roomAddOnsWithDetails });
  } catch (error) {
    console.error("Error fetching room add-ons:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

// Create a new room add-on
exports.createRoomAddOn = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { room_number, name, price } = req.body;
    const user = req.user;

    // Validate required fields
    if (!room_number || !name || !price) {
      return res.status(400).json({ message: "Room number, name, and price are required" });
    }

    // Check if room exists by room_number and hotel_id
    const room = await Room.findOne({
      where: {
        room_number: room_number,
        hotel_id: user.hotel_id
      }
    });

    if (!room) {
      return res.status(404).json({ message: "Room not found with this room number in your hotel" });
    }

    // Create new room add-on
    const newRoomAddOn = await RoomAddOn.create({
      room_id: room.id, // Use the room.id we found
      name,
      price
    }, { transaction });

    await transaction.commit();

    res.status(201).json({
      message: "Room add-on created successfully",
      roomAddOn: {
        id: newRoomAddOn.id,
        room_number: room.room_number,
        name: newRoomAddOn.name,
        price: newRoomAddOn.price
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error creating room add-on:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

// Update a room add-on
exports.updateRoomAddOn = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const { room_number, name, price } = req.body;
    const user = req.user;

    // Validate required fields
    if (!name || !price) {
      return res.status(400).json({ message: "Name and price are required" });
    }

    // Check if room add-on exists
    const roomAddOn = await RoomAddOn.findByPk(id);

    if (!roomAddOn) {
      return res.status(404).json({ message: "Room add-on not found" });
    }

    // Get the current room
    const currentRoom = await Room.findByPk(roomAddOn.room_id);

    if (!currentRoom) {
      return res.status(404).json({ message: "Associated room not found" });
    }

    // Check if user has permission to update this room add-on
    if (user.role_id !== 1 && currentRoom.hotel_id !== user.hotel_id) {
      return res.status(403).json({ message: "You don't have permission to update this room add-on" });
    }

    let newRoomId = roomAddOn.room_id;

    // If room_number is changing, find the new room
    if (room_number && room_number !== currentRoom.room_number) {
      const newRoom = await Room.findOne({
        where: {
          room_number: room_number,
          hotel_id: user.hotel_id
        }
      });

      if (!newRoom) {
        return res.status(404).json({ message: "Room not found with this room number in your hotel" });
      }

      newRoomId = newRoom.id;
    }

    // Update room add-on
    await RoomAddOn.update({
      room_id: newRoomId,
      name,
      price
    }, {
      where: { id },
      transaction
    });

    await transaction.commit();

    // Get updated room add-on
    const updatedRoomAddOn = await RoomAddOn.findByPk(id);

    // Get the updated room
    const updatedRoom = await Room.findByPk(updatedRoomAddOn.room_id);

    res.status(200).json({
      message: "Room add-on updated successfully",
      roomAddOn: {
        id: updatedRoomAddOn.id,
        room_number: updatedRoom.room_number,
        name: updatedRoomAddOn.name,
        price: updatedRoomAddOn.price
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error updating room add-on:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

// Delete a room add-on
exports.deleteRoomAddOn = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const user = req.user;

    // Check if room add-on exists
    const roomAddOn = await RoomAddOn.findByPk(id);

    if (!roomAddOn) {
      return res.status(404).json({ message: "Room add-on not found" });
    }

    // Get the room
    const room = await Room.findByPk(roomAddOn.room_id);

    if (!room) {
      return res.status(404).json({ message: "Associated room not found" });
    }

    // Check if user has permission to delete this room add-on
    if (user.role_id !== 1 && room.hotel_id !== user.hotel_id) {
      return res.status(403).json({ message: "You don't have permission to delete this room add-on" });
    }

    // Delete room add-on
  await RoomAddOn.update(
  { active: false },  // or deleted: true, depends on your schema
  { where: { id }, transaction }
);

    await transaction.commit();

    res.status(200).json({ message: "Room add-on deleted successfully" });
  } catch (error) {
    await transaction.rollback();
    console.error("Error deleting room add-on:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};
