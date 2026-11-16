
import { useState } from "react";
import {
  PackagePlus,
  MapPin,
  Navigation,
  Plus,
  Trash2,
  Package,
  Weight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api";

const initialProduct = {
  name: "",
  category: "FMCG",
  quantity: 1,
  unit: "kg",
};

export default function PlaceOrder() {
  const navigate = useNavigate();

  const [shopName, setShopName] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const [products, setProducts] = useState([{ ...initialProduct }]);

  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalWeightTons = Number(weightKg) / 1000;

  const updateProduct = (index, field, value) => {
    setProducts((previous) =>
      previous.map((product, i) =>
        i === index ? { ...product, [field]: value } : product
      )
    );
  };

  const addProduct = () => {
    setProducts((previous) => [
      ...previous,
      { ...initialProduct },
    ]);
  };

  const removeProduct = (index) => {
    setProducts((previous) =>
      previous.length === 1
        ? previous
        : previous.filter((_, i) => i !== index)
    );
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLongitude(position.coords.longitude.toString());
        setLatitude(position.coords.latitude.toString());
        setLocationLoading(false);
      },
      (geoError) => {
        setLocationLoading(false);

        setError(
          geoError.code === 1
            ? "Location permission was denied. Enter coordinates manually."
            : "Unable to detect your location. Please enter coordinates manually."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (submitting) return;

    const coordinates = [
      Number(longitude),
      Number(latitude),
    ];

    if (
      !longitude.trim() ||
      !latitude.trim() ||
      !coordinates.every(Number.isFinite) ||
      coordinates[0] < -180 ||
      coordinates[0] > 180 ||
      coordinates[1] < -90 ||
      coordinates[1] > 90
    ) {
      setError("Please provide valid longitude and latitude coordinates.");
      return;
    }

    if (
      products.some(
        (product) =>
          !product.name.trim() ||
          !Number.isFinite(Number(product.quantity)) ||
          Number(product.quantity) <= 0
      )
    ) {
      setError("Please enter valid details for every product.");
      return;
    }

    if (!Number.isFinite(totalWeightTons) || totalWeightTons <= 0) {
      setError("Please enter a valid total shipment weight.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        shopName: shopName.trim(),
        deliveryAddress: {
          village: village.trim(),
          district: district.trim(),
          state: state.trim(),
          country: "India",
        },
        coordinates,
        products: products.map((product) => ({
          name: product.name.trim(),
          category: product.category,
          quantity: Number(product.quantity),
          unit: product.unit,
        })),
        totalWeightTons,
      };

      const response = await API.post("/orders", payload);

      setSuccess(
        `Order ${response.data.order.orderId} created successfully!`
      );

      setTimeout(() => {
        navigate("/my-orders");
      }, 1800);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to place your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0B0C0B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F135]/60";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300";

  return (
    <div className="min-h-full space-y-7 bg-[#0B0C0B] pb-10 text-white">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm text-gray-500">
            <span>Customer</span>
            <span>/</span>
            <span className="text-[#C6F135]">Place Order</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#C6F135]/10 p-3">
              <PackagePlus className="h-6 w-6 text-[#C6F135]" />
            </div>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Place an Order
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Enter your products and delivery details.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/my-orders")}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-4 py-3 text-sm text-gray-300 transition hover:border-[#C6F135]/40 hover:text-[#C6F135]"
        >
          <ArrowLeft className="h-4 w-4" />
          My Orders
        </button>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-[#C6F135]/30 bg-[#C6F135]/10 p-4 text-sm text-[#C6F135]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Shop details */}
        <section className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <Package className="h-5 w-5 text-[#C6F135]" />
            <div>
              <h2 className="font-semibold">Business Information</h2>
              <p className="mt-1 text-xs text-gray-500">
                Your registered account details will identify you.
              </p>
            </div>
          </div>

          <div>
            <label className={labelClass}>Shop / Business Name</label>
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Enter your shop name"
              maxLength={100}
              className={inputClass}
            />
          </div>
        </section>

        {/* Products */}
        <section className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-[#C6F135]" />
              <div>
                <h2 className="font-semibold">Order Products</h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add all products in this shipment.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={addProduct}
              className="flex items-center gap-2 rounded-xl bg-[#C6F135]/10 px-4 py-2.5 text-sm font-semibold text-[#C6F135] transition hover:bg-[#C6F135]/20"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>

          <div className="space-y-4">
            {products.map((product, index) => (
              <div
                key={index}
                className="rounded-xl border border-white/10 bg-[#101110] p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-300">
                    Product {index + 1}
                  </p>

                  {products.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProduct(index)}
                      className="rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Product Name</label>
                    <input
                      required
                      maxLength={100}
                      value={product.name}
                      onChange={(e) =>
                        updateProduct(index, "name", e.target.value)
                      }
                      placeholder="e.g. Rice, Wheat, Fertilizer"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Category</label>
                    <select
                      value={product.category}
                      onChange={(e) =>
                        updateProduct(index, "category", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="FMCG">FMCG</option>
                      <option value="Agriculture">Agriculture</option>
                      <option value="Food Grains">Food Grains</option>
                      <option value="Dairy">Dairy</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Construction">Construction</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Quantity</label>
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={product.quantity}
                      onChange={(e) =>
                        updateProduct(index, "quantity", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Unit</label>
                    <select
                      value={product.unit}
                      onChange={(e) =>
                        updateProduct(index, "unit", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="kg">Kilogram (kg)</option>
                      <option value="ton">Ton</option>
                      <option value="box">Box</option>
                      <option value="carton">Carton</option>
                      <option value="piece">Piece</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Weight */}
        <section className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <Weight className="h-5 w-5 text-[#C6F135]" />
            <div>
              <h2 className="font-semibold">Shipment Weight</h2>
              <p className="mt-1 text-xs text-gray-500">
                Enter the combined weight of all products.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Total Weight (Kilograms)
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 500"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Calculated Weight (Tons)</label>
              <div className="flex min-h-[48px] items-center rounded-xl border border-[#C6F135]/20 bg-[#C6F135]/5 px-4 py-3">
                <span className="text-xl font-bold text-[#C6F135]">
                  {Number.isFinite(totalWeightTons)
                    ? totalWeightTons.toFixed(3)
                    : "0.000"}
                </span>
                <span className="ml-2 text-sm text-gray-500">tons</span>
              </div>
            </div>
          </div>
        </section>

        {/* Delivery address */}
        <section className="rounded-2xl border border-white/10 bg-[#171817] p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <MapPin className="h-5 w-5 text-[#C6F135]" />
            <div>
              <h2 className="font-semibold">Delivery Address</h2>
              <p className="mt-1 text-xs text-gray-500">
                Where should your shipment be delivered?
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Village / Town</label>
              <input
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Enter village"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>District</label>
              <input
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Enter district"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>State</label>
              <input
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Enter state"
                className={inputClass}
              />
            </div>
          </div>

          <div className="my-6 border-t border-white/10" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Delivery Coordinates</h3>
              <p className="mt-1 text-xs text-gray-500">
                Used to find your nearest active warehouse.
              </p>
            </div>

            <button
              type="button"
              onClick={detectLocation}
              disabled={locationLoading}
              className="flex items-center gap-2 rounded-xl bg-[#C6F135]/10 px-4 py-2.5 text-sm font-semibold text-[#C6F135] transition hover:bg-[#C6F135]/20 disabled:opacity-50"
            >
              {locationLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
              {locationLoading ? "Detecting..." : "Detect My Location"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="e.g. 76.59"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="e.g. 30.48"
                className={inputClass}
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Coordinates are sent in longitude, latitude order.
            Location detection requires browser permission and a secure
            context (HTTPS or localhost).
          </p>
        </section>

        {/* Warehouse note */}
        <div className="flex items-start gap-3 rounded-xl border border-[#C6F135]/20 bg-[#C6F135]/5 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#C6F135]" />
          <div>
            <p className="text-sm font-semibold text-[#C6F135]">
              Smart Warehouse Selection
            </p>
            <p className="mt-1 text-xs leading-relaxed text-gray-400">
              RuralRoute AI will automatically find the nearest active
              warehouse for your delivery location.
            </p>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate("/my-orders")}
            className="rounded-xl border border-white/10 px-6 py-3.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting || products.some((p) => !p.name.trim())}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#C6F135] px-8 py-3.5 text-sm font-bold text-[#0B0C0B] transition hover:bg-[#d5ff48] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Placing Order...
              </>
            ) : (
              <>
                <PackagePlus className="h-4 w-4" />
                Place Order
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
