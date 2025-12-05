const Booking = require("../models/booking.model");
const Customer = require("../models/customer.model");
const Room = require("../models/room.model");
const RoomType = require("../models/room_type.model");
const RoomRate = require("../models/room_rate.model");
const RoomBooking = require("../models/booking_rooms.model");
const Hotel = require("../models/hotel.model");
const Role = require("../models/role.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");

// Helper function to format date to DD/MM/YYYY
const formatDate = (date) => {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

// Helper function to format date to YYYY-MM-DD
function toYYYYMMDD(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().slice(0, 10); // yyyy-mm-dd
}

// exports.calculateRoomRateByCriteria = async (req, res) => {
//   try {
//     let { room_type, room_number, check_in, check_out } = req.query;

//     // Convert string to array (handle comma-separated values)
//     room_type = Array.isArray(room_type) ? room_type : room_type?.split(",") || [];
//     room_number = Array.isArray(room_number) ? room_number : room_number?.split(",") || [];

//     if (!room_type.length || !room_number.length || !check_in || !check_out) {
//       return res.status(400).json({ error: "Missing parameters" });
//     }

//     const checkInDate = new Date(check_in);
//     const checkOutDate = new Date(check_out);

//     if (isNaN(checkInDate) || isNaN(checkOutDate) || checkInDate > checkOutDate) {
//       return res.status(400).json({ error: "Invalid date range" });
//     }

//     // Create list of dates (exclude check_out unless same day)
//      const dateList = [];
//     if (checkInDate.toDateString() === checkOutDate.toDateString()) {
//       dateList.push(formatDate(checkInDate));
//     } else {
//       for (let d = new Date(checkInDate); d < checkOutDate; d.setDate(d.getDate() + 1)) {
//         dateList.push(formatDate(new Date(d)));
//       }
//     }

//     const response = {};

//     for (const typeName of room_type) {
//       const type = await RoomType.findOne({ where: { name: typeName } });
//       if (!type) continue;

//       const rooms = await Room.findAll({
//         where: {
//           room_number: { [Op.in]: room_number },
//           room_type_id: type.id,
//         },
//       });

//       if (!rooms.length) continue;

//       // ?? Get all room_rates for that room_type and all dates
//       const rates = await RoomRate.findAll({
//         where: {
//           room_type_id: type.id,
//           date: { [Op.in]: dateList },
//         },
//       });

//       // ?? Create map of date -> base_rate
//       const rateMap = new Map();
//       for (const rate of rates) {
//         rateMap.set(rate.date, parseFloat(rate.base_rate));
//       }

//       const roomResults = [];

//       for (const room of rooms) {
//         let total = 0;

//         for (const date of dateList) {
//           // ? Check if rate exists in room_rate table for date
//           const rate = rateMap.has(date)
//             ? rateMap.get(date)
//             : parseFloat(type.base_rate);

//           total += isNaN(rate) ? 0 : rate;
//         }

//         roomResults.push({
//           room_number: room.room_number,
//           total_rate: total,
//         });
//       }

//       response[typeName] = roomResults;
//     }

//     return res.status(200).json({
//       check_in,
//       check_out,
//       total_nights: dateList.length,
//       results: response,
//     });
//   } catch (err) {
//     console.error("Rate calculation error:", err);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

// Helper function to generate a unique booking number

// exports.calculateRoomRateByCriteria = async (req, res) => {
//   try {
//     const { bookings, check_in, check_out } = req.body;

//     if (!bookings || !Array.isArray(bookings) || bookings.length === 0) {
//       return res.status(400).json({ error: "Missing or invalid bookings array" });
//     }
//     if (!check_in || !check_out) {
//       return res.status(400).json({ error: "Missing check_in or check_out" });
//     }

//     const checkInDate = new Date(check_in);
//     const checkOutDate = new Date(check_out);

//     if (isNaN(checkInDate) || isNaN(checkOutDate) || checkInDate > checkOutDate) {
//       return res.status(400).json({ error: "Invalid date range" });
//     }

//     // Create list of dates excluding check_out unless same day
//     const dateList = [];
//     if (checkInDate.toDateString() === checkOutDate.toDateString()) {
//       dateList.push(formatDate(checkInDate));
//     } else {
//       for (let d = new Date(checkInDate); d < checkOutDate; d.setDate(d.getDate() + 1)) {
//         dateList.push(formatDate(new Date(d)));
//       }
//     }

//     const response = {};

//     // Loop through each booking (room_type + multiple room_numbers)
//     for (const booking of bookings) {
//       const { room_type, room_numbers } = booking;

//       if (!room_type || !room_numbers || !Array.isArray(room_numbers) || room_numbers.length === 0) {
//         continue; // skip invalid booking entry
//       }

//       // Find RoomType by name
//       const type = await RoomType.findOne({ where: { name: room_type } });
//       if (!type) continue;

//       // Find Rooms matching the given room_numbers AND room_type_id
//       const rooms = await Room.findAll({
//         where: {
//           room_number: { [Op.in]: room_numbers },
//           room_type_id: type.id,
//         },
//       });

//       if (!rooms.length) continue;

//       // Get all room_rates for that room_type and dates
//       const rates = await RoomRate.findAll({
//         where: {
//           room_type_id: type.id,
//           date: { [Op.in]: dateList },
//         },
//       });

//       // Map date -> rate for quick lookup
//       const rateMap = new Map();
//       for (const rate of rates) {
//         rateMap.set(rate.date, parseFloat(rate.base_rate));
//       }

//       const roomResults = [];

//       // Calculate total rate per room_number
//       for (const room of rooms) {
//         let total = 0;
//         for (const date of dateList) {
//           const rate = rateMap.has(date) ? rateMap.get(date) : parseFloat(type.base_rate);
//           total += isNaN(rate) ? 0 : rate;
//         }
//         roomResults.push({
//           room_number: room.room_number,
//           total_rate: total,
//         });
//       }

//       response[room_type] = roomResults;
//     }

//     return res.status(200).json({
//       check_in,
//       check_out,
//       total_nights: dateList.length,
//       results: response,
//     });

//   } catch (err) {
//     console.error("Rate calculation error:", err);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

const generateBookingNumber = async () => {
  const prefix = "BK";
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  const bookingNumber = `${prefix}${timestamp}${random}`;

  // Check if booking number already exists
  const existingBooking = await Booking.findOne({
    where: { booking_number: bookingNumber },
  });

  if (existingBooking) {
    // If exists, generate a new one recursively
    return generateBookingNumber();
  }

  return bookingNumber;
};

exports.fetchRoomRatesByName = async (req, res) => {
  try {
    const { room_type_name, from, to } = req.query;

    if (!room_type_name || !from || !to) {
      return res.status(400).json({ message: "Missing parameters" });
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    if (fromDate > toDate) {
      return res.status(400).json({ message: "Invalid date range" });
    }

    // ? Find room_type_id from room_type_name
    const roomType = await RoomType.findOne({
      where: { name: room_type_name },
    });

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    const room_type_id = roomType.id;

    // ? Build all date strings in dd/mm/yyyy format between from and to

    const msPerDay = 24 * 60 * 60 * 1000;
    const nights = Math.max(1, Math.round((toDate - fromDate) / msPerDay));

    const dateList = [];
    const current = new Date(fromDate);

    for (let i = 0; i < nights; i++) {
      dateList.push(formatDate(current));
      current.setDate(current.getDate() + 1);
    }

    // ? Fetch RoomRates where date in formatted list
    const rates = await RoomRate.findAll({
      where: {
        room_type_id,
        date: { [Op.in]: dateList },
      },
    });

    // ? Map rates with dd/mm/yyyy keys
    const rateMap = {};
    rates.forEach((rate) => {
      rateMap[rate.date] = rate.base_rate; // Assuming rate.date is already in dd/mm/yyyy format
    });

    // ? Build final result
    const result = dateList.map((dateStr) => ({
      date: dateStr,
      rate: rateMap[dateStr] || roomType.base_rate,
    }));

    return res.json(result);
  } catch (error) {
    console.error("Error fetching room rates:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};


// ... existing code ...
// exports.checkRoomAvailability = async (req, res) => {
//   try {
//     const { check_in, check_out } = req.query;
//     const user = req.user;

//     if (!check_in || !check_out) {
//       return res.status(400).json({
//         message: "Check-in and check-out date are required",
//       });
//     }

//     // Convert yyyy-mm-dd to dd/mm/yyyy
//     function toDDMMYYYY(dateStr) {
//       const d = new Date(dateStr);
//       const day = String(d.getDate()).padStart(2, "0");
//       const month = String(d.getMonth() + 1).padStart(2, "0");
//       const year = d.getFullYear();
//       return `${day}/${month}/${year}`;
//     }
//     const checkInDDMMYYYY = toDDMMYYYY(check_in);
//     const checkOutDDMMYYYY = toDDMMYYYY(check_out);

//     let checkInDate = check_in;
//     let checkOutDate = check_out;
//     if (typeof checkInDate === "string" && checkInDate.length === 10) {
//       checkInDate = checkInDate + "T10:00:00+05:30";
//     }
//     if (typeof checkOutDate === "string" && checkOutDate.length === 10) {
//       checkOutDate = checkOutDate + "T11:00:00+05:30";
//     }
//     checkInDate = new Date(checkInDate);
//     checkOutDate = new Date(checkOutDate);

//     const hotel_id = user.hotel_id;

//     // 1. Get all rooms for this hotel
//     const rooms = await Room.findAll({
//       where: {
//         hotel_id,
//         status: "available",
//       },
//       attributes: ["id", "room_number", "room_type_id"],
//     });

//     // 2. Get all bookings that overlap with the requested period
//     const overlappingBookings = await Booking.findAll({
//       where: {
//         hotel_id,
//         booking_status: { [Op.notIn]: ["cancelled", "Cancelled"] },
//         check_in: { [Op.lt]: checkOutDate },
//         check_out: { [Op.gt]: checkInDate },
//       },
//       attributes: ["id"],
//     });

//     const overlappingBookingIds = overlappingBookings.map((b) => b.id);

//     // 3. Get all booked room IDs for the requested period
//     let bookedRoomIds = [];
//     if (overlappingBookingIds.length > 0) {
//       const bookedRooms = await RoomBooking.findAll({
//         where: {
//           booking_id: overlappingBookingIds,
//         },
//         attributes: ["room_id"],
//       });
//       bookedRoomIds = bookedRooms.map((r) => r.room_id);
//     }

//     // 4. Filter out booked rooms
//     const availableRooms = rooms.filter(
//       (room) => !bookedRoomIds.includes(room.id)
//     );

//     // 5. Group available rooms by room_type_id
//     const availableRoomsByType = {};
//     availableRooms.forEach((room) => {
//       if (!availableRoomsByType[room.room_type_id]) {
//         availableRoomsByType[room.room_type_id] = [];
//       }
//       availableRoomsByType[room.room_type_id].push(room);
//     });

//     // 6. Get all room types for this hotel
//     const roomTypes = await RoomType.findAll({
//       where: { hotel_id, status: true },
//       attributes: [
//         "id",
//         "name",
//         "description",
//         "base_rate",
//         "max_adults",
//         "max_children",
//       ],
//     });

//     // 7. For each room type, check if a room_rate exists for checkInDDMMYYYY
//     const availableRoomTypes = await Promise.all(
//       roomTypes
//         .filter(
//           (roomType) => (availableRoomsByType[roomType.id] || []).length > 0
//         )
//         .map(async (roomType) => {
//           // Check for a room_rate for this room_type and check-in date
//           const rate = await RoomRate.findOne({
//             where: {
//               hotel_id,
//               room_type_id: roomType.id,
//               date: checkInDDMMYYYY,
//             },
//           });
//           const base_rate = rate ? rate.base_rate : roomType.base_rate;
//           const rooms = availableRoomsByType[roomType.id] || [];
//           return {
//             room_type_id: roomType.id,
//             room_type_name: roomType.name,
//             description: roomType.description,
//             base_rate,
//             max_adults: roomType.max_adults,
//             max_children: roomType.max_children,
//             available_rooms: rooms.length,
//             rooms: rooms.map((room) => ({
//               room_id: room.id,
//               room_number: room.room_number,
//             })),
//           };
//         })
//     );

//     res.status(200).json({ availableRoomTypes });
//   } catch (error) {
//     console.error("Error checking room availability:", error);
//     res.status(500).json({
//       message: "Internal server error",
//       error: error.message,
//     });
//   }
// };


exports.checkRoomAvailability = async (req, res) => {
  try {
    const { check_in, check_out } = req.query;
    const user = req.user;

    if (!check_in || !check_out) {
      return res.status(400).json({
        message: "Check-in and check-out date are required",
      });
    }

    function toDDMMYYYY(dateStr) {
      const d = new Date(dateStr);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    }

    const checkInDDMMYYYY = toDDMMYYYY(check_in);
    const checkOutDDMMYYYY = toDDMMYYYY(check_out);

    let checkInDate = new Date(check_in + "T10:00:00+05:30");
    let checkOutDate = new Date(check_out + "T11:00:00+05:30");

    const hotel_id = user.hotel_id;

    // 1. Get all ACTIVE and AVAILABLE rooms for this hotel
    const rooms = await Room.findAll({
      where: {
        hotel_id,
        status: "available",
        active: true,
      },
      attributes: ["id", "room_number", "room_type_id"],
    });

    // 2. Get all bookings that overlap
    const overlappingBookings = await Booking.findAll({
      where: {
        hotel_id,
        booking_status: { [Op.notIn]: ["cancelled", "Cancelled"] },
        check_in: { [Op.lt]: checkOutDate },
        check_out: { [Op.gt]: checkInDate },
        active: true,
      },
      attributes: ["id"],
    });

    const overlappingBookingIds = overlappingBookings.map((b) => b.id);

    // 3. Get booked room IDs from ACTIVE room bookings only
    let bookedRoomIds = [];
    if (overlappingBookingIds.length > 0) {
      const bookedRooms = await RoomBooking.findAll({
        where: {
          booking_id: overlappingBookingIds,
          active: true,
        },
        attributes: ["room_id"],
      });
      bookedRoomIds = bookedRooms.map((r) => r.room_id);
    }

    // 4. Filter out booked rooms
    const availableRooms = rooms.filter(
      (room) => !bookedRoomIds.includes(room.id)
    );

    // 5. Group available rooms by room_type_id
    const availableRoomsByType = {};
    availableRooms.forEach((room) => {
      if (!availableRoomsByType[room.room_type_id]) {
        availableRoomsByType[room.room_type_id] = [];
      }
      availableRoomsByType[room.room_type_id].push(room);
    });

    // 6. Get all ACTIVE room types for this hotel
    const roomTypes = await RoomType.findAll({
      where: {
        hotel_id,
        status: true,
        active: true,
      },
      attributes: [
        "id",
        "name",
        "description",
        "base_rate",
        "max_adults",
        "max_children",
      ],
    });

    // 7. Construct response
    const availableRoomTypes = await Promise.all(
      roomTypes
        .filter((roomType) => (availableRoomsByType[roomType.id] || []).length > 0)
        .map(async (roomType) => {
          const rate = await RoomRate.findOne({
            where: {
              hotel_id,
              room_type_id: roomType.id,
              date: checkInDDMMYYYY,
            },
          });

          const base_rate = rate ? rate.base_rate : roomType.base_rate;
          const rooms = availableRoomsByType[roomType.id] || [];

          return {
            room_type_id: roomType.id,
            room_type_name: roomType.name,
            description: roomType.description,
            base_rate,
            max_adults: roomType.max_adults,
            max_children: roomType.max_children,
            available_rooms: rooms.length,
            rooms: rooms.map((room) => ({
              room_id: room.id,
              room_number: room.room_number,
            })),
          };
        })
    );

    res.status(200).json({ availableRoomTypes });
  } catch (error) {
    console.error("Error checking room availability:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Create a new booking
exports.createBooking = async (req, res) => {
  const bookingTransaction = await sequelize.transaction();
  try {
    const { customer_info, booking_info, room_bookings } = req.body;
    const user = req.user;
    const hotel_id = user.hotel_id;

    // Validate input
    if (
      !customer_info ||
      typeof customer_info !== "object" ||
      !customer_info.name ||
      !customer_info.phone ||
      !booking_info ||
      typeof booking_info !== "object" ||
      !booking_info.booking_type ||
      !booking_info.check_in ||
      !booking_info.check_out ||
      !booking_info.booking_source ||
      !room_bookings ||
      !Array.isArray(room_bookings) ||
      room_bookings.length === 0
    ) {
      await bookingTransaction.rollback();
      return res.status(400).json({
        message:
          "Missing or invalid booking data. Please fill all required fields.",
      });
    }

    // Validate each room
    for (const room of room_bookings) {
      if (
        !room.room_number ||
        !room.room_type ||
        room.adults === undefined ||
        room.children === undefined ||
        room.rate === undefined
      ) {
        await bookingTransaction.rollback();
        return res.status(400).json({
          message:
            "Each room must have room_number, room_type, adults, children, and rate.",
        });
      }
    }

    // Format phone number
    let formattedPhone = customer_info.phone;
    if (!formattedPhone.startsWith("+91")) {
      formattedPhone = `+91${formattedPhone}`;
    }

    // Find or create customer
    let customer;
    try {
      // Find customer with same phone and hotel_id
      customer = await Customer.findOne({
        where: {
          phone: formattedPhone,
          hotel_id: hotel_id,
        },
        transaction: bookingTransaction,
      });

      if (customer) {
        // Check if name and email also match
        const nameMatch =
          customer.customer_name.trim().toLowerCase() ===
          customer_info.name.trim().toLowerCase();
        const emailMatch =
          (!customer_info.email && !customer.email) ||
          customer.email?.trim().toLowerCase() ===
            customer_info.email?.trim().toLowerCase();

        if (!nameMatch || !emailMatch) {
          await bookingTransaction.rollback();
          return res.status(400).json({
            message:
              "Phone number already exists in this hotel with different customer details. Please use the correct customer name and email.",
          });
        }

        // Use existing customer as-is, no update
      } else {
        // Create new customer
        customer = await Customer.create(
          {
            customer_name: customer_info.name,
            email: customer_info.email || null,
            phone: formattedPhone,
            hotel_id: hotel_id,
          },
          { transaction: bookingTransaction }
        );
      }
    } catch (error) {
      await bookingTransaction.rollback();
      return res.status(500).json({
        message: "Error processing customer information",
        error: error.message,
      });
    }

    // Calculate total amount from all rooms

    const total_amount = Number(booking_info.total_amount) || 0;

    console.log("Frontend se aaya total_amount:", booking_info.total_amount);
    console.log("Backend me save karne wala total_amount:", total_amount);

    // Generate booking number
    const booking_number = await generateBookingNumber();
    let checkIn = booking_info.check_in;
    let checkOut = booking_info.check_out;

    // If only date is present (length 10), add default time
    if (typeof checkIn === "string" && checkIn.length === 10) {
      checkIn = checkIn + "T10:00:00+05:30"; // IST
    }
    if (typeof checkOut === "string" && checkOut.length === 10) {
      checkOut = checkOut + "T11:00:00+05:30"; // IST
    }
    if (new Date(checkIn) > new Date(checkOut)) {
      await bookingTransaction.rollback();
      return res.status(400).json({
        message: "Check-out date must be after check-in date.",
      });
    }
    // console.log("Parsed check-in:", new Date(checkIn));
    // console.log("Parsed check-out:", new Date(checkOut));
    // Create booking
    let booking;
    try {
      booking = await Booking.create(
        {
          booking_number,
          customer_id: customer.id,
          hotel_id,
          check_in: checkIn,
          check_out: checkOut,
          total_amount: total_amount,
          booking_source: booking_info.booking_source || "Booking Engine",
          booking_type: booking_info.booking_type || "Confirm Booking",
          booking_status: booking_info.booking_status || "confirmed",
          payment_status: booking_info.payment_status || "pending",
        },
        { transaction: bookingTransaction }
      );
    } catch (error) {
      await bookingTransaction.rollback();
      return res
        .status(500)
        .json({ message: "Error creating booking", error: error.message });
    }

    // Create room bookings (NO nested transaction, use only bookingTransaction)
    const createdRoomBookings = [];
    for (const room of room_bookings) {
      try {
        // Find room by room_number and hotel
        const foundRoom = await Room.findOne({
          where: {
            room_number: room.room_number,
            hotel_id: hotel_id,
          },
          include: [{ model: RoomType }],
          transaction: bookingTransaction,
          lock: bookingTransaction.LOCK.UPDATE, // optional: lock row for update
        });
        if (!foundRoom) {
          throw new Error(
            `Room with room_number ${room.room_number} does not exist in this hotel.`
          );
        }
        // RoomType name match check (case-insensitive)
        if (
          !foundRoom.RoomType ||
          foundRoom.RoomType.name.toLowerCase() !== room.room_type.toLowerCase()
        ) {
          throw new Error(
            `Room type "${room.room_type}" does not match the type for room ${room.room_number}.`
          );
        }

        const newRoomBooking = await RoomBooking.create(
          {
            booking_id: booking.id,
            room_id: foundRoom.id,
            room_type_id: foundRoom.room_type_id,
            rate: room.rate,
            adults: room.adults || 1,
            children: room.children || 0,
            guest_count: (room.adults || 1) + (room.children || 0),
          },
          { transaction: bookingTransaction }
        );
        createdRoomBookings.push({
          id: newRoomBooking.id,
          room_id: foundRoom.id,
          room_number: foundRoom.room_number,
          room_type_id: foundRoom.room_type_id,
          room_type: foundRoom.RoomType.name,
          rate: room.rate,
          adults: room.adults || 1,
          children: room.children || 0,
          guest_count: (room.adults || 1) + (room.children || 0),
        });
      } catch (error) {
        await bookingTransaction.rollback();
        return res.status(400).json({ message: error.message });
      }
    }

    await bookingTransaction.commit();

    // Format phone number for display
    let displayPhone = customer.phone;
    if (displayPhone.startsWith("+91")) {
      displayPhone = displayPhone.substring(3);
    }

    return res.status(201).json({
      message: "Booking created successfully",
      booking: {
        id: booking.id,
        booking_number: booking.booking_number,
        check_in: booking.check_in,
        check_out: booking.check_out,
        total_amount: booking.total_amount,
        booking_status: booking.booking_status,
        payment_status: booking.payment_status,
        booking_source: booking.booking_source,
        booking_type: booking.booking_type,
      },
      customer: {
        id: customer.id,
        name: customer.customer_name,
        email: customer.email,
        phone: displayPhone,
      },
      room_bookings: createdRoomBookings,
    });
  } catch (error) {
    if (bookingTransaction) {
      try {
        await bookingTransaction.rollback();
      } catch {}
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all bookings (listing)
exports.getAllBookings = async (req, res) => {
  try {
    const user = req.user;

    // ? Reject if user is not role_id 2 or 3
    if (![2, 3].includes(user.role_id)) {
      return res.status(403).json({
        message: "You are not authorized to view bookings",
      });
    }

    const whereClause = {
      active: true,
      hotel_id: user.hotel_id, // ? For role 2 & 3, restrict to their hotel only
    };

    const bookings = await Booking.findAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Customer,
          attributes: ["customer_name"],
          required: false,
        },
        {
          model: RoomBooking,
          include: [{ model: RoomType, attributes: ["name"] }],
        },
      ],
    });

    const formattedBookings = bookings.map((b) => ({
      id: b.id,
      booking_date: formatDate(b.createdAt),
      customer_name: b.Customer ? b.Customer.customer_name : "",
      check_in: formatDate(b.check_in),
      check_out: formatDate(b.check_out),
      room: [
        ...new Set(
          b.RoomBookings.map((rb) => (rb.RoomType ? rb.RoomType.name : ""))
        ),
      ].join(", "),
      total_amount: b.total_amount,
      payment_status: b.payment_status,
    }));

    res.status(200).json({ bookings: formattedBookings });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get booking by ID (view)
exports.getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const booking = await Booking.findByPk(id, {
      include: [
        {
          model: Customer,
          attributes: ["id", "customer_name", "phone", "email"],
        },
        {
          model: RoomBooking,
          include: [
            {
              model: Room,
              attributes: ["room_number", "id", "room_type_id"],
              include: [
                {
                  model: RoomType,
                  attributes: ["id", "name"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (user.role_id !== 1 && booking.hotel_id !== user.hotel_id) {
      return res.status(403).json({
        message: "You don't have permission to view this booking",
      });
    }

    // Format customer
    const customer = {
      id: booking.Customer.id,
      name: booking.Customer.customer_name,
      email: booking.Customer.email,
      phone: booking.Customer.phone.startsWith("+91")
        ? booking.Customer.phone.substring(3)
        : booking.Customer.phone,
    };

    // Group room bookings by room_type
    const groupedRoomBookings = {};

    booking.RoomBookings.forEach((rb) => {
      const roomType = rb.Room?.RoomType?.name || "Unknown";

      if (!groupedRoomBookings[roomType]) {
        groupedRoomBookings[roomType] = [];
      }

      groupedRoomBookings[roomType].push({
        room_id: rb.Room?.id || null,
        room_number: rb.Room?.room_number || null,
        adults: rb.adults,
        children: rb.children,
        rate: rb.rate,
      });
    });

    const room_details = Object.keys(groupedRoomBookings).map((roomType) => ({
      room_type: roomType,
      rooms: groupedRoomBookings[roomType],
    }));

    // Format booking
    const booking_info = {
      id: booking.id,
      booking_number: booking.booking_number,
      check_in: toYYYYMMDD(booking.check_in),
      check_out: toYYYYMMDD(booking.check_out),
      total_amount: booking.total_amount,
      booking_status: booking.booking_status,
      payment_status: booking.payment_status,
      booking_source: booking.booking_source,
      booking_type: booking.booking_type,
    };

    res.status(200).json({
      booking: booking_info,
      customer,
      room_details, // This replaces view_room_bookings
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.updateBooking = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { booking_info, customer_info, view_room_bookings } = req.body;
    const user = req.user;

    // Validate input
    if (
      !customer_info ||
      typeof customer_info !== "object" ||
      !customer_info.name ||
      !customer_info.phone ||
      !booking_info ||
      typeof booking_info !== "object" ||
      !booking_info.booking_type ||
      !booking_info.check_in ||
      !booking_info.check_out ||
      !booking_info.booking_source ||
      !view_room_bookings ||
      !Array.isArray(view_room_bookings) ||
      view_room_bookings.length === 0
    ) {
      await transaction.rollback();
      console.log("Invalid booking data:", req.body);
      return res.status(400).json({
        message:
          "Missing or invalid booking data. Please fill all required fields.",
      });
    }

    // Validate each room
    for (const room of view_room_bookings) {
      if (
        !room.room_number ||
        !room.room_type ||
        room.adults === undefined ||
        room.children === undefined ||
        room.rate === undefined
      ) {
        await transaction.rollback();
        return res.status(400).json({
          message:
            "Each room must have room_number, room_type, adults, children, and rate.",
        });
      }
    }

    // Find booking
    const booking = await Booking.findByPk(id, {
      include: [Customer, RoomBooking],
    });
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ message: "Booking not found" });
    }
    if (user.role_id !== 1 && booking.hotel_id !== user.hotel_id) {
      await transaction.rollback();
      return res
        .status(403)
        .json({ message: "You don't have permission to update this booking" });
    }

    // Update booking fields
    await booking.update(
      {
        check_in: booking_info.check_in || booking.check_in,
        check_out: booking_info.check_out || booking.check_out,
        booking_status: booking_info.booking_status || booking.booking_status,
        payment_status: booking_info.payment_status || booking.payment_status,
        total_amount: booking_info.total_amount || booking.total_amount,
        booking_source: booking_info.booking_source || booking.booking_source,
        booking_type: booking_info.booking_type || booking.booking_type,
      },
      { transaction }
    );

    // Update customer if info provided
    if (customer_info) {
      let formattedPhone = customer_info.phone;
      if (!formattedPhone.startsWith("+91")) {
        formattedPhone = `+91${formattedPhone}`;
      }
      await booking.Customer.update(
        {
          customer_name: customer_info.name,
          email: customer_info.email,
          phone: formattedPhone,
        },
        { transaction }
      );
    }

    // Update room bookings (delete old and add new)
    if (Array.isArray(view_room_bookings)) {
      await RoomBooking.destroy({
        where: { booking_id: booking.id },
        transaction,
      });

      for (const room of view_room_bookings) {
        // Find room by room_number and hotel
        const foundRoom = await Room.findOne({
          where: {
            room_number: room.room_number,
            hotel_id: booking.hotel_id,
          },
          include: [{ model: RoomType }],
        });
        if (!foundRoom) {
          await transaction.rollback();
          return res.status(400).json({
            message: `Room with room_number ${room.room_number} does not exist in this hotel.`,
          });
        }
        // RoomType name match check (case-insensitive)
        if (
          !foundRoom.RoomType ||
          foundRoom.RoomType.name.toLowerCase() !== room.room_type.toLowerCase()
        ) {
          console.log("DEBUG ROOM TYPE CHECK:");
          console.log("Room Number:", room.room_number);
          console.log("Frontend room_type:", room.room_type);
          console.log(
            "DB RoomType.name:",
            foundRoom.RoomType ? foundRoom.RoomType.name : null
          );
          await transaction.rollback();
          return res.status(400).json({
            message: `Room type "${room.room_type}" does not match the type for room ${room.room_number}.`,
          });
        }
        await RoomBooking.create(
          {
            booking_id: booking.id,
            room_id: foundRoom.id,
            room_type_id: foundRoom.room_type_id,
            rate: room.rate,
            adults: room.adults || 1,
            children: room.children || 0,
            guest_count: (room.adults || 1) + (room.children || 0),
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    // Fetch updated booking for response
    const updatedBooking = await Booking.findByPk(id, {
      include: [
        {
          model: Customer,
          attributes: ["id", "customer_name", "phone", "email"],
        },
        {
          model: RoomBooking,
          include: [
            {
              model: Room,
              attributes: ["room_number"],
              include: [{ model: RoomType, attributes: ["name"] }],
            },
          ],
        },
      ],
    });

    // Format customer
    const customer = {
      id: updatedBooking.Customer.id,
      name: updatedBooking.Customer.customer_name,
      email: updatedBooking.Customer.email,
      phone: updatedBooking.Customer.phone.startsWith("+91")
        ? updatedBooking.Customer.phone.substring(3)
        : updatedBooking.Customer.phone,
    };

    // Format room_bookings
    const update_room_bookings = updatedBooking.RoomBookings.map((rb) => ({
      id: rb.id,
      room_number: rb.Room ? rb.Room.room_number : null,
      room_type: rb.Room && rb.Room.RoomType ? rb.Room.RoomType.name : null,
      rate: rb.rate,
      adults: rb.adults,
      children: rb.children,
      guest_count: rb.guest_count,
    }));

    // Format booking
    const booking_data = {
      id: updatedBooking.id,
      booking_number: updatedBooking.booking_number,
      check_in: updatedBooking.check_in,
      check_out: updatedBooking.check_out,
      total_amount: updatedBooking.total_amount,
      booking_status: updatedBooking.booking_status,
      payment_status: updatedBooking.payment_status,
      booking_source: updatedBooking.booking_source,
      booking_type: updatedBooking.booking_type,
    };

    res.status(200).json({
      message: "Booking updated successfully",
      booking: booking_data,
      customer,
      update_room_bookings,
    });
  } catch (error) {
    await transaction.rollback();
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a booking by ID
exports.deleteBooking = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const user = req.user;

    const booking = await Booking.findByPk(id);
    if (!booking) {
      await transaction.rollback();
      return res.status(404).json({ message: "Booking not found" });
    }

    if (user.role_id !== 1 && booking.hotel_id !== user.hotel_id) {
      await transaction.rollback();
      return res
        .status(403)
        .json({ message: "You don't have permission to delete this booking" });
    }

    // ? Soft delete booking
    await booking.update({ active: false }, { transaction });

    // ? Soft delete associated RoomBookings
    await RoomBooking.update(
      { active: false },
      {
        where: { booking_id: booking.id },
        transaction,
      }
    );

    // ? Soft delete associated Customer (optional, only if needed)
    if (booking.customer_id) {
      await Customer.update(
        { active: false },
        {
          where: { id: booking.customer_id },
          transaction,
        }
      );
    }

    await transaction.commit();

    return res.status(200).json({ message: "Booking and related data soft deleted successfully" });
  } catch (error) {
    await transaction.rollback();
    console.error("Delete booking error:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
module.exports = exports;
