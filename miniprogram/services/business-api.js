const {
  getUserProfile,
  updateUserProfile: updateUserProfileApi,
  listPets,
  createPet: createPetApi,
  updatePet: updatePetApi,
  listAddresses,
  createAddress: createAddressApi,
  listSitters,
  getSitterDetail,
  onboardSitter: onboardSitterApi
} = require("./cloud-api");
const { formatMoney, formatDistance, formatRating } = require("./formatters");
const { resolveAvatar } = require("./avatar-cloud");
const {
  getProfileViewModel,
  getPetsViewModel,
  getAddressesViewModel,
  getSitterListViewModel,
  getSitterDetailViewModel
} = require("./view-models");
const { setProfileOverrides } = require("./profile-store");
const { addAddress: addLocalAddress } = require("./address-store");
const { setSession, getSession, setUserRole, setToken } = require("./session");

function firstChar(value, fallback) {
  return String(value || "").slice(0, 1) || fallback;
}

function normalizeProfile(user) {
  const safeUser = user || {};
  const nickname = safeUser.nickname || safeUser.name || "";
  const phone = safeUser.phone || "";
  return {
    id: safeUser.id || safeUser.userId || "",
    userId: safeUser.userId || safeUser.id || "",
    name: nickname,
    nickname,
    initials: safeUser.initials || firstChar(nickname, "喵"),
    phone,
    intro: safeUser.intro || "",
    personalIntro: safeUser.intro || "",
    avatarUrl: resolveAvatar(safeUser.avatarUrl || "", "user"),
    maskedPhone: phone ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : "",
    city: safeUser.city || "",
    defaultAddress: safeUser.defaultAddress || "",
    favoriteCount: Number(safeUser.favoriteCount || 0)
  };
}

function normalizePet(pet) {
  const safePet = pet || {};
  const name = safePet.name || "";
  return {
    id: safePet.id || "",
    userId: safePet.userId || "",
    name,
    species: safePet.species || safePet.petType || "cat",
    petType: safePet.species || safePet.petType || "cat",
    type: safePet.type || safePet.breed || "猫咪",
    breed: safePet.breed || safePet.type || "",
    age: safePet.age || safePet.ageText || "",
    birthday: safePet.birthday || "",
    weightKg: safePet.weightKg || "",
    gender: safePet.gender || "",
    personality: safePet.personality || safePet.tag || "",
    tag: safePet.tag || (Array.isArray(safePet.tags) ? safePet.tags[0] : "") || "",
    tags: Array.isArray(safePet.tags) ? safePet.tags : [],
    initials: firstChar(name, "猫"),
    photoUrl: safePet.photoUrl || ""
  };
}

function normalizeAddress(address) {
  const safeAddress = address || {};
  const contactName = safeAddress.contactName || "";
  const phone = safeAddress.phone || safeAddress.contactPhone || "";
  const detail = safeAddress.detail || [safeAddress.baseAddress, safeAddress.houseNumber].filter(Boolean).join(" ");
  return {
    id: safeAddress.id || "",
    userId: safeAddress.userId || "",
    title: safeAddress.title || detail || "服务地址",
    contactName,
    phone,
    contactPhone: phone,
    contact: safeAddress.contact || [contactName, phone].filter(Boolean).join(" "),
    baseAddress: safeAddress.baseAddress || detail,
    houseNumber: safeAddress.houseNumber || "",
    detail,
    province: safeAddress.province || "",
    city: safeAddress.city || "",
    district: safeAddress.district || "",
    latitude: safeAddress.latitude,
    longitude: safeAddress.longitude,
    isDefault: Boolean(safeAddress.isDefault)
  };
}

function normalizeSitter(sitter) {
  const safeSitter = sitter || {};
  const name = safeSitter.name || safeSitter.displayName || "";
  const tags = Array.isArray(safeSitter.tags) ? safeSitter.tags : [];
  return {
    ...safeSitter,
    id: safeSitter.id || "",
    userId: safeSitter.userId || "",
    name,
    displayName: name,
    initials: safeSitter.initials || firstChar(name, "喵"),
    avatarUrl: resolveAvatar(safeSitter.avatarUrl || "", "sitter"),
    verified: safeSitter.verified !== false,
    rating: Number(safeSitter.rating || 0),
    distanceKm: Number(safeSitter.distanceKm || 0),
    distanceText: safeSitter.distanceText || formatDistance(Number(safeSitter.distanceKm || 0)),
    ratingText: safeSitter.ratingText || formatRating(Number(safeSitter.rating || 0)),
    serviceCount: Number(safeSitter.serviceCount || 0),
    praiseCount: Number(safeSitter.praiseCount || 0),
    serviceCountText: safeSitter.serviceCountText || `${safeSitter.serviceCount || 0} 次服务`,
    praiseCountText: safeSitter.praiseCountText || `${safeSitter.praiseCount || 0} 条好评`,
    intro: safeSitter.intro || safeSitter.bio || "",
    bio: safeSitter.bio || safeSitter.intro || "",
    summary: safeSitter.summary || safeSitter.locationName || "",
    longitude: Number(safeSitter.longitude || 121.4737),
    latitude: Number(safeSitter.latitude || 31.2304),
    locationName: safeSitter.locationName || "",
    primaryTag: tags[0] || "",
    tags,
    gallery: Array.isArray(safeSitter.gallery) ? safeSitter.gallery : safeSitter.galleryPhotos || [],
    galleryPhotos: Array.isArray(safeSitter.galleryPhotos) ? safeSitter.galleryPhotos : safeSitter.gallery || [],
    diaryEntries: Array.isArray(safeSitter.diaryEntries) ? safeSitter.diaryEntries : [],
    reviews: Array.isArray(safeSitter.reviews) ? safeSitter.reviews : [],
    skills: safeSitter.skills || [
      {
        name: "上门传膳",
        price: 68,
        state: "可预约",
        priceText: formatMoney(68)
      }
    ]
  };
}

function sortSitters(items, sortKey) {
  const list = items.slice();
  if (sortKey === "distance") {
    list.sort((a, b) => Number(a.distanceKm || 0) - Number(b.distanceKm || 0));
  } else if (sortKey === "service") {
    list.sort((a, b) => Number(b.serviceCount || 0) - Number(a.serviceCount || 0));
  } else if (sortKey === "rating") {
    list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  } else {
    list.sort((a, b) => (
      Number(b.praiseCount || 0) + Number(b.serviceCount || 0)
    ) - (
      Number(a.praiseCount || 0) + Number(a.serviceCount || 0)
    ));
  }
  return list;
}

async function fetchProfileViewModel() {
  try {
    const res = await getUserProfile();
    return normalizeProfile(res.user || {});
  } catch (error) {
    return getProfileViewModel();
  }
}

async function saveProfile(payload) {
  try {
    const res = await updateUserProfileApi(payload);
    return normalizeProfile(res.user || {});
  } catch (error) {
    setProfileOverrides(payload);
    return normalizeProfile({
      ...getProfileViewModel(),
      ...payload
    });
  }
}

async function fetchPetsViewModel() {
  try {
    const res = await listPets();
    return (res.items || []).map(normalizePet);
  } catch (error) {
    return getPetsViewModel();
  }
}

async function savePet(payload, petId) {
  if (petId) {
    try {
      const res = await updatePetApi(petId, payload);
      return normalizePet(res.pet || {});
    } catch (error) {
      return normalizePet({ ...payload, id: petId });
    }
  }

  try {
    const res = await createPetApi(payload);
    return normalizePet(res.pet || {});
  } catch (error) {
    return normalizePet({
      ...payload,
      id: `local-pet-${Date.now()}`
    });
  }
}

async function fetchAddressesViewModel() {
  try {
    const res = await listAddresses();
    return (res.items || []).map(normalizeAddress);
  } catch (error) {
    return getAddressesViewModel();
  }
}

async function saveAddress(payload) {
  try {
    const res = await createAddressApi(payload);
    return normalizeAddress(res.address || {});
  } catch (error) {
    return normalizeAddress(addLocalAddress(payload));
  }
}

async function fetchSitterListViewModel(sortKey) {
  try {
    const res = await listSitters();
    const items = sortSitters((res.items || []).map(normalizeSitter), sortKey);
    return {
      topRanked: items.slice(0, 3),
      sitters: items
    };
  } catch (error) {
    return getSitterListViewModel(sortKey);
  }
}

async function fetchSitterDetailViewModel(sitterId) {
  try {
    const res = await getSitterDetail(sitterId);
    return normalizeSitter(res.sitter || {});
  } catch (error) {
    return getSitterDetailViewModel(sitterId);
  }
}

async function submitSitterOnboarding(payload) {
  const res = await onboardSitterApi(payload);
  const profile = res.profile || {};
  if (res.token) {
    setToken(res.token);
  }
  setUserRole(profile.role || "sitter_active");
  setSession({
    ...getSession(),
    loggedIn: true,
    role: profile.role || "sitter_active",
    userId: profile.userId || (getSession() || {}).userId || "",
    userAvatarUrl: profile.avatarUrl || "",
    sitterId: profile.sitterId || (res.sitter && res.sitter.id) || "",
    sitterName: res.sitter && res.sitter.name,
    sitterIntro: res.sitter && res.sitter.intro,
    sitterAvatarUrl: res.sitter && res.sitter.avatarUrl,
    sitterDisplayPhotos: res.sitter && (res.sitter.galleryPhotos || res.sitter.gallery),
    sitterDeposit: res.deposit
  });
  return {
    ...res,
    sitter: normalizeSitter(res.sitter || {})
  };
}

module.exports = {
  normalizeProfile,
  normalizePet,
  normalizeAddress,
  normalizeSitter,
  fetchProfileViewModel,
  saveProfile,
  fetchPetsViewModel,
  savePet,
  fetchAddressesViewModel,
  saveAddress,
  fetchSitterListViewModel,
  fetchSitterDetailViewModel,
  submitSitterOnboarding
};
