function getLocalAssets() {
  return {
    poster: "/assets/posters/home-poster.jpg",
    feedCat: "/assets/buttons/feed-cat.png",
    peripherals: "/assets/buttons/pet-custom-uv-transparent.png",
    sitterDecor: "/assets/decor/sitter-onboarding-cat.png"
  };
}

async function resolveHomeAssetUrls() {
  return getLocalAssets();
}

module.exports = {
  getLocalAssets,
  resolveHomeAssetUrls
};
