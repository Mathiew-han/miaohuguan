const { getSitterListViewModel } = require("../../services/view-models");
const { syncCustomTabBar } = require("../../utils/tab-bar");

Page({
  data: {
    sortKey: "comprehensive",
    search: "",
    sortTabs: [
      { key: "comprehensive", label: "综合排序" },
      { key: "distance", label: "最近距离" },
      { key: "service", label: "服务次数" },
      { key: "rating", label: "评分优先" }
    ],
    topRanked: [],
    sitters: []
  },
  onShow() {
    this.refresh();
    syncCustomTabBar(this, 1);
  },
  refresh() {
    const data = getSitterListViewModel(this.data.sortKey);
    const keyword = this.data.search.trim();
    const filterFn = (item) => {
      if (!keyword) {
        return true;
      }
      return [item.name, item.intro, item.summary, item.tags.join(" ")].join(" ").includes(keyword);
    };
    this.setData({
      topRanked: data.topRanked.filter(filterFn),
      sitters: data.sitters.filter(filterFn)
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
    wx.navigateTo({
      url: `/packages/customer/sitter-detail/index?id=${id}`
    });
  }
});
