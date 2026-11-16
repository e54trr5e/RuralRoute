
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  createConversation,
  getConversations,
  getConversationMessages,
  sendMessage,
  closeConversation,
} from "../controllers/messageController.js";

const router = express.Router();

router.use(protect);

// View conversations
router.get(
  "/",
  authorize("retailer", "driver", "warehouse_manager", "admin"),
  getConversations
);

// Create a conversation
router.post(
  "/",
  authorize("retailer", "driver"),
  createConversation
);

// View messages in a conversation
router.get(
  "/:conversationId",
  authorize("retailer", "driver", "warehouse_manager", "admin"),
  getConversationMessages
);

// Send a message
router.post(
  "/:conversationId",
  authorize("retailer", "driver", "warehouse_manager", "admin"),
  sendMessage
);

// Close conversation
router.patch(
  "/:conversationId/close",
  authorize("admin"),
  closeConversation
);

export default router;
