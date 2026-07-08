Component({
  properties: {
    title: {
      type: String,
      value: ""
    },
    compact: {
      type: Boolean,
      value: false,
      observer() {
        this.syncMenuLayout();
      }
    }
  },
  data: {
    navTop: 48,
    navHeight: 32,
    navTotalHeight: 80
  },
  lifetimes: {
    attached() {
      this.syncMenuLayout();
    }
  },
  methods: {
    syncMenuLayout() {
      if (!wx.getMenuButtonBoundingClientRect) {
        return;
      }

      try {
        const menuButton = wx.getMenuButtonBoundingClientRect();
        if (!menuButton || !menuButton.top || !menuButton.height) {
          return;
        }
        const navTop = menuButton.top;
        this.setData({
          navTop,
          navHeight: menuButton.height,
          navTotalHeight: menuButton.bottom || navTop + menuButton.height
        });
      } catch (error) {
        // Keep fallback metrics.
      }
    },
    navigateBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack({ delta: 1 });
        return;
      }
      wx.switchTab({
        url: "/pages/home/index"
      });
    }
  }
});
