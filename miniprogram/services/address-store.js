const { addresses: seedAddresses } = require("./mock-data");
const { requestWithAuth } = require("./api-client");

const ADDRESS_STORAGE_KEY = "catCareAddresses";

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeAddress(input, fallbackIndex = 0) {
  const source = input || {};
  const contactName = source.contactName || String(source.contact || "").split(" ")[0] || "";
  const phone = source.phone || String(source.contact || "").split(" ").slice(1).join(" ") || "";
  const baseAddress = source.baseAddress || source.locationAddress || source.detail || "";
  const houseNumber = source.houseNumber || "";
  const detail = source.detail || [baseAddress, houseNumber].filter(Boolean).join(" ");
  const title = source.title || source.locationName || baseAddress || `服务地址${fallbackIndex + 1}`;

  return {
    id: source.id || `addr-${Date.now()}-${fallbackIndex}`,
    title,
    contactName,
    phone,
    contactPhone: source.contactPhone || phone,
    contact: source.contact || [contactName, phone].filter(Boolean).join(" "),
    baseAddress,
    houseNumber,
    detail,
    latitude: source.latitude,
    longitude: source.longitude,
    isDefault: Boolean(source.isDefault)
  };
}

function readAddresses() {
  const stored = wx.getStorageSync(ADDRESS_STORAGE_KEY);
  if (Array.isArray(stored)) {
    return clone(stored);
  }

  const initialAddresses = seedAddresses.map((item, index) => normalizeAddress(item, index));
  wx.setStorageSync(ADDRESS_STORAGE_KEY, initialAddresses);
  return clone(initialAddresses);
}

function saveAddresses(addresses) {
  wx.setStorageSync(ADDRESS_STORAGE_KEY, addresses);
}

function addAddress(payload) {
  const addresses = readAddresses();
  const shouldSetDefault = !addresses.length || Boolean(payload && payload.isDefault);
  const nextAddress = normalizeAddress(
    {
      ...payload,
      id: `addr-${Date.now()}`
    },
    addresses.length
  );

  nextAddress.isDefault = shouldSetDefault;
  const nextAddresses = shouldSetDefault
    ? addresses.map((item) => ({ ...item, isDefault: false }))
    : addresses;

  nextAddresses.push(nextAddress);
  saveAddresses(nextAddresses);
  return clone(nextAddress);
}

async function fetchAddresses() {
  try {
    const res = await requestWithAuth("/users/me/addresses");
    const addresses = (res.items || []).map((item, index) => normalizeAddress(item, index));
    saveAddresses(addresses);
    return clone(addresses);
  } catch (error) {
    return readAddresses();
  }
}

async function createAddress(payload) {
  try {
    const res = await requestWithAuth("/users/me/addresses", {
      method: "POST",
      data: {
        ...payload,
        contactPhone: payload.contactPhone || payload.phone,
        detail: payload.detail || [payload.baseAddress, payload.houseNumber].filter(Boolean).join(" ")
      }
    });
    const saved = normalizeAddress(res.address || payload);
    const addresses = readAddresses().filter((item) => item.id !== saved.id);
    if (saved.isDefault) {
      addresses.forEach((item) => {
        item.isDefault = false;
      });
    }
    addresses.push(saved);
    saveAddresses(addresses);
    return clone(saved);
  } catch (error) {
    return addAddress(payload);
  }
}

module.exports = {
  getAddresses: readAddresses,
  fetchAddresses,
  addAddress,
  createAddress
};
