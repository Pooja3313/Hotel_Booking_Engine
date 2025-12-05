'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add hotel_name column to Users table
    await queryInterface.addColumn('Users', 'hotel_name', {
      type: Sequelize.STRING(255),
      allowNull: true
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove hotel_name column from Users table
    await queryInterface.removeColumn('Users', 'hotel_name');
  }
};
