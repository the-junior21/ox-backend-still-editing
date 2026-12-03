import express from "express"
import User from "../../models/User.js"
import bcrypt from "bcryptjs";

import authenticateToken from "../../middleware/auth.js"
 const router = express.Router()

// GET /api/users/me
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email number role photo",
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("Get me error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/users/me
router.patch("/me", authenticateToken, async (req, res) => {
  try {
    const { name, email, number } = req.body;

    // Only allow these three fields to be updated
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Invalid name" });
      }
      updates.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "Invalid email" });
      }
      updates.email = email.trim().toLowerCase();
    }

    if (number !== undefined) {
      if (typeof number !== "string" || !number.trim()) {
        return res.status(400).json({ message: "Invalid phone number" });
      }
      updates.number = number.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No information provided to update",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("name email number role");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user,
    });

  } catch (error) {
    console.error("Update profile error:", error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];

      return res.status(409).json({
        message:
          field === "email"
            ? "Email is already in use"
            : "Phone number is already in use",
      });
    }

    return res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/users/change-password
router.patch("/change-password", authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (typeof currentPassword !== "string" ||
        typeof newPassword !== "string") {
      return res.status(400).json({
        message: "Invalid password format",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters",
      });
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    const samePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (samePassword) {
      return res.status(400).json({
        message: "New password must be different",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
    });

  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
});

 router.get("/:id",async(req,res)=>{
    try{
        const user = await User.findById(req.user.id).select("name role number")
        if(!user){
            return res.status(404).json({message:"user not found"})
        }
        res.json(user)
    }catch(err){
        res.status(500).json({message:"server error"})
    }
 })
 router.patch("/pin",authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const  {pin} = req.body;

    if (pin !== null && !/^\d{4}$/.test(pin)) {
      return res.status(400).json({ message: "Invalid PIN format" });
    }
 if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }
    const user = await User.findByIdAndUpdate(
      userId, // set by your authMiddleware
      { pin },
      { new: true }
    );
      if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "PIN saved", pin: user.pin });
  } catch (error) {
    console.log("Error saving PIN:", error);
    res.status(500).json({ message: "Server error" });
  }
});
router.patch("/emergency-contacts",authenticateToken, async (req, res) => {
  try {
    userId = req.user.id
    const  contacts  = req.body;

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    if (!Array.isArray(contacts)) {
      return res.status(400).json({ message: "contacts must be an array" });
    }

    if (contacts.length > 5) {
      return res.status(400).json({ message: "Maximum 5 contacts allowed" });
    }

    // validate each contact has name + phoneNumber
    const isValid = contacts.every((c) => c.name && c.phoneNumber);
    if (!isValid) {
      return res.status(400).json({ message: "Each contact needs a name and phoneNumber" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { emergencyContacts: contacts },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "Emergency contacts saved", emergencyContacts: user.emergencyContacts });
  } catch (error) {
    console.log("Error saving emergency contacts:", error);
    res.status(500).json({ message: "Server error" });
  }
});
router.get("/get/pin",authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("pin");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});
router.get("/get/emergency-contacts",authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("emergencyContacts");

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json(user.emergencyContacts || []);
  } catch (err) {
    console.error("Get emergency contacts error:", err);
    res.status(500).json({ error: "Failed to fetch emergency contacts" });
  }
});



 export default router