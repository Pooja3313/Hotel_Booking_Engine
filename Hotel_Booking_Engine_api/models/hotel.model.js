const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const Hotel = sequelize.define(
  "Hotel",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    Hotel_name: { type: DataTypes.STRING, allowNull: false },
    location: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: false },
    active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
    },
  },
  { tableName: "hotels", timestamps: false }
);



module.exports = Hotel;
