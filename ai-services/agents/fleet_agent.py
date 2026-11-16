
def recommend_vehicles(shipment, vehicles):
    """
    Recommend available vehicles for a shipment.

    shipment:
        {
            "totalWeightTons": 2.5,
            "warehouse": "warehouse_id"
        }

    vehicles:
        List of vehicle dictionaries from MongoDB.
    """

    if not isinstance(shipment, dict):
        raise ValueError("Shipment must be an object.")

    if not isinstance(vehicles, list):
        raise ValueError("Vehicles must be a list.")

    try:
        shipment_weight = float(shipment.get("totalWeightTons", 0))
    except (TypeError, ValueError):
        raise ValueError("Invalid shipment weight.")

    if shipment_weight <= 0:
        raise ValueError("Shipment weight must be greater than zero.")

    shipment_warehouse = shipment.get("warehouse")

    recommendations = []

    for vehicle in vehicles:
        if vehicle.get("status") != "Available":
            continue

        try:
            capacity = float(vehicle.get("capacityTons", 0))
            current_load = float(vehicle.get("currentLoadTons", 0))
        except (TypeError, ValueError):
            continue

        remaining_capacity = capacity - current_load

        if remaining_capacity < shipment_weight:
            continue

        vehicle_warehouse = vehicle.get("warehouse")

        # Support both populated warehouse objects and plain IDs.
        if isinstance(vehicle_warehouse, dict):
            vehicle_warehouse = vehicle_warehouse.get("_id")

        if isinstance(shipment_warehouse, dict):
            shipment_warehouse = shipment_warehouse.get("_id")

        if shipment_warehouse and str(vehicle_warehouse) != str(shipment_warehouse):
            continue

        try:
            fuel_cost = float(vehicle.get("fuelCostPerKm", 0))
        except (TypeError, ValueError):
            fuel_cost = 0

        utilization = (shipment_weight / capacity) * 100 if capacity > 0 else 0

        recommendations.append({
            "vehicleId": str(vehicle.get("vehicleId", "")),
            "registrationNumber": vehicle.get("registrationNumber"),
            "vehicleType": vehicle.get("vehicleType"),
            "capacityTons": capacity,
            "currentLoadTons": current_load,
            "remainingCapacityTons": round(remaining_capacity, 2),
            "shipmentWeightTons": shipment_weight,
            "loadUtilizationPercentage": round(utilization, 2),
            "fuelCostPerKm": fuel_cost,
            "driverAssigned": bool(vehicle.get("driver")),
            "status": vehicle.get("status")
        })

    # Prefer the vehicle with the least unused capacity,
    # then the lower fuel cost.
    recommendations.sort(
        key=lambda item: (
            item["remainingCapacityTons"] - shipment_weight,
            item["fuelCostPerKm"]
        )
    )

    return {
        "success": True,
        "totalVehiclesChecked": len(vehicles),
        "suitableVehiclesFound": len(recommendations),
        "recommendations": recommendations
    }
