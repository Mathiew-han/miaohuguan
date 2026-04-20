const { getSitterDetailViewModel } = require("../../../services/view-models");

Page({
  data: {
    detail: null,
    followed: false
  },
  onLoad(query) {
    const detail = getSitterDetailViewModel(query.id);
    this.setData({
      detail: {
        ...detail,
        skillsView: detail.skills.map((item) => ({
          title: item.name,
          priceText: item.priceText,
          badge: item.state,
          description: "服务项目将沿用同一履约和凭证模型。",
          available: item.state === "可预约"
        }))
      },
      followed: false
    });
  },
  toggleFollow() {
    this.setData({
      followed: !this.data.followed
    });
  },
  bookNow() {
    wx.navigateTo({
      url: `/packages/customer/booking/index?sitterId=${this.data.detail.id}`
    });
  },
  onServiceTap(event) {
    const { index } = event.currentTarget.dataset;
    const service = this.data.detail.skills[index];
    if (service.state === "可预约") {
      this.bookNow();
      return;
    }
    wx.navigateTo({
      url: `/packages/common/placeholder/index?title=${encodeURIComponent(service.name)}&desc=${encodeURIComponent("该服务已做展示预留，首期暂不开放下单。")}`
    });
  }
});
