const { getOrderDetailViewModel } = require("../../../services/view-models");
const { markOrderReviewed } = require("../../../services/order-store");
const { getOrderDetail, mockPayOrder, submitReview: submitBackendReview } = require("../../../services/orders-api");

const DEFAULT_REVIEW_RATING = 5;

Page({
  data: {
    orderId: "",
    detail: null,
    primaryAction: "查看详情",
    reviewRating: DEFAULT_REVIEW_RATING,
    reviewStars: [
      { value: 1, active: true },
      { value: 2, active: true },
      { value: 3, active: true },
      { value: 4, active: true },
      { value: 5, active: true }
    ],
    reviewContent: ""
  },
  onLoad(query = {}) {
    this.refreshDetail(query.id || "o1001");
  },
  async refreshDetail(id) {
    let detail;
    try {
      detail = await getOrderDetail(id, "customer");
    } catch (error) {
      detail = getOrderDetailViewModel(id);
    }
    this.setData({
      orderId: id,
      detail,
      primaryAction: this.getPrimaryAction(detail.status),
      reviewRating: DEFAULT_REVIEW_RATING,
      reviewStars: this.buildReviewStars(DEFAULT_REVIEW_RATING),
      reviewContent: ""
    });
  },
  buildReviewStars(rating) {
    return [1, 2, 3, 4, 5].map((value) => ({
      value,
      active: value <= Number(rating || DEFAULT_REVIEW_RATING)
    }));
  },
  getPrimaryAction(status) {
    if (status === "待支付") {
      return "立即支付";
    }
    if (status === "待接单") {
      return "提醒查看";
    }
    if (status === "待评价") {
      return "提交评价";
    }
    if (status === "退款中") {
      return "查看退款进度";
    }
    return "联系平台";
  },
  selectReviewRating(event) {
    const rating = Number(event.currentTarget.dataset.value || DEFAULT_REVIEW_RATING);
    this.setData({
      reviewRating: rating,
      reviewStars: this.buildReviewStars(rating)
    });
  },
  onReviewInput(event) {
    this.setData({
      reviewContent: event.detail.value
    });
  },
  handlePrimary() {
    if (this.data.detail && this.data.detail.status === "待支付") {
      this.payOrder();
      return;
    }
    if (this.data.detail && this.data.detail.status === "待评价") {
      this.submitReview();
      return;
    }
    wx.showToast({
      title: "已收到操作",
      icon: "none"
    });
  },
  async payOrder() {
    try {
      wx.showLoading({
        title: "支付中",
        mask: true
      });
      await mockPayOrder(this.data.orderId);
      wx.showToast({
        title: "支付成功",
        icon: "success"
      });
    } catch (error) {
      wx.showToast({
        title: error.message || "支付失败",
        icon: "none"
      });
    } finally {
      wx.hideLoading();
      this.refreshDetail(this.data.orderId);
    }
  },
  async submitReview() {
    const content = String(this.data.reviewContent || "").trim();
    if (!content) {
      wx.showToast({
        title: "请先填写评价内容",
        icon: "none"
      });
      return;
    }

    let updated;
    try {
      updated = await submitBackendReview(this.data.orderId, {
        rating: this.data.reviewRating,
        content
      });
    } catch (error) {
      updated = markOrderReviewed(this.data.orderId, {
        rating: this.data.reviewRating,
        content
      });
    }
    if (!updated) {
      wx.showToast({
        title: "订单不存在",
        icon: "none"
      });
      return;
    }

    wx.showToast({
      title: "评价已提交",
      icon: "success"
    });
    this.refreshDetail(this.data.orderId);
  }
});
