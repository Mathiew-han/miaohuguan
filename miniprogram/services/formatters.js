function formatMoney(amount) {
  return `¥${Number(amount).toFixed(0)}`;
}

function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }
  return `${km.toFixed(1)}km`;
}

function formatRating(rating) {
  return Number(rating).toFixed(1);
}

function formatServiceTime(windowText) {
  return windowText.replace(" ", "\n");
}

function maskName(name) {
  if (!name) {
    return "";
  }
  if (name.length === 1) {
    return `${name}*`;
  }
  return `${name[0]}*${name[name.length - 1]}`;
}

function maskPhone(phone) {
  if (!phone || phone.length < 7) {
    return phone || "";
  }
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
}

module.exports = {
  formatMoney,
  formatDistance,
  formatRating,
  formatServiceTime,
  maskName,
  maskPhone
};
