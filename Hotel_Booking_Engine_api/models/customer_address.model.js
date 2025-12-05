const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");
const User = require("./user.model"); // Assuming there's a User model

const CustomerAddress = sequelize.define(
  "CustomerAddress",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    address_line1: { type: DataTypes.STRING, allowNull: false },
    address_line2: { type: DataTypes.STRING, allowNull: true },
    city: { type: DataTypes.STRING, allowNull: false },
    state: { type: DataTypes.STRING, allowNull: false },
    country: { type: DataTypes.STRING, allowNull: false },
    postal_code: { type: DataTypes.STRING, allowNull: false },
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
  { tableName: "customer_addresses", timestamps: false }
);

// Establish relationship
CustomerAddress.belongsTo(User, { foreignKey: "user_id" });

module.exports = CustomerAddress;
