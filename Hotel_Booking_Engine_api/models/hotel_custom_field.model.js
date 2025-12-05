const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");


const HotelCustomField = sequelize.define(
  "HotelCustomField",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    hotel_id: { type: DataTypes.INTEGER, allowNull: false },
    field_key: { type: DataTypes.STRING, allowNull: false },
    field_value: { type: DataTypes.STRING, allowNull: false },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
    },
    active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "hotel_custom_fields",
    timestamps: false,

    // ? Add composite unique constraint here
    indexes: [
      {
        name: "unique_hotel_field", // ? custom name
        unique: true,
        fields: ["hotel_id", "field_key"],
      },
    ],
  }
);



module.exports = HotelCustomField;
