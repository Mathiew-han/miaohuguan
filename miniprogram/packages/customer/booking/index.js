const {
  getSitterDetailViewModel,
  getPetsViewModel,
  getAddressesViewModel
} = require("../../../services/view-models");
const { createPendingPaymentOrder } = require("../../../services/order-store");

Page({
  data: {
    sitter: null,
    pets: [],
    addresses: [],
    selectedPetId: "",
    selectedAddressId: "",
    selectedTime: "",
    notes: "",
    noticeExpanded: false,
    timeGroups: [
      { label: "今天", slots: [{ label: "18:00-19:00", disabled: false }, { label: "19:30-20:30", disabled: false }, { label: "21:00-22:00", disabled: true }] },
      { label: "明天", slots: [{ label: "08:00-09:00", disabled: false }, { label: "10:00-11:00", disabled: false }, { label: "18:00-19:00", disabled: false }] }
    ],
    priceItems: [],
    totalAmount: 88,
    totalText: "¥88"
  },
  onLoad(query) {
    const sitter = getSitterDetailViewModel(query.sitterId || "s1");
    const pets = getPetsViewModel();
    const addresses = getAddressesViewModel();
    const priceItems = [
      { label: "基础服务费", value: 68, valueText: "¥68" },
      { label: "夜间时段加价", value: 20, valueText: "¥20" }
    ];
    this.setData({
      sitter,
      pets,
      addresses,
      selectedPetId: pets[0] ? pets[0].id : "",
      selectedAddressId: addresses.find((item) => item.isDefault)?.id || "",
      selectedTime: "今天 19:30-20:30",
      priceItems,
      totalAmount: 88,
      totalText: "¥88"
    });
  },
  selectPet(event) {
    this.setData({
      selectedPetId: event.currentTarget.dataset.id
    });
  },
  selectAddress(event) {
    this.setData({
      selectedAddressId: event.currentTarget.dataset.id
    });
  },
  selectTime(event) {
    const { group, slot, disabled } = event.currentTarget.dataset;
    if (Number(disabled) === 1) {
      return;
    }
    this.setData({
      selectedTime: `${group} ${slot}`
    });
  },
  onNotesInput(event) {
    this.setData({
      notes: event.detail.value
    });
  },
  toggleNotice() {
    this.setData({
      noticeExpanded: !this.data.noticeExpanded
    });
  },
  submitBooking() {
    const selectedPet = this.data.pets.find((item) => item.id === this.data.selectedPetId);
    const selectedAddress = this.data.addresses.find((item) => item.id === this.data.selectedAddressId);

    if (!selectedPet || !selectedAddress || !this.data.selectedTime) {
      wx.showToast({
        title: "请先补全宠物、地址和时间",
        icon: "none"
      });
      return;
    }

    const order = createPendingPaymentOrder({
      serviceName: "上门喂猫",
      sitterId: this.data.sitter.id,
      sitterName: this.data.sitter.name,
      schedule: this.data.selectedTime,
      addressSummary: selectedAddress.detail,
      amount: this.data.totalAmount,
      petNames: [selectedPet.name],
      notes: this.data.notes.trim() || "未填写额外备注",
      priceBreakdown: this.data.priceItems.map((item) => ({
        label: item.label,
        value: item.value
      }))
    });

    wx.navigateTo({
      url: `/packages/customer/payment-success/index?fromOrder=${order.id}`
    });
  },
  goPetEdit() {
    wx.navigateTo({
      url: "/packages/customer/pet-edit-basic/index"
    });
  }
});
