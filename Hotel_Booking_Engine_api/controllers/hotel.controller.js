const Hotel = require("../models/hotel.model");
const User = require("../models/user.model");

// Get all hotel names
exports.getAllHotelNames = async (req, res) => {
  try {
    // Fetch all hotel names
    const hotels = await Hotel.findAll({
      attributes: ["id", "Hotel_name"],
      order: [["Hotel_name", "ASC"]],
    });

    res.status(200).json({
      hotels: hotels,
    });
  } catch (error) {
    console.error("Error fetching hotel names:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
// Get hotel for the logged-in user
exports.getUserHotels = async (req, res) => {
  try {
    const userId = req.userId;
    console.log("Fetching Hotels for User ID:", userId);

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to access hotel features",
        isPremium: false,
      });
    }
    console.log("isPremium", req.user.is_premium);

    // First get the user to find their hotel_id
    const user = await User.findOne({
      where: { id: userId, active: true },
      attributes: ["hotel_id"],
    });

    if (!user || !user.hotel_id) {
      return res
        .status(200)
        .json({ message: "No hotel found for this user", hotels: [] });
    }

    // Now get the hotel with that hotel_id
    const hotels = await Hotel.findAll({
      where: { id: user.hotel_id, active: true },
      attributes: ["id", "Hotel_name", "location", "email", "phone"],
    });

    if (!hotels || hotels.length === 0) {
      return res
        .status(200)
        .json({ message: "No hotels found for this user", hotels: [] });
    }

    // Format phone numbers to remove +91 prefix
    const formattedHotels = hotels.map((hotel) => {
      const hotelData = hotel.toJSON();

      // Remove +91 prefix from phone number if it exists
      if (hotelData.phone && hotelData.phone.startsWith("+91")) {
        // Remove +91 and any spaces after it
        hotelData.phone = hotelData.phone.substring(3).trim();
      }

      return hotelData;
    });

    res.status(200).json({
      hotels: formattedHotels,
      isPremium: true,
    }); // Return array of hotels with formatted phone numbers
  } catch (error) {
    console.error("Error fetching user hotels:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get hotel by ID
exports.getHotelById = async (req, res) => {
  try {
    const { hotel_id } = req.params;

    // Find hotel by ID
    const hotel = await Hotel.findOne({
      where: { id: hotel_id, active: true },
      attributes: [ "Hotel_name"]
    });

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    res.status(200).json({
      hotel_name: hotel.Hotel_name
    });
  } catch (error) {
    console.error("Error fetching hotel:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error.message
    });
  }
};

exports.updateHotel = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const hotelId = req.params.id;
    const { Hotel_name, location, email, phone } = req.body;

    // Check if user is premium
    if (!req.user.is_premium) {
      return res.status(403).json({
        message: "Premium subscription required to update hotel information",
        isPremium: false,
      });
    }

    // Validate required fields
    if (!Hotel_name || !location || !email || !phone) {
      return res.status(400).json({
        message:
          "All fields (Hotel name, location, email, and phone) are required",
      });
    }

    // First get the user to find their hotel_id
    const user = await User.findOne({
      where: { id: userId, active: true },
      attributes: ["hotel_id"],
    });

    // Check if the hotel exists and belongs to the user
    const hotel = await Hotel.findOne({
      where: { id: hotelId, active: true },
    });

    // Check if this hotel belongs to the user
    if (hotel && user && hotel.id !== user.hotel_id) {
      return res
        .status(403)
        .json({ message: "You don't have permission to update this hotel" });
    }



    // Update the hotel
    await Hotel.update(
      { Hotel_name, location, email, phone },
      { where: { id: hotelId, active: true } }
    );

    const updatedHotel = await Hotel.findOne({
      where: { id: hotelId, active: true },
      attributes: ["id", "Hotel_name", "location", "email", "phone"],
    });

    res.status(200).json({
      message: "Hotel updated successfully",
      hotel: updatedHotel,
      isPremium: true,
    });
  } catch (error) {
    console.error("Error updating hotel:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
// Delete hotel
// exports.deleteHotel = async (req, res) => {
//     try {
//         const userId = req.userId; // From auth middleware
//         const hotelId = req.params.id;

//         // First get the user to find their hotel_id
//         const user = await User.findOne({
//             where: { id: userId },
//             attributes: ["hotel_id"]
//         });

//         // Check if the hotel exists
//         const hotel = await Hotel.findOne({
//             where: { id: hotelId }
//         });

//         if (!hotel) {
//             return res.status(404).json({ message: "Hotel not found" });
//         }

//         // Check if this hotel belongs to the user
//         if (user && hotel.id !== user.hotel_id) {
//             return res.status(403).json({ message: "You don't have permission to delete this hotel" });
//         }

//         // Delete all custom fields first
//         await HotelCustomField.destroy({
//             where: { hotel_id: hotelId }
//         });

//         // Delete the hotel
//         await Hotel.destroy({
//             where: { id: hotelId }
//         });

//         // Set the user's hotel_id to null since their hotel is now deleted
//         await User.update(
//             { hotel_id: null },
//             { where: { id: userId } }
//         );

//         res.status(200).json({ message: "Hotel and all related data deleted successfully" });
//     } catch (error) {
//         console.error("Error deleting hotel:", error);
//         res.status(500).json({ message: "Internal server error", error: error.message });
//     }
// };
