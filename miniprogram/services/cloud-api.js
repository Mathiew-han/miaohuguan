const { request, requestWithAuth, login: authLogin } = require("./api-client");

function getUserProfile() {
  return requestWithAuth("/users/me");
}

function updateUserProfile(payload) {
  return requestWithAuth("/users/me", {
    method: "PUT",
    data: payload
  });
}

function listPets() {
  return requestWithAuth("/users/me/pets");
}

function createPet(payload) {
  return requestWithAuth("/users/me/pets", {
    method: "POST",
    data: payload
  });
}

function updatePet(petId, payload) {
  return requestWithAuth(`/users/me/pets/${petId}`, {
    method: "PUT",
    data: payload
  });
}

function listAddresses() {
  return requestWithAuth("/users/me/addresses");
}

function createAddress(payload) {
  return requestWithAuth("/users/me/addresses", {
    method: "POST",
    data: payload
  });
}

function listOrders() {
  return request("/orders/list");
}

function listSitters() {
  return request("/sitters/list");
}

function getSitterDetail(sitterId) {
  return request(`/sitters/${sitterId}`);
}

function onboardSitter(payload) {
  return requestWithAuth("/sitters/onboarding", {
    method: "POST",
    data: payload
  });
}

function createOrder(payload) {
  return request("/orders/create", {
    method: "POST",
    data: payload
  });
}

function getDefaultAvatars() {
  return request("/media/avatar-defaults").then((res) => res.defaults || {});
}

module.exports = {
  request,
  authLogin,
  getUserProfile,
  updateUserProfile,
  listPets,
  createPet,
  updatePet,
  listAddresses,
  createAddress,
  listOrders,
  listSitters,
  getSitterDetail,
  onboardSitter,
  createOrder,
  getDefaultAvatars
};
