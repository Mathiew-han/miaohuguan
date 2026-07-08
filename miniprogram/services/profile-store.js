const PROFILE_OVERRIDES_KEY = "catCareProfileOverrides";

function readProfileOverrides() {
  const stored = wx.getStorageSync(PROFILE_OVERRIDES_KEY);
  if (stored && typeof stored === "object") {
    return stored;
  }
  return {};
}

function hasProfileOverrides() {
  const overrides = readProfileOverrides();
  return Object.values(overrides).some((value) => value !== undefined && value !== null && String(value).trim() !== "");
}

function setProfileOverrides(partialOverrides) {
  const current = readProfileOverrides();
  const next = { ...current };

  Object.keys(partialOverrides || {}).forEach((key) => {
    const value = partialOverrides[key];
    if (value === undefined) {
      return;
    }
    if (value === null) {
      delete next[key];
      return;
    }
    next[key] = value;
  });

  wx.setStorageSync(PROFILE_OVERRIDES_KEY, next);
  return next;
}

function clearProfileOverrides() {
  wx.removeStorageSync(PROFILE_OVERRIDES_KEY);
}

module.exports = {
  readProfileOverrides,
  hasProfileOverrides,
  setProfileOverrides,
  clearProfileOverrides
};
