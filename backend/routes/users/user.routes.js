import express from "express"
import User from "../../models/User.js"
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