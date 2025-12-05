const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const Booking = sequelize.define(
  "Booking",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    booking_number: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      }
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'hotels',
        key: 'id'
      }
    },
    check_in: {
      type: DataTypes.DATE,
      allowNull: false
    },
    check_out: {
      type: DataTypes.DATE,
      allowNull: false
    },
    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    booking_source: {
      type: DataTypes.ENUM('Booking Engine'),
      allowNull: false,
      defaultValue: 'Booking Engine'
    },
    booking_type: {
      type: DataTypes.ENUM('Confirm Booking', 'Tentative', 'Hold', 'Group Booking'),
      allowNull: false,
      defaultValue: 'Confirm Booking'
    },
    booking_status: {
      type: DataTypes.ENUM('confirmed', 'pending', 'cancelled', 'checked_in', 'checked_out'),
      defaultValue: 'pending',
      allowNull: false
    },
    payment_status: {
      type: DataTypes.ENUM('pending', 'paid', 'refunded'),
      defaultValue: 'pending',
      allowNull: false
    },
     active: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
    
  },
  {
    tableName: "bookings",
    timestamps: true,
    
  }
);

// Relationships are defined in models/index.js

module.exports = Booking;
