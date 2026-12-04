const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();

// Middleware
app.use(
  cors({
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "2mb" }));

// MongoDB collection
const galleryCollection = () => mongoose.connection.collection("gallery");

// ObjectId validation
const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id) &&
  String(new mongoose.Types.ObjectId(id)) === id;

// Health check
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
// Base URL: /api/gallery
// =====================================================

// POST: Add new gallery image
app.post("/api/gallery", async (req, res) => {
  try {
    const { id, imageUrl } = req.body;

    if (!id || !id.trim() || !imageUrl || !imageUrl.trim()) {
      return res.status(400).json({
        success: false,
        message: "Gallery ID and image URL are required",
      });
    }

    const galleryId = id.trim();

    // Check duplicate gallery ID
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

// GET: Fetch all gallery images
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

// GET: Fetch one gallery image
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

// PUT: Update gallery image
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

      // Check duplicate ID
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

// DELETE: Delete gallery image from MongoDB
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


// ==========================================
// TESTIMONIAL API
// ==========================================

const testimonialCollection = () =>
  mongoose.connection.collection("testimonial");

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
      { $set: updateData }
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



const doctorCollection = () => mongoose.connection.collection("doctors");

// POST /api/doctor - Create Doctor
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/doctor - Get All Doctors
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/doctor/:id - Get Single Doctor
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// PUT /api/doctor/:id - Update Doctor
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE /api/doctor/:id - Delete Doctor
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
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


module.exports = app;
