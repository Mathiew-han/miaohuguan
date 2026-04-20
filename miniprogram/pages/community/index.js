const { syncCustomTabBar } = require("../../utils/tab-bar");

Page({
  data: {
    activeTab: "feeds",
    tabs: [
      { key: "feeds", label: "精选动态" },
      { key: "knowledge", label: "知识库" },
      { key: "qa", label: "问答" }
    ],
    feeds: [
      {
        author: "林安然",
        role: "养猫家长",
        title: "第一次预约上门喂猫，如何提前准备？",
        content: "我把喂食顺序、猫砂位置、门锁说明都写进备注，宠托师到家前又确认了一次，整个过程比想象中放心很多。",
        tags: ["上门喂猫", "服务准备", "真实体验"],
        stats: "32 赞 · 8 评论"
      },
      {
        author: "顾听南",
        role: "宠托师",
        title: "胆小型猫咪更适合怎样的上门互动？",
        content: "先确认藏身位置，再把互动节奏放慢。对慢热猫来说，按时完成基础照护比强行亲近更重要。",
        tags: ["猫咪行为", "慢热猫", "照护建议"],
        stats: "56 赞 · 14 评论"
      }
    ],
    knowledge: [
      {
        title: "猫咪应激反应识别指南",
        summary: "整理了常见应激表现、喂养与环境调整建议，适合作为上门服务前的基础阅读。",
        source: "来源：中国农业出版社《猫病学》相关知识整理"
      },
      {
        title: "家庭短期离家喂养 checklist",
        summary: "包含食物、饮水、猫砂、门锁、监控和紧急联系人等准备项。",
        source: "来源：AVMA 宠物护理公开资料整理"
      }
    ],
    questions: [
      {
        title: "双猫家庭需要分开喂食吗？",
        detail: "一只猫护食，另一只进食很慢，预约上门时是否要提前备注分碗和分房间？",
        replies: 12
      },
      {
        title: "上门喂药如何写备注更清楚？",
        detail: "需要把药量、时间和混入罐头的方式都写清楚吗？",
        replies: 7
      }
    ]
  },
  onShow() {
    syncCustomTabBar(this, 2);
  },
  onTabTap(event) {
    this.setData({
      activeTab: event.currentTarget.dataset.key
    });
  },
  onPostQuestion() {
    wx.showToast({
      title: "发布入口已预留",
      icon: "none"
    });
  },
  onOpenSource() {
    wx.showToast({
      title: "正式版可接外部来源页",
      icon: "none"
    });
  }
});
