const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../common/role-guard");
const { completeOrderWithProof } = require("../../../services/order-store");
const { getSitterOrderDetail, uploadProof: uploadBackendProof } = require("../../../services/orders-api");

function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.round(Number(seconds || 0)));
  const minutes = Math.floor(totalSeconds / 60);
  const remainSeconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainSeconds}`;
}

Page({
  data: {
    detail: null,
    accessDenied: false,
    videoTitle: "",
    videoPath: "",
    videoDuration: "",
    diaryText: "到达后先确认猫咪状态，已完成投喂、换水和猫砂盆清理，服务视频同步记录本次照护过程。"
  },
  async onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    let detail;
    try {
      detail = await getSitterOrderDetail(query.id);
    } catch (error) {
      detail = getSitterWorkbenchOrderDetail(query.id);
    }

    this.setData({
      detail
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/pages/sitter-entry/index"
    });
  },
  chooseVideo() {
    wx.chooseVideo({
      sourceType: ["album", "camera"],
      maxDuration: 60,
      success: (res) => {
        this.setData({
          videoTitle: res.tempFilePath.split("\\").pop().split("/").pop(),
          videoPath: res.tempFilePath,
          videoDuration: formatDuration(res.duration)
        });
      },
      fail: () => {
        wx.showToast({
          title: "未选择视频",
          icon: "none"
        });
      }
    });
  },
  onInput(event) {
    this.setData({
      diaryText: event.detail.value
    });
  },
  async submitProof() {
    const diaryText = String(this.data.diaryText || "").trim();
    if (!diaryText) {
      wx.showToast({
        title: "请填写宠托日记文案",
        icon: "none"
      });
      return;
    }

    if (!this.data.videoTitle) {
      wx.showToast({
        title: "请先上传视频凭证",
        icon: "none"
      });
      return;
    }

    const proof = {
      videoTitle: this.data.videoTitle,
      videoPath: this.data.videoPath,
      videoDuration: this.data.videoDuration || "",
      photos: [],
      diaryText,
      note: diaryText
    };

    if (this.data.detail && this.data.detail.customerOrderId) {
      try {
        await uploadBackendProof(this.data.detail.customerOrderId, proof);
      } catch (error) {
        completeOrderWithProof(this.data.detail.customerOrderId, proof);
      }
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
