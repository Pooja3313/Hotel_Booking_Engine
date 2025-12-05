const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const RoomAmenity = sequelize.define(
  "RoomAmenity",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'rooms',
        key: 'id'
      }
    },
    amenity_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'amenities',
        key: 'id'
      }
    },
      active: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        }
   
  },
  {
    tableName: "room_amenities",
    timestamps: true
  }
);

// Relationships are defined in models/index.js

module.exports = RoomAmenity;