const AMAP_WEB_API_KEY = "0b89b9514e86d45692856757076656b9";

function hasAmapKey() {
  return Boolean(AMAP_WEB_API_KEY);
}

function buildAmapStaticMapUrl(options) {
  if (!hasAmapKey()) {
    return "";
  }
  const longitude = Number(options.longitude || 121.4737);
  const latitude = Number(options.latitude || 31.2304);
  const zoom = Number(options.zoom || 15);
  const size = options.size || "750*320";
  const markerLabel = encodeURIComponent(options.markerLabel || "宠托师");
  const location = `${longitude},${latitude}`;
  return `https://restapi.amap.com/v3/staticmap?location=${location}&zoom=${zoom}&size=${size}&markers=mid,0xB89FC9,${markerLabel}:${location}&key=${AMAP_WEB_API_KEY}`;
}

module.exports = {
  hasAmapKey,
  buildAmapStaticMapUrl
};
