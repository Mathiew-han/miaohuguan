const articles = [
  {
    id: "cat-stress-guide",
    type: "knowledge",
    title: "猫咪应激反应识别指南",
    summary: "整理了常见应激表现、喂养与环境调整建议，适合作为上门服务前的基础阅读。",
    source: "来源：Cornell Feline Health Center 与 International Cat Care 公开资料整理",
    sourceTitle: "Cornell Feline Health Center / International Cat Care",
    sourceLinks: [
      {
        title: "Cornell Feline Health Center：猫咪行为与健康资料",
        url: "https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center"
      },
      {
        title: "International Cat Care：猫咪压力与行为资料",
        url: "https://icatcare.org/advice/"
      }
    ],
    paragraphs: [
      "猫咪的应激通常不会只表现为一种信号。短期离家、陌生人上门、环境气味变化，都可能让猫出现躲藏、食欲下降、过度舔毛、排泄异常或攻击性提高等表现。",
      "预约上门服务前，可以提前记录猫咪的常见藏身位置、进食偏好、猫砂盆位置和不喜欢被触碰的区域。喵护官到家后先完成饮水、食物、猫砂等基础照护，再根据猫咪状态决定是否互动。",
      "如果猫咪持续不进食、频繁呕吐、排尿困难或精神明显异常，应优先联系宠物医院。平台服务备注里也建议写清紧急联系人和常去医院，避免临时沟通成本过高。"
    ],
    tips: ["提前写清藏身位置", "先完成基础照护", "异常状态优先就医"]
  },
  {
    id: "away-feeding-checklist",
    type: "knowledge",
    title: "家庭短期离家喂养 checklist",
    summary: "包含食物、饮水、猫砂、门锁、监控和紧急联系人等准备项。",
    source: "来源：AVMA 与 Ready.gov 宠物照护公开资料整理",
    sourceTitle: "AVMA / Ready.gov",
    sourceLinks: [
      {
        title: "AVMA：宠物主人公开资料",
        url: "https://www.avma.org/resources-tools/pet-owners"
      },
      {
        title: "Ready.gov：宠物应急准备",
        url: "https://www.ready.gov/pets"
      }
    ],
    paragraphs: [
      "短期离家前，建议把食物分量、饮水补给方式、猫砂清理要求和门锁说明拆成明确步骤。不要只写“正常喂”，喵护官需要知道每只猫的具体碗、克数和顺序。",
      "如果家里有监控、智能门锁或需要二次确认的门禁，最好提前测试一次。钥匙、门卡、备用联系人和物业说明也可以写在订单备注里，减少喵护官到达后的等待。",
      "多猫家庭还需要注明是否分碗、是否分房间、哪只猫可能护食。服务结束后，可以要求喵护官反馈饮食、饮水、排泄和现场照片，方便判断猫咪状态是否稳定。"
    ],
    tips: ["食物克数写清楚", "门锁提前测试", "多猫备注分碗规则"]
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getCommunityArticles(type) {
  const items = type ? articles.filter((item) => item.type === type) : articles;
  return clone(items);
}

function getCommunityArticle(id) {
  return clone(articles.find((item) => item.id === id) || articles[0]);
}

module.exports = {
  getCommunityArticles,
  getCommunityArticle
};
