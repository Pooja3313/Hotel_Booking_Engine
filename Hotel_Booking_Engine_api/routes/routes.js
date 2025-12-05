const express = require("express");
const { profileUpload, roomUpload } = require("../middleware/uploadMiddleware"); // Import upload middleware
const { register,login} = require("../controllers/auth.controller");
const {  getRoleById, GetAllRoles } = require("../controllers/role.controller");
const authMiddleware = require("../middleware/authMiddleware");

const { getUserProfile, updateUserProfile, searchUsers, getAllUsers, addUser, editUser, deleteUser, changePassword} = require("../controllers/user.controller");
const { getUserAddress, updateUserAddress, createUserAddress, deleteUserAddress } = require("../controllers/address.controller");
const {getUserHotels, updateHotel, getAllHotelNames, getHotelById} = require("../controllers/hotel.controller");
const { getCustomFields, createCustomField, updateCustomField, deleteCustomField } = require("../controllers/hotel_Custom_fields");
const { getAllAmenities, createAmenity, updateAmenity, deleteAmenity, getAllAmenityNames } = require("../controllers/amenity.controller");
const { getAllRoomTypes, createRoomType, updateRoomType, deleteRoomType, getAllRoomTypeNames, getRoomTypesWithRates } = require("../controllers/room_type.controller");
const { getAllRooms, getRoomById, createRoom, updateRoom, deleteRoom, getAllRoomNumbers, viewRoomsByRoomTypeName } = require("../controllers/room.controller");
const {  getAllRoomAddOns,getRoomAddOnById,createRoomAddOn,updateRoomAddOn,deleteRoomAddOn} = require("../controllers/room_addon.controller");
const { updateRoomRates, getRoomRates, getRoomRatesCalendar } = require("../controllers/room_rate.controller");
const { checkRoomAvailability, createBooking,getAllBookings, getBookingById,updateBooking,deleteBooking,fetchRoomRatesByName} = require("../controllers/booking.controller");
const { searchCustomer, getAllCustomers, createCustomer, updateCustomer, deleteCustomer } = require("../controllers/customer.controller");


const router = express.Router();
router.post("/register", register);
router.post("/login", login);

router.get("/profile", authMiddleware, getUserProfile);
router.put('/profile/update', authMiddleware, profileUpload.single('image'), updateUserProfile);
router.put("/profile/change-password", authMiddleware, changePassword);
router.get("/address", authMiddleware, getUserAddress);
router.post("/address", authMiddleware, createUserAddress);
router.put("/address/update", authMiddleware, updateUserAddress);
router.delete("/address", authMiddleware, deleteUserAddress);

router.get("/getrolename", getRoleById);
router.get("/getallroles",GetAllRoles );

router.get("/getuserlist", authMiddleware, getAllUsers);
router.post("/adduser", authMiddleware, addUser);
router.put("/edituser/:id", authMiddleware, editUser);
router.delete("/deleteuser/:id", authMiddleware, deleteUser);

// Hotel routes
router.get("/user-hotel", authMiddleware, getUserHotels);
router.get("/hotel/:hotel_id", getHotelById);
// router.post("/", authMiddleware, hotelController.createHotel);
router.put("/:id", authMiddleware, updateHotel);
// router.delete("/:id", authMiddleware, hotelController.deleteHotel);
// getallhotelsname
router.get("/hotels/names", getAllHotelNames);


// Custom fields routes
router.get("/:hotelId/custom-fields", authMiddleware, getCustomFields);
router.post("/:hotelId/custom-fields", authMiddleware, createCustomField);
router.put("/:hotelId/custom-fields/:fieldId", authMiddleware, updateCustomField);
router.delete("/:hotelId/custom-fields/:fieldId", authMiddleware, deleteCustomField);

// Amenities routes
router.get("/amenities", authMiddleware, getAllAmenities);
router.get("/amenities/names", authMiddleware, getAllAmenityNames);
router.post("/amenities", authMiddleware, createAmenity);
router.put("/amenities/:id", authMiddleware, updateAmenity);
router.delete("/amenities/:id", authMiddleware, deleteAmenity);

// Room Types routes
router.get("/room-types", authMiddleware, getAllRoomTypes); // Added auth middleware
router.get("/room-types/names", authMiddleware, getAllRoomTypeNames);
router.get("/room-types/rates", authMiddleware, getRoomTypesWithRates); // New API for room types with base rates
router.post("/room-types", authMiddleware, createRoomType);
router.put("/room-types/:id", authMiddleware, updateRoomType);
router.delete("/room-types/:id", authMiddleware, deleteRoomType);

// Room routes
router.get("/viewroomsbyroomtypename/:room_type_name", authMiddleware, viewRoomsByRoomTypeName);
router.get("/rooms", authMiddleware, getAllRooms);
router.get("/rooms/:id", authMiddleware, getRoomById);
router.post("/rooms", authMiddleware, roomUpload.array('images', 5), createRoom);
router.put("/rooms/:id", authMiddleware, roomUpload.array('images', 5), updateRoom);
router.delete("/rooms/:id", authMiddleware, deleteRoom);
router.get("/room-numbers", authMiddleware, getAllRoomNumbers);

// Room Add-On routes
router.get("/roomaddons", authMiddleware, getAllRoomAddOns);
// router.get("/roomaddons/:id", authMiddleware, getRoomAddOnById);
router.post("/roomaddons", authMiddleware, createRoomAddOn);
router.put("/roomaddons/:id", authMiddleware, updateRoomAddOn);
router.delete("/roomaddons/:id", authMiddleware, deleteRoomAddOn);

// Room Rate routes
router.post("/room-rates", authMiddleware, updateRoomRates);
router.get("/room-rates", authMiddleware, getRoomRates);
router.get("/room-rates/calendar", authMiddleware, getRoomRatesCalendar);

// Booking routes
router.get("/check-room-availability", authMiddleware, checkRoomAvailability);
router.post("/bookings", authMiddleware, createBooking);

router.get("/bookings", authMiddleware, getAllBookings); // Get all bookings (listing)
router.get("/bookings/:id", authMiddleware, getBookingById); // View booking by ID
router.put("/bookings/:id", authMiddleware, updateBooking); // Update booking by ID
router.delete("/bookings/:id", authMiddleware, deleteBooking); // Delete booking by ID
router.get("/fetchRoomRatesByName", authMiddleware,fetchRoomRatesByName);
// router.post("/calculateRoomRateByCriteria", authMiddleware,calculateRoomRateByCriteria);


// Customer routes
router.get("/search-customer", authMiddleware, searchCustomer);
router.get("/customers", authMiddleware, getAllCustomers);
router.post("/customers", authMiddleware, createCustomer);
router.put("/customers/:id", authMiddleware, updateCustomer);
router.delete("/customers/:id", authMiddleware, deleteCustomer);

module.exports = router;
