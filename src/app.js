const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const app = express();

// ================================
// MIDDLEWARE
// ================================

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:3000",
  "https://ljk-limited.vercel.app",
  "https://ljk-limitedm.vercel.app/",
  process.env.FRONTEND_URL,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

// CORS must be before database middleware and API routes
app.use(cors(corsOptions));

app.use(express.json({ limit: "2mb" }));

// ================================
// MONGODB CONNECTION
// ================================

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("MongoDB Connection Error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ================================
// COLLECTIONS
// ================================

const galleryCollection = () => mongoose.connection.collection("gallery");

const testimonialCollection = () =>
  mongoose.connection.collection("testimonial");

const doctorCollection = () => mongoose.connection.collection("doctors");

const appointmentCollection = () =>
  mongoose.connection.collection("appointments");

// ================================
// OBJECT ID VALIDATION
// ================================

const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id) &&
  String(new mongoose.Types.ObjectId(id)) === id;

// ================================
// HEALTH CHECK
// ================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Japan Dental Care API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    databaseState: mongoose.connection.readyState,
  });
});

// =====================================================
// GALLERY API
// =====================================================

// CREATE GALLERY
app.post("/api/gallery", async (req, res) => {
  try {
    const { id, imageUrl } = req.body;

    if (!id?.trim() || !imageUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Gallery ID and image URL are required",
      });
    }

    const galleryId = id.trim();

    const existingGallery = await galleryCollection().findOne({
      galleryId,
    });

    if (existingGallery) {
      return res.status(409).json({
        success: false,
        message: "This gallery ID already exists",
      });
    }

    const now = new Date();

    const gallery = {
      galleryId,
      imageUrl: imageUrl.trim(),
      createdAt: now,
      updatedAt: now,
    };

    const result = await galleryCollection().insertOne(gallery);

    res.status(201).json({
      success: true,
      message: "Gallery image added successfully",
      data: {
        _id: result.insertedId,
        ...gallery,
      },
    });
  } catch (error) {
    console.error("Add gallery error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add gallery image",
    });
  }
});

// GET ALL GALLERY
app.get("/api/gallery", async (req, res) => {
  try {
    const data = await galleryCollection()
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Get gallery error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch gallery images",
    });
  }
});

// GET SINGLE GALLERY
app.get("/api/gallery/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery ID",
      });
    }

    const data = await galleryCollection().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get single gallery error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch gallery image",
    });
  }
});

// UPDATE GALLERY
app.put("/api/gallery/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { id: galleryId, imageUrl } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery document ID",
      });
    }

    const updateData = {};

    if (galleryId !== undefined) {
      if (typeof galleryId !== "string" || !galleryId.trim()) {
        return res.status(400).json({
          success: false,
          message: "Gallery ID must be a non-empty string",
        });
      }

      updateData.galleryId = galleryId.trim();

      const existingGallery = await galleryCollection().findOne({
        galleryId: galleryId.trim(),
        _id: { $ne: new mongoose.Types.ObjectId(id) },
      });

      if (existingGallery) {
        return res.status(409).json({
          success: false,
          message: "This gallery ID already exists",
        });
      }
    }

    if (imageUrl !== undefined) {
      if (typeof imageUrl !== "string" || !imageUrl.trim()) {
        return res.status(400).json({
          success: false,
          message: "A valid image URL is required",
        });
      }

      updateData.imageUrl = imageUrl.trim();
    }

    if (!Object.keys(updateData).length) {
      return res.status(400).json({
        success: false,
        message: "Provide gallery ID or image URL to update",
      });
    }

    updateData.updatedAt = new Date();

    const result = await galleryCollection().findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(id),
      },
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
      },
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    res.json({
      success: true,
      message: "Gallery image updated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Update gallery error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update gallery image",
    });
  }
});

// DELETE GALLERY
app.delete("/api/gallery/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gallery document ID",
      });
    }

    const result = await galleryCollection().deleteOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (!result.deletedCount) {
      return res.status(404).json({
        success: false,
        message: "Gallery image not found",
      });
    }

    res.json({
      success: true,
      message: "Gallery image deleted successfully",
    });
  } catch (error) {
    console.error("Delete gallery error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete gallery image",
    });
  }
});

// =====================================================
// TESTIMONIAL API
// =====================================================

// CREATE TESTIMONIAL
app.post("/api/testimonial", async (req, res) => {
  try {
    const { name, service, message, imageUrl } = req.body;

    if (!name?.trim() || !service?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, service and message are required.",
      });
    }

    const testimonial = {
      name: name.trim(),
      service: service.trim(),
      message: message.trim(),
      imageUrl: imageUrl?.trim() || "",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await testimonialCollection().insertOne(testimonial);

    res.status(201).json({
      success: true,
      message: "Testimonial added successfully.",
      data: {
        _id: result.insertedId,
        ...testimonial,
      },
    });
  } catch (error) {
    console.error("Add testimonial error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET ALL TESTIMONIALS
app.get("/api/testimonial", async (req, res) => {
  try {
    const testimonials = await testimonialCollection()
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: testimonials.length,
      data: testimonials,
    });
  } catch (error) {
    console.error("Get testimonials error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET SINGLE TESTIMONIAL
app.get("/api/testimonial/:id", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial ID.",
      });
    }

    const testimonial = await testimonialCollection().findOne({
      _id: new mongoose.Types.ObjectId(req.params.id),
    });

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: testimonial,
    });
  } catch (error) {
    console.error("Get single testimonial error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// UPDATE TESTIMONIAL
app.put("/api/testimonial/:id", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial ID.",
      });
    }

    const { name, service, message, imageUrl } = req.body;

    if (!name?.trim() || !service?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, service and message are required.",
      });
    }

    const updateData = {
      name: name.trim(),
      service: service.trim(),
      message: message.trim(),
      imageUrl: imageUrl?.trim() || "",
      updatedAt: new Date(),
    };

    const result = await testimonialCollection().updateOne(
      { _id: new mongoose.Types.ObjectId(req.params.id) },
      { $set: updateData },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Testimonial updated successfully.",
    });
  } catch (error) {
    console.error("Update testimonial error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE TESTIMONIAL
app.delete("/api/testimonial/:id", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial ID.",
      });
    }

    const result = await testimonialCollection().deleteOne({
      _id: new mongoose.Types.ObjectId(req.params.id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Testimonial deleted successfully.",
    });
  } catch (error) {
    console.error("Delete testimonial error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// =====================================================
// DOCTOR API
// =====================================================

// CREATE DOCTOR
app.post("/api/doctor", async (req, res) => {
  try {
    const { imageUrl, position, name, experience } = req.body;

    if (
      !imageUrl?.trim() ||
      !position?.trim() ||
      !name?.trim() ||
      !experience?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const doctor = {
      imageUrl: imageUrl.trim(),
      position: position.trim(),
      name: name.trim(),
      experience: experience.trim(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await doctorCollection().insertOne(doctor);

    res.status(201).json({
      success: true,
      message: "Doctor added successfully.",
      data: {
        _id: result.insertedId,
        ...doctor,
      },
    });
  } catch (error) {
    console.error("Add doctor error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET ALL DOCTORS
app.get("/api/doctor", async (req, res) => {
  try {
    const doctors = await doctorCollection()
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (error) {
    console.error("Get doctors error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET SINGLE DOCTOR
app.get("/api/doctor/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    const doctor = await doctorCollection().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: doctor,
    });
  } catch (error) {
    console.error("Get single doctor error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// UPDATE DOCTOR
app.put("/api/doctor/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { imageUrl, position, name, experience } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    if (
      !imageUrl?.trim() ||
      !position?.trim() ||
      !name?.trim() ||
      !experience?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const result = await doctorCollection().updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      {
        $set: {
          imageUrl: imageUrl.trim(),
          position: position.trim(),
          name: name.trim(),
          experience: experience.trim(),
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Doctor updated successfully.",
    });
  } catch (error) {
    console.error("Update doctor error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE DOCTOR
app.delete("/api/doctor/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    const result = await doctorCollection().deleteOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Doctor deleted successfully.",
    });
  } catch (error) {
    console.error("Delete doctor error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ================================
// APPOINTMENT API
// ================================

// CREATE APPOINTMENT
app.post("/api/appointment", async (req, res) => {
  try {
    const { name, phone, service, doctor, date, time, message } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof date !== "string" ||
      !date.trim() ||
      typeof time !== "string" ||
      !time.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, phone, date and time are required.",
      });
    }

    const appointment = {
      name: name.trim(),
      phone: phone.trim(),
      service: typeof service === "string" ? service.trim() : "",
      doctor: typeof doctor === "string" ? doctor.trim() : "",
      date: date.trim(),
      time: time.trim(),
      message: typeof message === "string" ? message.trim() : "",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await appointmentCollection().insertOne(appointment);

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      data: {
        _id: result.insertedId,
        ...appointment,
      },
    });
  } catch (error) {
    console.error("Create appointment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to book appointment.",
    });
  }
});

// GET ALL APPOINTMENTS
app.get("/api/appointment", async (req, res) => {
  try {
    const appointments = await appointmentCollection()
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (error) {
    console.error("Get appointments error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch appointments.",
    });
  }
});

// DELETE APPOINTMENT
app.delete("/api/appointment/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const result = await appointmentCollection().deleteOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Appointment deleted successfully.",
    });
  } catch (error) {
    console.error("Delete appointment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete appointment.",
    });
  }
});

// ================================
// EXPORT APP
// ================================

module.exports = app;
