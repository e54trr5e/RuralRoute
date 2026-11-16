
const calculateDistanceKm = (coordinates1, coordinates2) => {
  const [lon1, lat1] = coordinates1;
  const [lon2, lat2] = coordinates2;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const earthRadiusKm = 6371;

  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lon2 - lon1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return (
    2 *
    earthRadiusKm *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
};

const priorityWeight = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export const consolidateOrders = ({
  orders,
  maxCapacityTons,
  maxDistanceKm = 15,
}) => {
  if (!Array.isArray(orders) || orders.length === 0) {
    return [];
  }

  if (!maxCapacityTons || maxCapacityTons <= 0) {
    throw new Error("A valid vehicle capacity is required.");
  }

  const sortedOrders = [...orders].sort((a, b) => {
    const priorityDifference =
      priorityWeight[b.priority] - priorityWeight[a.priority];

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    return (
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
    );
  });

  const remainingOrders = [...sortedOrders];
  const groups = [];

  while (remainingOrders.length > 0) {
    const firstOrder = remainingOrders.shift();

    const group = [firstOrder];
    let currentWeight = firstOrder.totalWeightTons;

    const anchorCoordinates = firstOrder.location.coordinates;

    for (let i = 0; i < remainingOrders.length;) {
      const candidate = remainingOrders[i];

      const candidateCoordinates = candidate.location.coordinates;

      const distance = calculateDistanceKm(
        anchorCoordinates,
        candidateCoordinates
      );

      const fitsCapacity =
        currentWeight + candidate.totalWeightTons <= maxCapacityTons;

      if (distance <= maxDistanceKm && fitsCapacity) {
        group.push(candidate);
        currentWeight += candidate.totalWeightTons;
        remainingOrders.splice(i, 1);
      } else {
        i++;
      }
    }

    groups.push({
      groupNumber: groups.length + 1,
      orders: group.map((order) => ({
        id: order._id,
        orderId: order.orderId,
        village: order.deliveryAddress.village,
        priority: order.priority,
        weightTons: order.totalWeightTons,
        coordinates: order.location.coordinates,
      })),
      totalOrders: group.length,
      totalWeightTons: Number(currentWeight.toFixed(3)),
      capacityUtilization: Number(
        ((currentWeight / maxCapacityTons) * 100).toFixed(2)
      ),
    });
  }

  return groups;
};
