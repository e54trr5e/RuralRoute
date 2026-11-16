
import mongoose from "mongoose";

import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Order from "../models/Order.js";
import Shipment from "../models/Shipment.js";
import Warehouse from "../models/Warehouse.js";

// Check whether a conversation belongs to the current warehouse manager.
const isWarehouseManagerConversation = async (conversation, userId) => {
  if (!conversation.relatedOrder) return false;

  const warehouse = await Warehouse.findOne({
    manager: userId,
  }).select("_id");

  if (!warehouse) return false;

  const order = await Order.findOne({
    _id: conversation.relatedOrder,
    warehouse: warehouse._id,
  }).select("_id");

  return Boolean(order);
};

// Check whether the current user can access a conversation.
const getAccessibleConversation = async (conversationId, user) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    return null;
  }

  const conversation = await Conversation.findById(conversationId);

  if (!conversation) return null;

  // Admin can access every conversation.
  if (user.role === "admin") {
    return conversation;
  }

  // Conversation creator can access their own conversation.
  if (
    ["retailer", "driver"].includes(user.role) &&
    conversation.customer.toString() === user._id.toString()
  ) {
    return conversation;
  }

  // Warehouse managers can access conversations for their warehouse.
  if (user.role === "warehouse_manager") {
    const allowed = await isWarehouseManagerConversation(
      conversation,
      user._id
    );

    if (allowed) return conversation;
  }

  return null;
};

// Create a conversation.
// Retailers and drivers can create conversations.
export const createConversation = async (req, res) => {
  try {
    const { subject, text, relatedOrder } = req.body;

    if (!subject?.trim() || !text?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject and message are required.",
      });
    }

    if (!["retailer", "driver"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You cannot create a conversation.",
      });
    }

    let validRelatedOrder = null;

    if (relatedOrder) {
      if (!mongoose.isValidObjectId(relatedOrder)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID.",
        });
      }

      if (req.user.role === "driver") {
        const assignedShipment = await Shipment.findOne({
          driver: req.user._id,
          orders: relatedOrder,
        }).select("_id");

        if (!assignedShipment) {
          return res.status(403).json({
            success: false,
            message: "You can only create conversations about orders in your assigned shipments.",
          });
        }
      }

      validRelatedOrder = relatedOrder;
    }

    const conversation = await Conversation.create({
      customer: req.user._id,
      subject: subject.trim(),
      relatedOrder: validRelatedOrder,
      lastMessageAt: new Date(),
      lastMessagePreview: text.trim().slice(0, 150),
    });

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text: text.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully.",
      conversation,
      firstMessage: message,
    });
  } catch (error) {
    console.error("Create conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create conversation.",
    });
  }
};

// Get conversations visible to the current user.
export const getConversations = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === "admin") {
      query = {};
    } else if (
      ["retailer", "driver"].includes(req.user.role)
    ) {
      query = {
        customer: req.user._id,
      };
    } else if (req.user.role === "warehouse_manager") {
      const warehouse = await Warehouse.findOne({
        manager: req.user._id,
      }).select("_id");

      if (!warehouse) {
        return res.json({
          success: true,
          conversations: [],
        });
      }

      const orders = await Order.find({
        warehouse: warehouse._id,
      }).select("_id");

      const orderIds = orders.map((order) => order._id);

      query = {
        relatedOrder: {
          $in: orderIds,
        },
      };
    } else {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view conversations.",
      });
    }

    const conversations = await Conversation.find(query)
      .populate("customer", "name email role")
      .populate("relatedOrder", "orderId status")
      .sort({ lastMessageAt: -1 });

    return res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations.",
    });
  }
};

// Get messages for one conversation.
export const getConversationMessages = async (req, res) => {
  try {
    const conversation = await getAccessibleConversation(
      req.params.conversationId,
      req.user
    );

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this conversation.",
      });
    }

    // Mark messages sent by other users as read.
    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    const messages = await Message.find({
      conversation: conversation._id,
    })
      .populate("sender", "name email role")
      .sort({ createdAt: 1 });

    return res.json({
      success: true,
      conversation,
      messages,
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch messages.",
    });
  }
};

// Send a message in an existing conversation.
export const sendMessage = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty.",
      });
    }

    if (text.trim().length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 3000 characters.",
      });
    }

    const conversation = await getAccessibleConversation(
      req.params.conversationId,
      req.user
    );

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to reply to this conversation.",
      });
    }

    if (conversation.status === "closed") {
      return res.status(400).json({
        success: false,
        message: "This conversation is closed.",
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text: text.trim(),
    });

    conversation.lastMessageAt = new Date();
    conversation.lastMessagePreview = text.trim().slice(0, 150);

    await conversation.save();

    await message.populate("sender", "name email role");

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message,
    });
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message.",
    });
  }
};

// Close a conversation. Admin only.
export const closeConversation = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only administrators can close conversations.",
      });
    }

    const conversation = await Conversation.findById(
      req.params.conversationId
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    conversation.status = "closed";
    await conversation.save();

    return res.json({
      success: true,
      message: "Conversation closed successfully.",
      conversation,
    });
  } catch (error) {
    console.error("Close conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to close conversation.",
    });
  }
};
