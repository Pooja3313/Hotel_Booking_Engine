const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const Room = sequelize.define(
  "Room",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'hotels',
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
    room_number: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    floor_number: {
      type: DataTypes.STRING(50),
      allowNull: true
    },

    status: {
      type: DataTypes.ENUM('available', 'occupied', 'maintenance'),
      allowNull: true,
      defaultValue: 'available'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
      active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    }

  },
  {
    tableName: "rooms",
    timestamps: true
  }
);

// Relationships are defined in models/index.js

module.exports = Room;