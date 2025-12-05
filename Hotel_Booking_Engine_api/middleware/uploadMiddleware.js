const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create upload directories if they don't exist
const profileUploadDir = 'uploads/profiles';
const roomUploadDir = 'uploads/rooms';

if (!fs.existsSync(profileUploadDir)) {
    fs.mkdirSync(profileUploadDir, { recursive: true });
}

if (!fs.existsSync(roomUploadDir)) {
    fs.mkdirSync(roomUploadDir, { recursive: true });
}

// Configure storage for profile images
const profileStorage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, profileUploadDir);
    },
    filename: function(req, file, cb) {
        cb(null, `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`);
    }
});

// Configure storage for room images
const roomStorage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, roomUploadDir);
    },
    filename: function(req, file, cb) {
        cb(null, `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`);
    }
});

// Create upload middleware with file size limit
const profileUpload = multer({
    storage: profileStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: function(req, file, cb) {
        // Accept only image files
        const filetypes = /jpeg|jpg|png|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error("Only image files (jpeg, jpg, png, webp) are allowed!"));
    }
});

const roomUpload = multer({
    storage: roomStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: function(req, file, cb) {
        // Accept only image files
        const filetypes = /jpeg|jpg|png|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error("Only image files (jpeg, jpg, png, webp) are allowed!"));
    }
});

// For backward compatibility
const upload = multer({
    storage: profileStorage, // Default to profile storage for backward compatibility
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

module.exports = {
    profileUpload,
    roomUpload,
    upload // For backward compatibility
};