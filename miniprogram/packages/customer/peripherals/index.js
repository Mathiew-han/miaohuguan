const { getPeripheralsViewModel } = require("../../../services/view-models");

Page({
  data: {
    categories: [],
    products: [],
    activeCategory: "",
    currentCategory: null,
    visibleProducts: [],
    selectedProduct: null,
    detailVisible: false,
    hero: {},
    heroImageSrc: "/assets/buttons/pet-peripherals.png"
  },
  onLoad() {
    const viewModel = getPeripheralsViewModel();
    const activeCategory = viewModel.categories[0] && viewModel.categories[0].key;
    this.setData({
      ...viewModel,
      ...this.resolveCategoryState(viewModel.categories, viewModel.products, activeCategory)
    });
  },
  onCategoryTap(event) {
    const activeCategory = event.currentTarget.dataset.key;
    this.setData({
      ...this.resolveCategoryState(this.data.categories, this.data.products, activeCategory),
      detailVisible: false,
      selectedProduct: null
    });
  },
  onProductTap(event) {
    const id = event.currentTarget.dataset.id;
    const selectedProduct = this.data.products.find((item) => item.id === id);
    if (!selectedProduct) {
      return;
    }
    this.openProductDetail(selectedProduct);
  },
  openProductDetail(selectedProduct) {
    this.setData({
      selectedProduct,
      detailVisible: true
    });
  },
  closeProductDetail() {
    this.setData({
      detailVisible: false
    });
  },
  contactSupport() {
    wx.showToast({
      title: "正在唤起客服",
      icon: "none"
    });
  },
  resolveCategoryState(categories, products, activeCategory) {
    const safeCategories = Array.isArray(categories) ? categories : [];
    const safeProducts = Array.isArray(products) ? products : [];
    const fallbackCategory = safeCategories[0] && safeCategories[0].key;
    const nextCategory = activeCategory || fallbackCategory || "";
    return {
      activeCategory: nextCategory,
      currentCategory: safeCategories.find((item) => item.key === nextCategory) || safeCategories[0] || null,
      visibleProducts: safeProducts.filter((item) => item.category === nextCategory)
    };
  },
  noop() {}
});
