const LOCATION_STORAGE_KEY = "catCareSelectedLocation";
const DEFAULT_LOCATION_NAME = "选择所在位置";
const DEFAULT_AFTERCARE_LOCATION = "选择服务位置";
const DISPLAY_LIMIT = 6;

function trimLocationName(value) {
  return String(value || "").trim();
}

function formatLocationDisplay(name, fallback = DEFAULT_LOCATION_NAME) {
  const text = trimLocationName(name) || fallback;
  if (text.length <= DISPLAY_LIMIT) {
    return text;
  }
  return `${text.slice(0, DISPLAY_LIMIT)}…`;
}

function getSelectedLocation() {
  try {
    return wx.getStorageSync(LOCATION_STORAGE_KEY) || null;
  } catch (error) {
    return null;
  }
}

function setSelectedLocation(payload) {
  const name = trimLocationName(payload && (payload.name || payload.address)) || "当前位置";
  const location = {
    name,
    address: trimLocationName(payload && payload.address),
    latitude: Number(payload && payload.latitude) || 0,
    longitude: Number(payload && payload.longitude) || 0,
    displayName: formatLocationDisplay(name)
  };

  try {
    wx.setStorageSync(LOCATION_STORAGE_KEY, location);
  } catch (error) {
    return location;
  }
  return location;
}

function getLocationDisplay(fallback = DEFAULT_LOCATION_NAME) {
  const location = getSelectedLocation();
  return formatLocationDisplay(location && (location.name || location.address), fallback);
}

module.exports = {
  DEFAULT_LOCATION_NAME,
  DEFAULT_AFTERCARE_LOCATION,
  formatLocationDisplay,
  getSelectedLocation,
  setSelectedLocation,
  getLocationDisplay
};
