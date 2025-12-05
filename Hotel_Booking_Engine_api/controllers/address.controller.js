const CustomerAddress = require("../models/customer_address.model");

// Create a new address
exports.createUserAddress = async (req, res) => {
  try {
    const userId = req.userId; // Extracted from authMiddleware
    const { address_line1, address_line2, city, state, country, postal_code } =
      req.body;

    console.log("Creating Address for User ID:", userId);

    // Check if user already has an address
    const existingAddress = await CustomerAddress.findOne({
      where: { user_id: userId, active:true},
    });

    if (existingAddress) {
      return res
        .status(400)
        .json({
          message: "User already has an address. Use update endpoint instead.",
        });
    }

    // Create the address
    const newAddress = await CustomerAddress.create({
      user_id: userId,
      address_line1,
      address_line2,
      city,
      state,
      country,
      postal_code,
    });

    console.log("Address created successfully");
    res.status(201).json({
      message: "Address created successfully.",
      address: newAddress,
    });
  } catch (error) {
    console.error("Error creating user address:", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};

// Delete user address
exports.deleteUserAddress = async (req, res) => {
  try {
    const userId = req.userId; // Extracted from authMiddleware
    console.log("Deleting Address for User ID:", userId);

    // Check if the user address exists
    const existingAddress = await CustomerAddress.findOne({
      where: { user_id: userId },
    });

    if (!existingAddress) {
      return res
        .status(404)
        .json({ message: "No address found for this user." });
    }

    // Delete the address
    await CustomerAddress.update(
      { active: false },
      { where: { user_id: userId } }
    );

    console.log("Address deleted successfully");
    res.status(200).json({ message: "Address deleted successfully." });
  } catch (error) {
    console.error("Error deleting user address:", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};

exports.getUserAddress = async (req, res) => {
  try {
    const userId = req.userId; // Extracted from authMiddleware
    console.log("Fetching Address for User ID:", userId);

    // Fetching address details
    const address = await CustomerAddress.findOne({
      where: { user_id: userId, active:true},
      attributes: [
        "id",
        "address_line1",
        "address_line2",
        "city",
        "state",
        "country",
        "postal_code",
      ],
    });

    if (!address) {
      return res
        .status(404)
        .json({ message: "No address found for this user." });
    }

    res.status(200).json({ address });
  } catch (error) {
    console.error("Error fetching user address:", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};
exports.updateUserAddress = async (req, res) => {
  try {
    const userId = req.userId; // Extracted from authMiddleware
    const { address_line1, address_line2, city, state, country, postal_code } =
      req.body;

    console.log("Updating Address for User ID:", userId);

    // Check if the user address exists
    const existingAddress = await CustomerAddress.findOne({
      where: { user_id: userId },
    });

    if (existingAddress) {
      // Update existing address
      await CustomerAddress.update(
        {
          address_line1,
          address_line2,
          city,
          state,
          country,
          postal_code,
        },
        { where: { user_id: userId } }
      );

      const updatedAddress = await CustomerAddress.findOne({
        where: { user_id: userId },
      });
      console.log("Address updated successfully");
      res.status(200).json({
        message: "Address updated successfully.",
        address: updatedAddress,
      });
    } else {
      // Create new address if it doesn't exist
      const newAddress = await CustomerAddress.create({
        user_id: userId,
        address_line1,
        address_line2,
        city,
        state,
        country,
        postal_code,
      });

      console.log("Address created successfully");
      res.status(201).json({
        message: "Address created successfully.",
        address: newAddress,
      });
    }
  } catch (error) {
    console.error("Error updating user address:", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};
