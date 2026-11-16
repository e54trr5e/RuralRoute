
import Warehouse from "../models/Warehouse.js";

const getManagerWarehouse = async (user) => {
  if (!user || user.role !== "warehouse_manager") {
    return null;
  }

  // First check the User document.
  const assignedWarehouseId =
    user.warehouse?._id || user.warehouse || null;

  if (assignedWarehouseId) {
    const assignedWarehouse = await Warehouse.findOne({
      _id: assignedWarehouseId,
      manager: user._id,
      status: "Active",
    }).select("_id");

    if (assignedWarehouse) {
      return assignedWarehouse._id;
    }
  }

  // Fallback: find warehouse using its manager field.
  const warehouse = await Warehouse.findOne({
    manager: user._id,
    status: "Active",
  }).select("_id");

  return warehouse?._id || null;
};

export default getManagerWarehouse;
