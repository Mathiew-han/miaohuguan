Page({
  data: {
    items: [
      {
        key: "phone",
        title: "手机号换绑",
        desc: "微信主登录体系下优先处理手机号换绑。"
      },
      {
        key: "delete",
        title: "注销申请",
        desc: "账户注销应与订单、退款状态联动校验。"
      },
      {
        key: "devices",
        title: "登录设备",
        desc: "查看最近登录记录与异常提醒。"
      }
    ]
  },
  handleSettingTap(event) {
    const key = event.currentTarget.dataset.key;
    if (key === "phone") {
      wx.showModal({
        title: "手机号换绑",
        content: "当前账号绑定手机号可通过客服核验后换绑。",
        confirmText: "联系客服",
        cancelText: "稍后",
        success: (res) => {
          if (res.confirm) {
            wx.showToast({
              title: "请从客服入口联系平台",
              icon: "none"
            });
          }
        }
      });
      return;
    }
    if (key === "delete") {
      wx.showModal({
        title: "注销申请",
        content: "提交注销前需要确认没有进行中的订单、退款和服务凭证。",
        confirmText: "知道了",
        showCancel: false
      });
      return;
    }
    wx.showModal({
      title: "登录设备",
      content: "当前设备为最近登录设备，暂未发现异常登录提醒。",
      confirmText: "知道了",
      showCancel: false
    });
  }
});
