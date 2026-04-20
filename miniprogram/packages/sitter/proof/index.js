const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../../../utils/role-guard");
const { completeOrderWithProof } = require("../../../services/order-store");

Page({
  data: {
    detail: null,
    accessDenied: false,
    videoTitle: "",
    photos: [],
    note: "18:03 到达，18:09 完成投喂，18:25 结束陪伴并清理猫砂。"
  },
  onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    this.setData({
      detail: getSitterWorkbenchOrderDetail(query.id)
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/packages/sitter/onboarding/index"
    });
  },
  chooseVideo() {
    wx.chooseVideo({
      sourceType: ["album", "camera"],
      maxDuration: 60,
      success: (res) => {
        this.setData({
          videoTitle: res.tempFilePath.split("\\").pop().split("/").pop()
        });
      },
      fail: () => {
        this.setData({
          videoTitle: "service-proof-demo.mp4"
        });
      }
    });
  },
  choosePhotos() {
    wx.chooseMedia({
      count: 3,
      mediaType: ["image"],
      success: (res) => {
        const photos = res.tempFiles.map((item, index) => item.tempFilePath.split("\\").pop().split("/").pop() || `image-${index + 1}.jpg`);
        this.setData({
          photos: photos.slice(0, 3)
        });
      },
      fail: () => {
        this.setData({
          photos: ["feeding.jpg", "water.jpg"]
        });
      }
    });
  },
  onInput(event) {
    this.setData({
      note: event.detail.value
    });
  },
  submitProof() {
    if (!this.data.videoTitle) {
      wx.showToast({
        title: "请先上传视频凭证",
        icon: "none"
      });
      return;
    }

    const proof = {
      videoTitle: this.data.videoTitle,
      videoDuration: "00:45",
      photos: this.data.photos,
      note: this.data.note
    };

    if (this.data.detail && this.data.detail.customerOrderId) {
      completeOrderWithProof(this.data.detail.customerOrderId, proof);
    }

    wx.showToast({
      title: "凭证已提交",
      icon: "success"
    });
    setTimeout(() => {
      if (this.data.detail && this.data.detail.customerOrderId) {
        wx.redirectTo({
          url: `/packages/customer/order-detail/index?id=${this.data.detail.customerOrderId}`
        });
        return;
      }

      wx.switchTab({
        url: "/pages/orders/index"
      });
    }, 400);
  }
});
