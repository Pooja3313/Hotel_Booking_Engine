const Customer = require("../models/customer.model");
const Booking = require("../models/booking.model");
const sequelize = require("../DB/Conn");
const { Op } = require("sequelize");

// Get all customers
exports.getAllCustomers = async (req, res) => {
  try {
    const user = req.user;
    const hotel_id = user.hotel_id;

    // Query to get all customers from the same hotel
    const customers = await Customer.findAll({
      where: { hotel_id, active: true },
      attributes: ['id', 'customer_name', 'email', 'phone'],
      order: [['createdAt', 'DESC']]
    });

    // Format phone numbers for display (remove +91)
    const formattedCustomers = customers.map(customer => {
      let displayPhone = customer.phone;
      if (displayPhone.startsWith('+91')) {
        displayPhone = displayPhone.substring(3);
      }

      return {
        id: customer.id,
        customer_name: customer.customer_name,
        email: customer.email,
        phone: displayPhone
      };
    });

    res.status(200).json({ customers: formattedCustomers });
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


// Create a new customer
exports.createCustomer = async (req, res) => {
  try {
    const { customer_name, email, phone } = req.body;
    const user = req.user;
    const hotel_id = user.hotel_id;

    if (!customer_name || !phone) {
      return res.status(400).json({ message: "Customer name and phone are required" });
    }

    let formattedPhone = phone;
    if (!formattedPhone.startsWith('+91')) {
      formattedPhone = `+91${formattedPhone}`;
    }

    const existingCustomer = await Customer.findOne({
      where: { phone: formattedPhone, hotel_id }
    });

    if (existingCustomer) {
      return res.status(400).json({ message: "A customer with this phone number already exists in your hotel" });
    }

    const newCustomer = await Customer.create({
      customer_name,
      email: email || null,
      phone: formattedPhone,
      hotel_id
    });

    let displayPhone = newCustomer.phone;
    if (displayPhone.startsWith('+91')) {
      displayPhone = displayPhone.substring(3);
    }

    res.status(201).json({
      message: "Customer created successfully",
      customer: {
        id: newCustomer.id,
        customer_name: newCustomer.customer_name,
        email: newCustomer.email,
        phone: displayPhone,
        hotel_id: newCustomer.hotel_id
      }
    });
  } catch (error) {
    console.error("Error creating customer:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


// Update a customer
exports.updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { customer_name, email, phone } = req.body;
    const user = req.user;
    const hotel_id = user.hotel_id;

    const customer = await Customer.findOne({ where: { id, hotel_id } });
    if (!customer) {
      return res.status(404).json({ message: "Customer not found or unauthorized" });
    }

    let formattedPhone = phone;
    if (formattedPhone && !formattedPhone.startsWith('+91')) {
      formattedPhone = `+91${formattedPhone}`;
    }

    if (formattedPhone && formattedPhone !== customer.phone) {
      const existingCustomer = await Customer.findOne({
        where: {
          phone: formattedPhone,
          hotel_id,
          id: { [Op.ne]: id }
        }
      });

      if (existingCustomer) {
        return res.status(400).json({ message: "Another customer with this phone number already exists in your hotel" });
      }
    }

    await customer.update({
      customer_name: customer_name || customer.customer_name,
      email: email !== undefined ? email : customer.email,
      phone: formattedPhone || customer.phone
    });

    let displayPhone = customer.phone;
    if (displayPhone.startsWith('+91')) {
      displayPhone = displayPhone.substring(3);
    }

    res.status(200).json({
      message: "Customer updated successfully",
      customer: {
        id: customer.id,
        customer_name: customer.customer_name,
        email: customer.email,
        phone: displayPhone,
        hotel_id: customer.hotel_id
      }
    });
  } catch (error) {
    console.error("Error updating customer:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


// Search for customer by phone number for returning guests
exports.searchCustomer = async (req, res) => {
  try {
    const { phone } = req.query;
    const user = req.user;
    const hotel_id = user.hotel_id;

    console.log("Searching for customer with phone:", phone, "and hotel_id:", hotel_id);

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    // Format phone number (add +91 if not present)
    let searchPhone = phone;
    if (!searchPhone.startsWith('+91')) {
      searchPhone = `+91${searchPhone}`;
    }

    const customer = await Customer.findOne({
      where: {
        phone: searchPhone,
        hotel_id: hotel_id
      },
      attributes: ['id', 'customer_name', 'email', 'phone','hotel_id']
    });

    if (!customer) {
      return res.status(200).json({
        found: false,
        message: "Customer not found in this hotel. This appears to be a new guest."
      });
    }

    // Format phone number for display (remove +91)
    let displayPhone = customer.phone;
    if (displayPhone.startsWith('+91')) {
      displayPhone = displayPhone.substring(3);
    }

    res.status(200).json({
      found: true,
      customer: {
        id: customer.id,
        name: customer.customer_name,
        email: customer.email || "",
        phone: displayPhone
      }
    });
  } catch (error) {
    console.error("Error searching for customer:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


// deleteCustomer
exports.deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const hotel_id = user.hotel_id;

    if (!id) {
      return res.status(400).json({ message: "Customer ID is required" });
    }

    const customer = await Customer.findOne({ where: { id, hotel_id } });

    if (!customer) {
      return res.status(404).json({ message: "Customer not found or unauthorized" });
    }

    await customer.update({ active: false });

    res.status(200).json({ message: "Customer soft deleted successfully" });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


module.exports = exports;
