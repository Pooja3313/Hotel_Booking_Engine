const { DataTypes } = require("sequelize");
const sequelize = require("../DB/Conn");

const Role = sequelize.define(
    "Role",
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        role_name: { type: DataTypes.STRING, allowNull: false },
   active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
        },
    
    { tableName: "roles", timestamps: true }
);

module.exports = Role;

