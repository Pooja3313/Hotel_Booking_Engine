'use strict';

// Import models
const Room = require('./room.model');
const RoomImage = require('./room_image.model');
const RoomAmenity = require('./room_amenity.model');
const Amenity = require('./amenity.model');
const Hotel = require('./hotel.model');
const HotelCustomField = require('./hotel_custom_field.model');
const RoomType = require('./room_type.model');
const RoomAddOn = require('./room_addon.model');
const RoomRate = require('./room_rate.model');
const User = require('./user.model');
const Role = require('./role.model');
const Booking = require('./booking.model');
const Customer = require('./customer.model');
const RoomBooking = require('./booking_rooms.model');

// Define relationships after all models are loaded
// This avoids circular dependencies


// Establish relationship
HotelCustomField.belongsTo(Hotel, { foreignKey: "hotel_id" });
Hotel.hasMany(HotelCustomField, { foreignKey: "hotel_id" });

// Room relationships
Room.belongsTo(Hotel, { foreignKey: "hotel_id" });
Room.belongsTo(RoomType, { foreignKey: "room_type_id" });
Room.hasMany(RoomImage, { foreignKey: "room_id" });
Room.hasMany(RoomAmenity, { foreignKey: "room_id" });
Room.hasMany(RoomAddOn, { foreignKey: "room_id" });

// RoomRate relationships
RoomRate.belongsTo(Hotel, { foreignKey: "hotel_id" });
RoomRate.belongsTo(RoomType, { foreignKey: "room_type_id" });

// RoomAmenity relationships
RoomAmenity.belongsTo(Room, { foreignKey: "room_id" });
RoomAmenity.belongsTo(Amenity, { foreignKey: "amenity_id" });

// RoomImage relationships
RoomImage.belongsTo(Room, { foreignKey: "room_id" });

// User relationships
User.belongsTo(Role, { foreignKey: "role_id" });
User.belongsTo(Hotel, { foreignKey: "hotel_id" });

// RoomType relationships
RoomType.belongsTo(Hotel, { foreignKey: "hotel_id" });

// Booking relationships
Booking.belongsTo(Hotel, { foreignKey: "hotel_id" });
Booking.belongsTo(Customer, { foreignKey: "customer_id" });
Booking.hasMany(RoomBooking, { foreignKey: "booking_id" });

// RoomBooking relationships
RoomBooking.belongsTo(Booking, { foreignKey: "booking_id" });
RoomBooking.belongsTo(Room, { foreignKey: "room_id" });
RoomBooking.belongsTo(RoomType, { foreignKey: "room_type_id" });

// Customer relationships
Customer.hasMany(Booking, { foreignKey: "customer_id" });

// Hotel relationships
Hotel.hasMany(Room, { foreignKey: "hotel_id" });
Hotel.hasMany(RoomType, { foreignKey: "hotel_id" });
Hotel.hasMany(User, { foreignKey: "hotel_id" });
Hotel.hasMany(Booking, { foreignKey: "hotel_id" });
Hotel.hasMany(RoomRate, { foreignKey: "hotel_id" });

// Role relationships
Role.hasMany(User, { foreignKey: "role_id" });

// RoomType relationships
RoomType.hasMany(Room, { foreignKey: "room_type_id" });
RoomType.hasMany(RoomRate, { foreignKey: "room_type_id" });

// Amenity relationships
Amenity.hasMany(RoomAmenity, { foreignKey: "amenity_id" });

module.exports = {
  Room,
  RoomImage,
  RoomAmenity,
  Amenity,
  Hotel,
  RoomType,
  RoomAddOn,
  RoomRate,
  User,
  Role,
  Booking,
  Customer,
  RoomBooking
};
Hotel.hasMany(Customer, { foreignKey: "hotel_id" });
Customer.belongsTo(Hotel, { foreignKey: "hotel_id" });



