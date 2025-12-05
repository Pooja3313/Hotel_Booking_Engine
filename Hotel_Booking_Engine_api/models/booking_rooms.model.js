const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const RoomBooking = sequelize.define(
  "RoomBooking",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    booking_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'bookings',
        key: 'id'
      }
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'rooms',
        key: 'id'
      }
    },
    room_type_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'room_types',
        key: 'id'
      }
    },
    rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    adults: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    children: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    guest_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
      active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

  },
  {
    tableName: "booking_rooms",
    timestamps: true
  }
);

// Relationships are defined in models/index.js

module.exports = RoomBooking;
