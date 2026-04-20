Component({
  data: {
    selected: 0,
    list: [
      {
        text: "首页",
        pagePath: "/pages/home/index",
        iconPath: "/custom-tab-bar/icons/home.png",
        selectedIconPath: "/custom-tab-bar/icons/home-active.png"
      },
      {
        text: "宠托师",
        pagePath: "/pages/sitters/index",
        iconPath: "/custom-tab-bar/icons/sitter.png",
        selectedIconPath: "/custom-tab-bar/icons/sitter-active.png"
      },
      {
        text: "社区",
        pagePath: "/pages/community/index",
        iconPath: "/custom-tab-bar/icons/community.png",
        selectedIconPath: "/custom-tab-bar/icons/community-active.png"
      },
      {
        text: "我的",
        pagePath: "/pages/profile/index",
        iconPath: "/custom-tab-bar/icons/profile.png",
        selectedIconPath: "/custom-tab-bar/icons/profile-active.png"
      }
    ]
  },
  lifetimes: {
    attached() {
      this.syncByRoute();
    }
  },
  pageLifetimes: {
    show() {
      this.syncByRoute();
    }
  },
  methods: {
    syncByRoute() {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      if (!current || !current.route) {
        return;
      }
      const route = `/${current.route}`;
      const selected = this.data.list.findIndex((item) => item.pagePath === route);
      if (selected >= 0 && selected !== this.data.selected) {
        this.setData({ selected });
      }
    },
    onSwitchTab(event) {
      const { path, index } = event.currentTarget.dataset;
      if (index === this.data.selected) {
        return;
      }
      wx.switchTab({
        url: path
      });
    }
  }
});
