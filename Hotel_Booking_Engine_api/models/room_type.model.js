const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const RoomType = sequelize.define("RoomType", {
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
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  base_rate: {
    type: DataTypes.DECIMAL(10, 0),
    allowNull: false
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1
  },
  max_adults: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  max_children: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
 
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'createdAt'
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updatedAt'
  },
   active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    }
}, {
  timestamps: true,            // Enable Sequelize timestamps
  tableName: 'room_types'      // Explicitly match MySQL table
});

// Relationships are defined in models/index.js

module.exports = RoomType;
