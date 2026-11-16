
from flask import Flask, jsonify, request
from agents.fleet_agent import recommend_vehicles

app = Flask(__name__)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "RuralRoute AI Service is running",
        "agents": [
            "Fleet Management",
            "Demand Prediction",
            "Delivery Monitoring"
        ]
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "service": "RuralRoute AI"
    })


@app.route("/api/fleet/recommendations", methods=["POST"])
def fleet_recommendations():
    try:
        data = request.get_json(silent=True) or {}

        shipment = data.get("shipment")
        vehicles = data.get("vehicles")

        if not isinstance(shipment, dict):
            return jsonify({
                "success": False,
                "message": "Shipment data is required."
            }), 400

        if not isinstance(vehicles, list):
            return jsonify({
                "success": False,
                "message": "Vehicles must be provided as a list."
            }), 400

        result = recommend_vehicles(shipment, vehicles)

        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception as error:
        app.logger.exception("Fleet Agent failed")

        return jsonify({
            "success": False,
            "message": "Fleet Management Agent failed.",
            "error": str(error)
        }), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=True)
