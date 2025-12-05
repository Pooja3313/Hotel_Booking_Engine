const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");
const bcrypt = require("bcryptjs");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    first_name: { type: DataTypes.STRING, allowNull: false },
    last_name: { type: DataTypes.STRING, allowNull: false },
    phone: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      set(value) {
        this.setDataValue("phone", value.trim());
      },
    },

    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    role_id: { type: DataTypes.INTEGER, allowNull: false },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // Changed to true to allow null for admins
      validate: {
        hotelIdRequiredForNonAdmins(value) {
          // If role_id is not 1 (admin) and hotel_id is null, throw error
          if (this.role_id !== 1 && (value === null || value === undefined)) {
            throw new Error(
              "Hotel ID is required for Hotel Masters and Managers"
            );
          }
        },
      },
    },
    image: { type: DataTypes.STRING(255), allowNull: true },
    is_premium: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: true,
    },
      active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    }
  },
  {
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
      },
    },
  }
);

// No premium expiry check needed as we only use is_premium flag

// Relationships are defined in models/index.js

module.exports = User;
