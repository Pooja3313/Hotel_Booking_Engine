const RoomRate = require("../models/room_rate.model");
const RoomType = require("../models/room_type.model");
const Role = require("../models/role.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");

// Update room rates for multiple dates
exports.updateRoomRates = async (req, res) => {
  try {
    const { room_type_id, dates, base_rate, extra_adult_rate, extra_child_rate, rate_plan_id, rate_plan } = req.body;
    const user = req.user; // Get user from auth middleware

    // Validate input
    if (!room_type_id) {
      return res.status(400).json({ message: "Room type ID is required" });
    }

    if (!dates || !Array.isArray(dates) || dates.length === 0) {
      return res.status(400).json({ message: "At least one date must be selected" });
    }

    if (base_rate === undefined || base_rate === null) {
      return res.status(400).json({ message: "Base rate is required" });
    }

    // Get hotel_id from the authenticated user
    const hotel_id = user.hotel_id;

    // For non-admin users, hotel_id is required
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : '';

    if ((roleName === 'hotel master' || roleName === 'manager') && !hotel_id) {
      return res.status(400).json({ message: "You don't have a hotel assigned to your account" });
    }

    // Check if room type exists and belongs to the user's hotel
    const roomType = await RoomType.findByPk(room_type_id);

    if (!roomType) {
      return res.status(404).json({ message: "Room type not found" });
    }

    // For non-admin users, check if the room type belongs to their hotel
    if ((roleName === 'hotel master' || roleName === 'manager') && roomType.hotel_id !== hotel_id) {
      return res.status(403).json({ message: "You don't have permission to update rates for this room type" });
    }

    // Process each date
    const updatedRates = [];
    const newRates = [];
    const errors = [];

    for (const dateStr of dates) {
      try {
        let day, month, year;

        // Detect separator
        if (dateStr.includes('/')) {
          [day, month, year] = dateStr.split('/');
        } else if (dateStr.includes('-')) {
          [day, month, year] = dateStr.split('-');
        } else {
          throw new Error(`Invalid date format: ${dateStr}`);
        }
        
        const formattedDate = `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;

        // Check if a rate already exists for this date, room type, and hotel
        const existingRate = await RoomRate.findOne({
          where: {
            hotel_id: hotel_id,
            active:true,
            room_type_id: room_type_id,
            date: formattedDate

          }
        });

        if (existingRate) {
          // Update existing rate
          await existingRate.update({
            base_rate,
            extra_adult_rate: extra_adult_rate || null,
            extra_child_rate: extra_child_rate || null,
            rate_plan_id: rate_plan_id || null,
            rate_plan: rate_plan || null
          });
          updatedRates.push(formattedDate);
        } else {
          // Create new rate
          await RoomRate.create({
            hotel_id: hotel_id,
            room_type_id: room_type_id,
            date: formattedDate,
            base_rate,
            extra_adult_rate: extra_adult_rate || null,
            extra_child_rate: extra_child_rate || null,
            rate_plan_id: rate_plan_id || null,
            rate_plan: rate_plan || null
          });
          newRates.push(formattedDate);
        }
      } catch (error) {
        console.error(`Error processing date ${dateStr}:`, error);
        errors.push({ date: dateStr, error: error.message });
      }
    }

    // Return response
    res.status(200).json({
      message: "Room rates updated successfully",
      updated: updatedRates.length,
      created: newRates.length,
      updatedDates: updatedRates,
      newDates: newRates,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error("Error updating room rates:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

// Get all room rates (updated base prices)
exports.getRoomRates = async (req, res) => {
  try {
    const user = req.user;
    const hotel_id = user.hotel_id;

    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : '';

    let roomTypeQuery = {
      attributes: ['id', 'name', 'base_rate'],
      where: { status: true}
    };

    if (hotel_id) {
      roomTypeQuery.where.hotel_id = hotel_id;
    } else if (roleName === 'hotel master' || roleName === 'manager') {
      return res.status(200).json({ rates: [], roomTypes: [] });
    }

    const roomTypes = await RoomType.findAll(roomTypeQuery);

    const rateQuery = {
      where: {active:true},
      include: [
        {
          model: RoomType,
          attributes: ['name']
        }
      ],
      order: [
        ['date', 'ASC'],
        ['room_type_id', 'ASC']
      ]
    };

    if (hotel_id) {
      rateQuery.where.hotel_id = hotel_id;
    }

    const customRates = await RoomRate.findAll(rateQuery);

    const roomTypeMap = {};
    roomTypes.forEach(rt => {
      roomTypeMap[rt.id] = {
        id: rt.id,
        name: rt.name,
        base_rate: rt.base_rate
      };
    });

    const formattedRates = customRates.map(rate => ({
      id: rate.id,
      hotel_id: rate.hotel_id,
      room_type_id: rate.room_type_id,
      room_type_name: rate.RoomType ? rate.RoomType.name : roomTypeMap[rate.room_type_id]?.name || 'Unknown',
      date: rate.date,
      base_rate: rate.base_rate,
      extra_adult_rate: rate.extra_adult_rate,
      extra_child_rate: rate.extra_child_rate,
      rate_plan_id: rate.rate_plan_id,
      rate_plan: rate.rate_plan
    }));

    // ? This returns base_rate correctly for each roomType
    const roomTypesWithBaseRate = roomTypes.map(rt => ({
      id: rt.id,
      name: rt.name,
      base_rate: rt.base_rate
    }));

    res.status(200).json({
      rates: formattedRates,
      roomTypes: roomTypesWithBaseRate
    });
  } catch (error) {
    console.error("Error fetching room rates:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


// Get room rates by date range for all room types (for calendar view)
exports.getRoomRatesCalendar = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    const user = req.user; // Get user from auth middleware

    // Validate input
    if (!start_date || !end_date) {
      return res.status(400).json({ message: "Start date and end date are required" });
    }

    // Get hotel_id from the authenticated user
    const hotel_id = user.hotel_id;

    // For non-admin users, hotel_id is required
    const userRole = await Role.findByPk(user.role_id);
    const roleName = userRole ? userRole.role_name.toLowerCase() : '';

    // Get all room types for this hotel
    let roomTypeQuery = {
      attributes: ['id', 'name', 'base_rate'],
      where: { status: true } // Only active room types
    };

    if (hotel_id) {
      roomTypeQuery.where.hotel_id = hotel_id;
    } else if (roleName === 'hotel master' || roleName === 'manager') {
      // Hotel masters and managers without a hotel_id shouldn't see any rates
      return res.status(200).json({ calendar: [] });
    }

    const roomTypes = await RoomType.findAll(roomTypeQuery);

    // Get all dates in the range
    const dates = [];
    const currentDate = new Date(start_date);
    const endDate = new Date(end_date);

    while (currentDate <= endDate) {
      dates.push(currentDate.toISOString().split('T')[0]);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Get all room rates for this hotel and date range
    const rates = await RoomRate.findAll({
      where: {
        hotel_id: hotel_id,
        active: true,
        date: {
          [Op.between]: [start_date, end_date]
        }
      }
    });

    // Create a map for quick lookup of rates
    const rateMap = {};
    rates.forEach(rate => {
      const key = `${rate.room_type_id}_${rate.date}`;
      rateMap[key] = rate;
    });

    // Build calendar data in a format that's easier to use in the frontend
    const calendarByDate = {};

    // Initialize the structure with all dates
    dates.forEach(date => {
      calendarByDate[date] = {
        date,
        roomTypes: {}
      };

      // Add each room type with default or custom rate
      roomTypes.forEach(roomType => {
        const key = `${roomType.id}_${date}`;
        const rate = rateMap[key];

        calendarByDate[date].roomTypes[roomType.id] = {
          room_type_id: roomType.id,
          room_type_name: roomType.name,
          base_rate: rate ? rate.base_rate : roomType.base_rate,
          is_custom_rate: !!rate,
          extra_adult_rate: rate ? rate.extra_adult_rate : null,
          extra_child_rate: rate ? rate.extra_child_rate : null
        };
      });
    });

    // Convert to array format for easier frontend processing
    const calendarArray = Object.values(calendarByDate);

    // Also provide a traditional format grouped by room type
    const calendarByRoomType = roomTypes.map(roomType => {
      const dateRates = dates.map(date => {
        const key = `${roomType.id}_${date}`;
        const rate = rateMap[key];

        return {
          date,
          base_rate: rate ? rate.base_rate : roomType.base_rate,
          is_custom_rate: !!rate,
          extra_adult_rate: rate ? rate.extra_adult_rate : null,
          extra_child_rate: rate ? rate.extra_child_rate : null
        };
      });

      return {
        room_type_id: roomType.id,
        room_type_name: roomType.name,
        default_base_rate: roomType.base_rate,
        dates: dateRates
      };
    });

    res.status(200).json({
      calendarByDate: calendarArray,
      calendarByRoomType: calendarByRoomType,
      roomTypes: roomTypes.map(rt => ({
        id: rt.id,
        name: rt.name,
        base_rate: rt.base_rate
      }))
    });
  } catch (error) {
    console.error("Error fetching room rates calendar:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

module.exports = exports;
