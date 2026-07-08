const { getSitterListViewModel } = require("../../services/view-models");
const { fetchSitterListViewModel } = require("../../services/business-api");
const { resolveAvatar } = require("../../services/avatar-cloud");

Page({
  data: {
    sortKey: "comprehensive",
    search: "",
    sortTabs: [
      { key: "comprehensive", label: "综合", desc: "口碑优先", panelDesc: "综合服务次数、好评和履约表现，适合第一次快速挑选。" },
      { key: "distance", label: "附近", desc: "距离最近", panelDesc: "优先展示离你更近的喵护官，适合临时或当日上门需求。" },
      { key: "service", label: "高频", desc: "服务次数", panelDesc: "优先展示服务履历更丰富的喵护官，适合多日连续委托。" },
      { key: "rating", label: "高分", desc: "评分优先", panelDesc: "优先展示评分更高的喵护官，适合重视稳定口碑的订单。" }
    ],
    topRanked: [],
    rankBoards: [],
    activeRankBoard: {
      key: "comprehensive",
      label: "综合",
      desc: "口碑优先",
      items: []
    },
    navTop: 48,
    navHeight: 32,
    from: "",
    selectedSitterId: "",
    canGoBack: false,
    sitters: []
  },
  onLoad(query = {}) {
    const pages = getCurrentPages();
    this.setData({
      from: query.from || "",
      selectedSitterId: query.selectedSitterId || "",
      canGoBack: pages.length > 1
    });
    this.syncHeaderLayout();
  },
  async onShow() {
    await this.refresh();
    await this.syncCloudAvatars();
  },
  syncHeaderLayout() {
    const fallback = {
      navTop: 48,
      navHeight: 32
    };

    if (!wx.getMenuButtonBoundingClientRect) {
      this.setData(fallback);
      return;
    }

    try {
      const menuButton = wx.getMenuButtonBoundingClientRect();
      if (!menuButton || !menuButton.top || !menuButton.height) {
        this.setData(fallback);
        return;
      }
      this.setData({
        navTop: menuButton.top,
        navHeight: menuButton.height
      });
    } catch (error) {
      this.setData(fallback);
    }
  },
  async refresh() {
    const dataByKey = {};
    await Promise.all(this.data.sortTabs.map(async (tab) => {
      dataByKey[tab.key] = await fetchSitterListViewModel(tab.key).catch(() => getSitterListViewModel(tab.key));
    }));
    const data = dataByKey[this.data.sortKey] || getSitterListViewModel(this.data.sortKey);
    const keyword = this.data.search.trim();
    const filterFn = (item) => {
      if (!keyword) {
        return true;
      }
      return [item.name, item.intro, item.summary, item.tags.join(" ")].join(" ").includes(keyword);
    };
    const withDisplayTags = (item) => {
      const tags = Array.isArray(item.tags) ? item.tags : [];
      return {
        ...item,
        displayTags: tags.slice(0, 3),
        serviceCountCompactText: `已服务${String(item.serviceCountText || "").replace(" 次服务", "次")}`
      };
    };
    const buildRankBoard = (tab) => {
      const boardData = dataByKey[tab.key] || getSitterListViewModel(tab.key);
      return {
        key: tab.key,
        label: tab.label,
        desc: tab.desc,
        items: boardData.topRanked.filter(filterFn).slice(0, 3).map(withDisplayTags)
      };
    };
    const activeSort = this.data.sortTabs.find((item) => item.key === this.data.sortKey) || this.data.sortTabs[0];
    const rankBoards = this.data.sortTabs.map(buildRankBoard);
    this.setData({
      rankBoards,
      activeRankBoard: rankBoards.find((item) => item.key === activeSort.key) || rankBoards[0],
      topRanked: data.topRanked.filter(filterFn).map(withDisplayTags),
      sitters: data.sitters.filter(filterFn).map(withDisplayTags)
    });
  },
  onInput(event) {
    this.setData({
      search: event.detail.value
    });
    this.refresh();
  },
  onSortTap(event) {
    this.setData({
      sortKey: event.currentTarget.dataset.key
    });
    this.refresh();
  },
  openDetail(event) {
    const { id } = event.currentTarget.dataset;
    const params = [`id=${id}`];
    if (this.data.from) {
      params.push(`from=${this.data.from}`);
    }
    if (this.data.selectedSitterId) {
      params.push(`selectedSitterId=${this.data.selectedSitterId}`);
    }
    wx.navigateTo({
      url: `/packages/customer/sitter-detail/index?${params.join("&")}`
    });
  },
  goBack() {
    if (getCurrentPages().length > 1) {
      wx.navigateBack();
      return;
    }
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  async syncCloudAvatars() {
    try {
      const res = await fetchSitterListViewModel(this.data.sortKey);
      const map = {};
      (res.sitters || []).forEach((item) => {
        const key = item._id || item.id;
        if (!key) {
          return;
        }
        map[key] = resolveAvatar(item.avatarUrl || "", "sitter");
      });

      const topRanked = (this.data.topRanked || []).map((item) => ({
        ...item,
        avatarUrl: map[item.id] || resolveAvatar(item.avatarUrl || "", "sitter")
      }));
      const rankBoards = (this.data.rankBoards || []).map((board) => ({
        ...board,
        items: (board.items || []).map((item) => ({
          ...item,
          avatarUrl: map[item.id] || resolveAvatar(item.avatarUrl || "", "sitter")
        }))
      }));
      const activeRankBoard = rankBoards.find((item) => item.key === this.data.sortKey) || rankBoards[0] || this.data.activeRankBoard;
      const sitters = (this.data.sitters || []).map((item) => ({
        ...item,
        avatarUrl: map[item.id] || resolveAvatar(item.avatarUrl || "", "sitter")
      }));

      this.setData({
        rankBoards,
        activeRankBoard,
        topRanked,
        sitters
      });
    } catch (error) {
      // use local fallback avatars
    }
  }
});
