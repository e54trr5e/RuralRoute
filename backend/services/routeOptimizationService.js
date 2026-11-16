const OSRM_BASE_URL =
  process.env.OSRM_BASE_URL || "https://router.project-osrm.org";

const fetchOSRM = async (url) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    throw new Error(`OSRM request failed: ${response.status}`);
  }

  const data = await response.json();

  if (data.code !== "Ok") {
    throw new Error(data.message || "OSRM could not calculate the route.");
  }

  return data;
};

// Calculate total travel duration for a route.
const calculateRouteCost = (route, matrix) => {
  let total = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const duration = matrix[route[i]][route[i + 1]];

    if (duration == null) {
      return Infinity;
    }

    total += duration;
  }

  return total;
};

// Nearest-neighbour initial route.
const createInitialRoute = (matrix) => {
  const route = [0];
  const unvisited = new Set(
    Array.from({ length: matrix.length - 1 }, (_, i) => i + 1)
  );

  while (unvisited.size > 0) {
    const current = route[route.length - 1];
    let nearest = null;
    let shortestDuration = Infinity;

    for (const candidate of unvisited) {
      const duration = matrix[current][candidate];

      if (duration != null && duration < shortestDuration) {
        shortestDuration = duration;
        nearest = candidate;
      }
    }

    if (nearest === null) {
      throw new Error("Some delivery locations are not reachable by road.");
    }

    route.push(nearest);
    unvisited.delete(nearest);
  }

  return route;
};

// Improve the initial route using 2-opt.
const improveRoute = (initialRoute, matrix) => {
  let route = [...initialRoute];
  let improved = true;
  let iterations = 0;
  const maxIterations = 100;

  while (improved && iterations < maxIterations) {
    improved = false;
    iterations++;

    for (let i = 1; i < route.length - 1; i++) {
      for (let k = i + 1; k < route.length; k++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, k + 1).reverse(),
          ...route.slice(k + 1),
        ];

        if (
          calculateRouteCost(candidate, matrix) <
          calculateRouteCost(route, matrix)
        ) {
          route = candidate;
          improved = true;
        }
      }
    }
  }

  return route;
};

export const optimizeRoadRoute = async (coordinates) => {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error("Warehouse and at least one delivery stop are required.");
  }

  // Coordinates must be [longitude, latitude].
  for (const coordinate of coordinates) {
    if (
      !Array.isArray(coordinate) ||
      coordinate.length !== 2 ||
      !Number.isFinite(coordinate[0]) ||
      !Number.isFinite(coordinate[1]) ||
      coordinate[0] < -180 ||
      coordinate[0] > 180 ||
      coordinate[1] < -90 ||
      coordinate[1] > 90
    ) {
      throw new Error("Invalid coordinates. Expected [longitude, latitude].");
    }
  }

  const coordinateString = coordinates
    .map(([longitude, latitude]) => `${longitude},${latitude}`)
    .join(";");

  // Get road-network distance and duration matrix.
  const tableUrl =
    `${OSRM_BASE_URL}/table/v1/driving/${coordinateString}` +
    "?annotations=distance,duration";

  const tableData = await fetchOSRM(tableUrl);

  const durationMatrix = tableData.durations;
  const distanceMatrix = tableData.distances;

  if (!durationMatrix || !distanceMatrix) {
    throw new Error("OSRM did not return a valid travel matrix.");
  }

  // Find an efficient stop sequence.
  const initialRoute = createInitialRoute(durationMatrix);
  const optimizedRoute = improveRoute(initialRoute, durationMatrix);

  const optimizedCoordinates = optimizedRoute.map(
    (index) => coordinates[index]
  );

  // Get final road geometry for the optimized sequence.
  const optimizedCoordinateString = optimizedCoordinates
    .map(([longitude, latitude]) => `${longitude},${latitude}`)
    .join(";");

  const routeUrl =
    `${OSRM_BASE_URL}/route/v1/driving/${optimizedCoordinateString}` +
    "?overview=full&geometries=geojson&steps=true";

  const routeData = await fetchOSRM(routeUrl);

  const finalRoute = routeData.routes?.[0];

  if (!finalRoute) {
    throw new Error("OSRM could not generate the final route.");
  }

  const originalDuration = calculateRouteCost(
    initialRoute,
    durationMatrix
  );

  const optimizedDuration = calculateRouteCost(
    optimizedRoute,
    durationMatrix
  );

  return {
    algorithm: "OSRM + Nearest Neighbour + 2-opt",
    optimizedIndexes: optimizedRoute,
    optimizedCoordinates,
    routeGeometry: finalRoute.geometry,
    distanceKm: Number((finalRoute.distance / 1000).toFixed(2)),
    durationMinutes: Math.round(finalRoute.duration / 60),
    originalDurationMinutes: Math.round(originalDuration / 60),
    optimizedDurationMinutes: Math.round(optimizedDuration / 60),
    timeSavedMinutes: Math.max(
      0,
      Math.round((originalDuration - optimizedDuration) / 60)
    ),
  };
};