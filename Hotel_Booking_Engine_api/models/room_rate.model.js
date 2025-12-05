const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const RoomRate = sequelize.define(
  "RoomRate",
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
    rate_plan_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    rate_plan: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    date: {
      type: DataTypes.STRING,
      allowNull: false
    },
    base_rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    extra_adult_rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true
    },
    extra_child_rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
     active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    }
  },
  {
    tableName: "room_rates",
    timestamps: true
  }
);

// Relationships are defined in models/index.js

module.exports = RoomRate;
