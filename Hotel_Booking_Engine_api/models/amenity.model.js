const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const Amenity = sequelize.define("Amenity", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  status: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,  
  
  },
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

}, {
  timestamps: false,  // We're handling timestamps manually
  tableName: 'amenities'  // Explicitly set the table name
});

module.exports = Amenity;
