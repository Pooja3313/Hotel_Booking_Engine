const Room = require("../models/room.model");
const RoomType = require("../models/room_type.model");
const RoomImage = require("../models/room_image.model");
const RoomAmenity = require("../models/room_amenity.model");
const Amenity = require("../models/amenity.model");
const Hotel = require("../models/hotel.model");
const Role = require("../models/role.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");
const fs = require("fs");
const path = require("path");

exports.viewRoomsByRoomTypeName = async (req, res) => {
  try {
    const user = req.user;
    const { room_type_name } = req.params; // frontend will now send room_type_name

    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // 1. Get room_type_id from room_type_name
    const roomType = await RoomType.findOne({
      where: { name: room_type_name },
      attributes: [
        "id",
        "name",
        "description",
        "base_rate",
        "max_adults",
        "max_children",
      ],
    });

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    let whereClause = { room_type_id: roomType.id };

    // 2. Restrict to user's hotel if Hotel Master or Manager
    if (roleName === "hotel master" || roleName === "manager") {
      if (user.hotel_id) {
        whereClause.hotel_id = user.hotel_id;
      } else {
        return res.status(200).json({ rooms: [] });
      }
    }

    // 3. Fetch rooms
    const rooms = await Room.findAll({
      where: whereClause,
      attributes: [
        "id",
        "room_number",
        "floor_number",
        "status",
        "description",
      ],
    });

    if (rooms.length === 0) {
      return res.status(200).json({
        // Common data for all rooms of this type
        room_type_name: roomType.name,
        // Empty description when no rooms exist
        description: "",
        // Common images and amenities (empty arrays when no rooms exist)
        images: [],
        amenities: [],
        // No individual rooms data
        rooms: [],
      });
    }

    // 4. Get common data (images and amenities) from the first room
    const firstRoomId = rooms[0].id;

    // Get images (same for all rooms of this type)
    const images = await RoomImage.findAll({
      where: { room_id: firstRoomId },
      attributes: ["image_url"],
    });

    // Get amenities (same for all rooms of this type)
    const roomAmenities = await RoomAmenity.findAll({
      where: { room_id: firstRoomId },
      include: [{ model: Amenity, attributes: ["name"] }],
    });

    // Check if all rooms have the same description
    let allDescriptionsMatch = true;
    const firstDescription = rooms[0].description || "";

    for (let i = 1; i < rooms.length; i++) {
      if ((rooms[i].description || "") !== firstDescription) {
        allDescriptionsMatch = false;
        break;
      }
    }

    // 5. Format response
    const roomsData = rooms.map((room) => ({
      room_number: room.room_number,
      floor_number: room.floor_number || "",
      status: room.status,
      // Include individual description only if they're not all the same
      ...(allDescriptionsMatch ? {} : { description: room.description || "" }),
    }));

    // Create the response object with common data and individual room data
    const response = {
      // Common data for all rooms of this type
      room_type_name: roomType.name,

      // Include common description only if all descriptions match
      ...(allDescriptionsMatch ? { description: firstDescription } : {}),

      // Common images for all rooms of this type
      images: images.map((img) => img.image_url),

      // Common amenities for all rooms of this type
      amenities: roomAmenities.map((a) => a.Amenity.name),

      // Individual room data
      rooms: roomsData,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error("Error fetching rooms by name:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all rooms with filtering based on user role
exports.getAllRooms = async (req, res) => {
  try {
    const user = req.user;

    // Get role
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // Restrict by hotel_id if hotel master/manager
    let hotelWhereClause = {};
    if (roleName === "hotel master" || roleName === "manager") {
      if (user.hotel_id) {
        hotelWhereClause.hotel_id = user.hotel_id;
      } else {
        return res.status(200).json({ rooms: [], total: 0 });
      }
    }

    // Get all rooms for this hotel
    const rooms = await Room.findAll({
     where: { ...hotelWhereClause, active: true },
      attributes: ["id", "room_type_id"],
    });

    // Group rooms by room_type_id
    const grouped = {};
    rooms.forEach((room) => {
      if (!grouped[room.room_type_id]) grouped[room.room_type_id] = [];
      grouped[room.room_type_id].push(room);
    });

    const roomTypeIds = Object.keys(grouped);

    // Fetch room type names
    const roomTypes = await RoomType.findAll({
      where: { id: { [Op.in]: roomTypeIds } },
      attributes: ["id", "name"],
      order: [["name", "ASC"]],
    });

    const roomTypeMap = {};
    roomTypes.forEach((type) => {
      roomTypeMap[type.id] = type.name;
    });

    const roomsWithDetails = await Promise.all(
      roomTypeIds.map(async (typeId) => {
        const roomsOfType = grouped[typeId];
        const sampleRoom = roomsOfType[0];

        // Get image
        const image = await RoomImage.findOne({
          where: { room_id: sampleRoom.id },
          attributes: ["image_url"],
        });

        // Get amenities
        const amenitiesData = await RoomAmenity.findAll({
          where: { room_id: sampleRoom.id },
          include: [{ model: Amenity, attributes: ["name"] }],
        });

        const amenities = amenitiesData
          .map((item) => item.Amenity.name)
          .join(", ");

        return {
          // sr_no: index + 1,
          // room_type_id: parseInt(typeId),
          room_type: roomTypeMap[typeId] || "Unknown",
          room_count: roomsOfType.length,

          sample_image: image ? image.image_url : null,
          amenities,
        };
      })
    );

    res
      .status(200)
      .json({ rooms: roomsWithDetails, total: roomsWithDetails.length });
  } catch (error) {
    console.error("Error fetching rooms:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get a single room by ID
exports.getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    // Get the user's role
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // Find the room
    const room = await Room.findByPk(id, {
      include: [
        {
          model: RoomType,
          attributes: ["id", "name"],
        },
        {
          model: Hotel,
          attributes: ["id", "Hotel_name"],
        },
      ],
    });

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if user has permission to view this room
    if (
      (roleName === "hotel master" || roleName === "manager") &&
      room.hotel_id !== user.hotel_id
    ) {
      return res
        .status(403)
        .json({ message: "You don't have permission to view this room" });
    }

    // Get room images
    const images = await RoomImage.findAll({
      where: { room_id: room.id },
      attributes: ["id", "image_url"],
    });

    // Get room amenities
    const roomAmenities = await RoomAmenity.findAll({
      where: { room_id: room.id },
      include: [
        {
          model: Amenity,
          attributes: ["id", "name"],
        },
      ],
    });

    const amenities = roomAmenities.map((amenity) => ({
      id: amenity.Amenity.id,
      name: amenity.Amenity.name,
    }));

    const roomData = room.toJSON();

    // Format the data for the frontend
    const formattedRoom = {
      id: roomData.id,
      room_number: roomData.room_number,
      room_type_id: roomData.room_type_id,
      room_type: roomData.RoomType ? roomData.RoomType.name : "",
      floor_number: roomData.floor_number || "",

      status: roomData.status,
      description: roomData.description || "",
      hotel_id: roomData.hotel_id,
      hotel_name: roomData.Hotel ? roomData.Hotel.Hotel_name : "",
      images: images.map((img) => ({
        id: img.id,
        url: img.image_url,
      })),
      amenities: amenities.map((a) => a.id), // Return array of amenity IDs for form editing
    };

    res.status(200).json({
      room: formattedRoom,
    });
  } catch (error) {
    console.error("Error fetching room:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Create a new room
exports.createRoom = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    // Log the request body for debugging
    console.log("Request body:", JSON.stringify(req.body, null, 2));
    console.log("Request files:", req.files ? req.files.length : 0);
    let {
      room_type_id,
      room_number,
      floor_number,
      status,
      description,
      amenities,
      quantity,
      // For multiple rooms
      multiRoomDetails,
      rooms,
    } = req.body;

    // Log the rooms parameter for debugging
    console.log("Rooms parameter:", rooms);
    console.log("Is rooms an array?", Array.isArray(rooms));
    console.log("Rooms length:", rooms ? rooms.length : 0);
    console.log("Rooms type:", typeof rooms);

    // If rooms array is provided, use it instead of multiRoomDetails
    if (rooms && Array.isArray(rooms) && rooms.length > 0) {
      console.log("Using rooms array:", rooms);
      multiRoomDetails = rooms;
      quantity = rooms.length;
    } else if (rooms && typeof rooms === "string") {
      // Try to parse rooms if it's a string
      try {
        // Handle the case where the string might be double-encoded JSON
        let parsedRooms;
        try {
          parsedRooms = JSON.parse(rooms);
        } catch (firstError) {
          // If first parse fails, try to clean the string and parse again
          const cleanedString = rooms
            .replace(/\\/g, "")
            .replace(/"\[/g, "[")
            .replace(/\]"/g, "]");
          try {
            parsedRooms = JSON.parse(cleanedString);
          } catch (secondError) {
            // If that fails too, try one more approach for form data
            if (rooms.startsWith("[{") && rooms.endsWith("}]")) {
              parsedRooms = eval(rooms); // Note: eval is used as a last resort
            } else {
              throw secondError;
            }
          }
        }

        console.log("Parsed rooms from string:", parsedRooms);
        if (Array.isArray(parsedRooms) && parsedRooms.length > 0) {
          console.log("Using parsed rooms array");
          multiRoomDetails = parsedRooms;
          quantity = parsedRooms.length;
        }
      } catch (e) {
        console.error("Error parsing rooms string:", e);
      }
    }

    const user = req.user;

    // Parse amenities if it's a string (from form data)
    if (amenities && typeof amenities === "string") {
      try {
        amenities = JSON.parse(amenities);
      } catch (e) {
        // If it's not valid JSON, treat it as a single value
        amenities = [parseInt(amenities)];
      }
    }

    // Parse multiRoomDetails if it's a string
    if (multiRoomDetails && typeof multiRoomDetails === "string") {
      try {
        multiRoomDetails = JSON.parse(multiRoomDetails);
      } catch (e) {
        console.error("Error parsing multiRoomDetails:", e);
        multiRoomDetails = [];
      }
    }

    // Ensure multiRoomDetails is an array
    if (!multiRoomDetails) {
      multiRoomDetails = [];
    }

    // Ensure amenities is an array
    if (!amenities) {
      amenities = [];
    } else if (!Array.isArray(amenities)) {
      amenities = [amenities];
    }

    // Convert status to ENUM value if it's a string or boolean
    if (typeof status === "string") {
      if (status === "true" || status === "1" || status === "available") {
        status = "available";
      } else if (
        status === "false" ||
        status === "0" ||
        status === "maintenance"
      ) {
        status = "maintenance";
      } else if (status === "occupied") {
        status = "occupied";
      } else {
        status = "available"; // Default
      }
    } else if (typeof status === "boolean") {
      status = status ? "available" : "maintenance";
    }

    // Convert numeric strings to numbers
    if (room_type_id) room_type_id = parseInt(room_type_id);
    if (quantity) quantity = parseInt(quantity) || 1;

    // Validate required fields
    if (!room_type_id) {
      return res.status(400).json({ message: "Room type is required" });
    }

    // Get hotel_id from the authenticated user
    const hotel_id = user.hotel_id;
    console.log("hotel_id ", hotel_id);

    // For non-admin users, hotel_id is required
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    if ((roleName === "hotel master" || roleName === "manager") && !hotel_id) {
      return res
        .status(400)
        .json({ message: "You don't have a hotel assigned to your account" });
    }

    // Check if room type exists and belongs to the user's hotel
    const roomType = await RoomType.findByPk(room_type_id);

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    if (
      roomType.hotel_id !== hotel_id &&
      (roleName === "hotel master" || roleName === "manager")
    ) {
      return res
        .status(403)
        .json({ message: "This room type doesn't belong to your hotel" });
    }

    // Log the multiRoomDetails for debugging
    console.log("multiRoomDetails before condition:", multiRoomDetails);

    // Handle multiple room creation if we have room details array
    if (Array.isArray(multiRoomDetails) && multiRoomDetails.length > 0) {
      const createdRooms = [];

      // Create each room with its details
      for (const roomDetail of multiRoomDetails) {
        // Log room detail for debugging
        console.log("Processing room detail:", roomDetail);

        // Validate room_number
        if (!roomDetail.room_number) {
          console.error("Missing room_number in room detail:", roomDetail);
          continue; // Skip this room and continue with others
        }

        // Check if room with same number already exists for this hotel
        const existingRoom = await Room.findOne({
          where: {
            hotel_id: hotel_id,
            room_number: roomDetail.room_number,
          },
        });

        if (existingRoom) {
          continue; // Skip this room and continue with others
        }

        // Convert room detail status to ENUM value
        let roomStatus = roomDetail.status || status || "available";
        if (typeof roomStatus === "string") {
          if (
            roomStatus === "true" ||
            roomStatus === "1" ||
            roomStatus === "available"
          ) {
            roomStatus = "available";
          } else if (
            roomStatus === "false" ||
            roomStatus === "0" ||
            roomStatus === "maintenance"
          ) {
            roomStatus = "maintenance";
          } else if (roomStatus === "occupied") {
            roomStatus = "occupied";
          } else {
            roomStatus = "available"; // Default
          }
        } else if (typeof roomStatus === "boolean") {
          roomStatus = roomStatus ? "available" : "maintenance";
        }

        // Create the room
        const newRoom = await Room.create(
          {
            hotel_id,
            room_type_id,
            room_number: roomDetail.room_number,
            floor_number: roomDetail.floor_number || floor_number || null,
            status: roomStatus,
            description: description || null,
          },
          { transaction }
        );

        // For multiple rooms, we'll handle images after all rooms are created
        // Just store the room ID for now
        createdRooms.push({
          id: newRoom.id,
          room_number: newRoom.room_number,
          floor_number: newRoom.floor_number,
          status: newRoom.status,
        });

        // Handle amenities - use the same amenities for all rooms
        const roomAmenities = [];
        if (amenities && amenities.length > 0) {
          for (const amenityId of amenities) {
            // Skip if amenityId is not a valid number
            if (!amenityId || isNaN(parseInt(amenityId))) continue;

            // Check if amenity exists
            const amenity = await Amenity.findByPk(parseInt(amenityId));
            if (!amenity) continue; // Skip invalid amenities

            // Create room amenity
            await RoomAmenity.create(
              {
                room_id: newRoom.id,
                amenity_id: parseInt(amenityId),
              },
              { transaction }
            );

            roomAmenities.push({
              id: amenity.id,
              name: amenity.name,
            });
          }
        }
      }

      // Handle file uploads for room images - use the same images for all rooms
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          // Store the path relative to the server root
          const imagePath = file.path.replace(/\\/g, "/");

          // Add the same image to all rooms
          for (const room of createdRooms) {
            await RoomImage.create(
              {
                room_id: room.id,
                image_url: imagePath,
              },
              { transaction }
            );
          }
        }
      }

      await transaction.commit();

      // Get hotel name
      const hotel = await Hotel.findByPk(hotel_id);

      res.status(201).json({
        message: `${createdRooms.length} rooms created successfully`,
        rooms: createdRooms,
        hotel_name: hotel ? hotel.Hotel_name : "",
      });
    } else {
      // Single room creation
      // Check if we have a rooms array but it wasn't properly parsed
      if (rooms && !Array.isArray(rooms) && typeof rooms === "string") {
        try {
          // One more attempt to parse the rooms array
          const parsedRooms = JSON.parse(rooms);
          if (Array.isArray(parsedRooms) && parsedRooms.length > 0) {
            // If we successfully parsed the rooms array, restart the function with the parsed array
            console.log("Successfully parsed rooms array on second attempt");
            multiRoomDetails = parsedRooms;

            // Rollback the current transaction and restart with multiple room creation
            await transaction.rollback();
            return exports.createRoom(req, res);
          }
        } catch (e) {
          console.error("Error parsing rooms string on second attempt:", e);
        }
      }

      // Validate room_number for single room creation
      if (!room_number) {
        return res.status(400).json({ message: "Room number is required" });
      }

      // Check if room with same number already exists for this hotel
      const existingRoom = await Room.findOne({
        where: {
          hotel_id: hotel_id,
          room_number: room_number,
        },
      });

      if (existingRoom) {
        return res.status(400).json({
          message: "A room with this number already exists for this hotel",
        });
      }

      // Create new room
      const newRoom = await Room.create(
        {
          hotel_id,
          room_type_id,
          room_number,
          floor_number: floor_number || null,
          status: status || "available",
          description: description || null,
        },
        { transaction }
      );

      // Handle file uploads for room images
      const images = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          // Store the path relative to the server root
          const imagePath = file.path.replace(/\\/g, "/");

          const image = await RoomImage.create(
            {
              room_id: newRoom.id,
              image_url: imagePath,
            },
            { transaction }
          );

          images.push({
            id: image.id,
            image_url: imagePath,
          });
        }
      }

      // Handle amenities
      const roomAmenities = [];
      if (amenities && amenities.length > 0) {
        for (const amenityId of amenities) {
          // Skip if amenityId is not a valid number
          if (!amenityId || isNaN(parseInt(amenityId))) continue;

          // Check if amenity exists
          const amenity = await Amenity.findByPk(parseInt(amenityId));
          if (!amenity) {
            await transaction.rollback();
            return res
              .status(404)
              .json({ message: `Amenity with ID ${amenityId} not found` });
          }

          // Create room amenity
          await RoomAmenity.create(
            {
              room_id: newRoom.id,
              amenity_id: parseInt(amenityId),
            },
            { transaction }
          );

          roomAmenities.push({
            id: amenity.id,
            name: amenity.name,
          });
        }
      }

      await transaction.commit();

      // Get hotel name
      const hotel = await Hotel.findByPk(hotel_id);

      // Format the response
      const formattedRoom = {
        id: newRoom.id,
        room_number: newRoom.room_number,
        room_type_id: newRoom.room_type_id,
        room_type: roomType ? roomType.name : "",
        floor_number: newRoom.floor_number || "",
        status: newRoom.status,
        description: newRoom.description || "",
        hotel_id: newRoom.hotel_id,
        hotel_name: hotel ? hotel.Hotel_name : "",
        images: images.map((img) => ({
          id: img.id,
          url: img.image_url,
        })),
        amenities: roomAmenities.map((a) => a.id),
      };

      res.status(201).json({
        message: "Room created successfully",
        room: formattedRoom,
      });
    }
  } catch (error) {
    await transaction.rollback();
    console.error("Error creating room:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update a room
exports.updateRoom = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    let {
      room_type_id,
      room_number,
      floor_number,
      status,
      description,
      amenities,
      remove_images,
    } = req.body;

    const user = req.user;

    // Parse amenities if it's a string (from form data)
    if (amenities && typeof amenities === "string") {
      try {
        amenities = JSON.parse(amenities);
      } catch (e) {
        // If it's not valid JSON, treat it as a single value
        amenities = [parseInt(amenities)];
      }
    }

    // Parse remove_images if it's a string
    if (remove_images && typeof remove_images === "string") {
      try {
        remove_images = JSON.parse(remove_images);
      } catch (e) {
        // If it's not valid JSON, treat it as a single value
        remove_images = [parseInt(remove_images)];
      }
    }

    // Convert status to ENUM value if it's a string or boolean
    if (typeof status === "string") {
      if (status === "true" || status === "1" || status === "available") {
        status = "available";
      } else if (
        status === "false" ||
        status === "0" ||
        status === "maintenance"
      ) {
        status = "maintenance";
      } else if (status === "occupied") {
        status = "occupied";
      } else {
        status = "available"; // Default
      }
    } else if (typeof status === "boolean") {
      status = status ? "available" : "maintenance";
    }

    // Convert numeric strings to numbers
    if (room_type_id) room_type_id = parseInt(room_type_id);

    // Validate required fields
    if (!room_type_id || !room_number) {
      return res.status(400).json({
        message: "Room type and room number are required",
      });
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

    // Check if room exists
    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if user has permission to update this room
    if (
      (roleName === "hotel master" || roleName === "manager") &&
      room.hotel_id !== hotel_id
    ) {
      return res
        .status(403)
        .json({ message: "You don't have permission to update this room" });
    }

    // Check if another room with the same number exists for this hotel
    const existingRoom = await Room.findOne({
      where: {
        id: { [Op.ne]: id },
        hotel_id: hotel_id,
        room_number: room_number,
      },
    });

    if (existingRoom) {
      return res.status(400).json({
        message: "Another room with this number already exists for this hotel",
      });
    }

    // Check if room type exists and belongs to the user's hotel
    const roomType = await RoomType.findByPk(room_type_id);

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    if (
      roomType.hotel_id !== hotel_id &&
      (roleName === "hotel master" || roleName === "manager")
    ) {
      return res
        .status(403)
        .json({ message: "This room type doesn't belong to your hotel" });
    }

    // Update room
    await Room.update(
      {
        room_type_id,
        room_number,
        floor_number: floor_number || null,
        status: status !== undefined ? status : room.status,
        description: description !== undefined ? description : room.description,
      },
      { where: { id }, transaction }
    );

    // Handle image removals if specified
    if (remove_images && remove_images.length > 0) {
      for (const imageId of remove_images) {
        const image = await RoomImage.findOne({
          where: {
            id: imageId,
            room_id: id,
          },
        });

        if (image) {
          // Delete the file from the filesystem
          const imagePath = image.image_url;
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }

          // Delete the record from the database
          await RoomImage.destroy({
            where: { id: imageId },
            transaction,
          });
        }
      }
    }

    // Handle file uploads for new room images
    const images = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        // Store the path relative to the server root
        const imagePath = file.path.replace(/\\/g, "/");

        const image = await RoomImage.create(
          {
            room_id: id,
            image_url: imagePath,
          },
          { transaction }
        );

        images.push({
          id: image.id,
          image_url: imagePath,
        });
      }
    }

    // Handle amenities update
    if (amenities && amenities.length > 0) {
      // Remove existing amenities
      await RoomAmenity.destroy({
        where: { room_id: id },
        transaction,
      });

      // Add new amenities
      for (const amenityId of amenities) {
        // Skip if amenityId is not a valid number
        if (!amenityId || isNaN(parseInt(amenityId))) continue;

        // Check if amenity exists
        const amenity = await Amenity.findByPk(parseInt(amenityId));
        if (!amenity) {
          await transaction.rollback();
          return res
            .status(404)
            .json({ message: `Amenity with ID ${amenityId} not found` });
        }

        await RoomAmenity.create(
          {
            room_id: id,
            amenity_id: parseInt(amenityId),
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    // Get updated room with all details
    const updatedRoom = await Room.findByPk(id, {
      include: [
        {
          model: RoomType,
          attributes: ["id", "name"],
        },
        {
          model: Hotel,
          attributes: ["id", "Hotel_name"],
        },
      ],
    });

    // Get all room images
    const allImages = await RoomImage.findAll({
      where: { room_id: id },
      attributes: ["id", "image_url"],
    });

    // Get room amenities
    const roomAmenities = await RoomAmenity.findAll({
      where: { room_id: id },
      include: [
        {
          model: Amenity,
          attributes: ["id", "name"],
        },
      ],
    });

    const amenitiesList = roomAmenities.map((amenity) => ({
      id: amenity.Amenity.id,
      name: amenity.Amenity.name,
    }));

    const roomData = updatedRoom.toJSON();

    // Format the response
    const formattedRoom = {
      id: roomData.id,
      room_number: roomData.room_number,
      room_type_id: roomData.room_type_id,
      room_type: roomData.RoomType ? roomData.RoomType.name : "",
      floor_number: roomData.floor_number || "",
      status: roomData.status,
      description: roomData.description || "",
      hotel_id: roomData.hotel_id,
      hotel_name: roomData.Hotel ? roomData.Hotel.Hotel_name : "",
      images: allImages.map((img) => ({
        id: img.id,
        url: img.image_url,
      })),
      amenities: amenitiesList.map((a) => a.id),
    };

    res.status(200).json({
      message: "Room updated successfully",
      room: formattedRoom,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("Error updating room:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a room
exports.deleteRoom = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const user = req.user;

    // Get the user's role
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : "";

    // Check if room exists
    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if user has permission to delete this room
    if (
      (roleName === "hotel master" || roleName === "manager") &&
      room.hotel_id !== user.hotel_id
    ) {
      return res
        .status(403)
        .json({ message: "You don't have permission to delete this room" });
    }

    // Get all room images to delete files
    const images = await RoomImage.findAll({
      where: { room_id: id },
    });

    // Delete image files from filesystem
    for (const image of images) {
      const imagePath = image.image_url;
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Room.update({ active: false }, { where: { id }, transaction });

    await transaction.commit();

    res.status(200).json({ message: "Room deleted successfully" });
  } catch (error) {
    await transaction.rollback();
    console.error("Error deleting room:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all room numbers for dropdown
exports.getAllRoomNumbers = async (req, res) => {
  try {
    const user = req.user;

    // Define query options
    let queryOptions = {
      attributes: ["id", "room_number"],
      where: { active: true },
      order: [["room_number", "ASC"]],
    };

    // For non-admin users, only show rooms from their hotel
    if (user.role_id !== 1) {
      // Not admin
      queryOptions.where = {
        hotel_id: user.hotel_id,
      };
    }

    const rooms = await Room.findAll(queryOptions);

    // Format the response
    const roomNumbers = rooms.map((room) => ({
      id: room.id,
      room_number: room.room_number,
    }));

    res.status(200).json({ roomNumbers });
  } catch (error) {
    console.error("Error fetching room numbers:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
