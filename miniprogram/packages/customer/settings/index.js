Page({
  data: {
    items: [
      {
        title: "手机号换绑",
        desc: "微信主登录体系下优先处理手机号换绑。"
      },
      {
        title: "注销申请",
        desc: "账户注销应与订单、退款状态联动校验。"
      },
      {
        title: "登录设备",
        desc: "后续可接入最近登录记录与异常提醒。"
      }
    ]
  },
  showTip() {
    wx.showToast({
      title: "当前为静态设计稿",
      icon: "none"
    });
  }
});
