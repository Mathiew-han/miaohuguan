const {
  getSitterDetailViewModel,
  getSitterListViewModel,
  getPetsViewModel,
  getAddressesViewModel
} = require("../../../services/view-models");
const { createPendingPaymentOrder, getOrders } = require("../../../services/order-store");
const { createOrder: createBackendOrder, SERVICE_NAME } = require("../../../services/orders-api");
const { createAddress, fetchAddresses } = require("../../../services/address-store");
const { getSession } = require("../../../services/session");
const {
  fetchPetsViewModel,
  fetchSitterListViewModel,
  fetchSitterDetailViewModel
} = require("../../../services/business-api");

const BASE_SERVICE_PRICE = 68;
const NIGHT_FEE = 20;
const WARMUP_PRICE = 50;
const DEFAULT_SLOT = "19:00-20:00";
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const TIME_SLOTS = Array.from({ length: 12 }, (_, index) => {
  const startHour = index + 9;
  return `${pad(startHour)}:00-${pad(startHour + 1)}:00`;
});
const SERVICE_EXTRAS = [];
const EMPTY_ADDRESS_FORM = {
  title: "",
  baseAddress: "",
  houseNumber: "",
  contactName: "",
  phone: ""
};
const SELECTED_SITTER_KEY = "catCareSelectedSitterId";

function formatMoney(value) {
  return `¥${Number(value || 0)}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function cloneServiceExtras() {
  return SERVICE_EXTRAS.map((item) => ({
    ...item,
    selected: false,
    priceText: `${formatMoney(item.price)}/次`
  }));
}

function markPetsSelected(pets, selectedPetIds) {
  const selectedSet = new Set(selectedPetIds || []);
  return (pets || []).map((item) => ({
    ...item,
    selected: selectedSet.has(item.id)
  }));
}

function getDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getMonthLabel(date) {
  return `${date.getMonth() + 1}月 ${date.getFullYear()}`;
}

function buildDateLabel(date, index) {
  if (index === 0) {
    return "今天";
  }
  if (index === 1) {
    return "明天";
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function buildTimeMonthGroups() {
  const groups = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  for (let index = 0; index < 24; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
    let group = groups.find((item) => item.key === monthKey);

    if (!group) {
      group = {
        key: monthKey,
        label: getMonthLabel(date),
        cells: []
      };
      for (let blankIndex = 0; blankIndex < date.getDay(); blankIndex += 1) {
        group.cells.push({
          key: `${monthKey}-blank-${blankIndex}`,
          blank: true
        });
      }
      groups.push(group);
    }

    group.cells.push({
      key: getDateKey(date),
      day: date.getDate(),
      weekday: WEEKDAYS[date.getDay()],
      shortLabel: buildDateLabel(date, index),
      priceText: formatMoney(BASE_SERVICE_PRICE),
      disabled: false,
      blank: false
    });
  }

  return groups;
}

function findDateOption(groups, key) {
  for (const group of groups) {
    const found = group.cells.find((item) => !item.blank && item.key === key);
    if (found) {
      return found;
    }
  }
  return null;
}

function getFirstDateOption(groups) {
  for (const group of groups) {
    const found = group.cells.find((item) => !item.blank && !item.disabled);
    if (found) {
      return found;
    }
  }
  return null;
}

function formatSelectedTime(dateOption, slot) {
  if (!dateOption || !slot) {
    return "";
  }
  return `${dateOption.shortLabel} ${slot}`;
}

function isNightTime(selectedTime) {
  const matched = String(selectedTime || "").match(/(\d{2}):/);
  return matched ? Number(matched[1]) >= 19 : false;
}

function calculatePricing(selectedTime, serviceExtras, warmupSelected) {
  const items = [
    { label: "基础服务费", value: BASE_SERVICE_PRICE, valueText: formatMoney(BASE_SERVICE_PRICE) }
  ];

  if (isNightTime(selectedTime)) {
    items.push({ label: "夜间时段加价", value: NIGHT_FEE, valueText: formatMoney(NIGHT_FEE) });
  }

  if (warmupSelected) {
    items.push({ label: "提前上门熟悉", value: WARMUP_PRICE, valueText: formatMoney(WARMUP_PRICE) });
  }

  const totalAmount = items.reduce((sum, item) => sum + Number(item.value || 0), 0);
  return {
    priceItems: items,
    totalAmount,
    totalText: formatMoney(totalAmount)
  };
}

function resolveSelectedAddress(addresses, selectedAddressId) {
  const list = Array.isArray(addresses) ? addresses : [];
  const selected = list.find((item) => item.id === selectedAddressId)
    || list.find((item) => item.isDefault)
    || list[0]
    || null;

  return {
    selectedAddress: selected,
    selectedAddressId: selected ? selected.id : "",
    hasAddresses: list.length > 0
  };
}

function buildSitterOptionsFromViewModel(viewModel) {
  const busySitterIds = new Set(
    getOrders()
      .filter((item) => item.statusCode === "ACCEPTED" || item.status === "待服务")
      .map((item) => item.sitterId)
      .filter(Boolean)
  );

  return (viewModel || getSitterListViewModel("comprehensive")).sitters.map((item) => {
    const taskBusy = busySitterIds.has(item.id);
    return {
      ...item,
      taskBusy,
      statusText: taskBusy ? "任务中" : "可预约"
    };
  });
}

function buildSitterOptions() {
  return buildSitterOptionsFromViewModel(getSitterListViewModel("comprehensive"));
}

Page({
  data: {
    sitter: null,
    sitterOptions: [],
    selectedSitterId: "",
    sitterGenderOptions: ["不限", "男生", "女生"],
    sitterGenderPreference: "不限",
    pets: [],
    addresses: [],
    selectedAddress: null,
    hasAddresses: false,
    addressPickerVisible: false,
    addressFormVisible: false,
    addressForm: { ...EMPTY_ADDRESS_FORM },
    selectedPetIds: [],
    displayPets: [],
    selectedAddressId: "",
    selectedTime: "",
    notes: "",
    petListExpanded: false,
    agreementAccepted: false,
    serviceExtras: [],
    serviceImageSrc: "/assets/buttons/feed-cat.png",
    warmupSelected: false,
    warmupPriceText: `${formatMoney(WARMUP_PRICE)}`,
    baseServicePriceText: `${formatMoney(BASE_SERVICE_PRICE)}`,
    timeMonthGroups: [],
    weekdays: WEEKDAYS,
    timeSlots: TIME_SLOTS,
    timeSheetVisible: false,
    timeSheetStep: "date",
    selectedDateKey: "",
    selectedSlot: DEFAULT_SLOT,
    priceItems: [],
    totalAmount: 0,
    totalText: formatMoney(0)
  },
  async onLoad(query = {}) {
    const [pets, addresses, sitterListData] = await Promise.all([
      fetchPetsViewModel().catch(() => getPetsViewModel()),
      fetchAddresses().catch(() => getAddressesViewModel()),
      fetchSitterListViewModel("comprehensive").catch(() => getSitterListViewModel("comprehensive"))
    ]);
    const addressState = resolveSelectedAddress(addresses, "");
    const sitterOptions = buildSitterOptionsFromViewModel(sitterListData);
    const requestedSitterId = query.sitterId || "s1";
    const selectedSitterOption = sitterOptions.find((item) => item.id === requestedSitterId && !item.taskBusy)
      || sitterOptions.find((item) => !item.taskBusy)
      || sitterOptions[0];
    const sitter = await fetchSitterDetailViewModel(selectedSitterOption ? selectedSitterOption.id : requestedSitterId)
      .catch(() => getSitterDetailViewModel(selectedSitterOption ? selectedSitterOption.id : requestedSitterId));
    const timeMonthGroups = buildTimeMonthGroups();
    const selectedDate = getFirstDateOption(timeMonthGroups);
    const selectedDateKey = selectedDate ? selectedDate.key : "";
    const selectedSlot = DEFAULT_SLOT;
    const selectedTime = formatSelectedTime(selectedDate, selectedSlot);
    const serviceExtras = cloneServiceExtras();
    const pricing = calculatePricing(selectedTime, serviceExtras, false);

    this.setData({
      sitter,
      sitterOptions,
      selectedSitterId: sitter.id,
      pets,
      displayPets: markPetsSelected(pets, pets[0] ? [pets[0].id] : []),
      addresses,
      ...addressState,
      selectedPetIds: pets[0] ? [pets[0].id] : [],
      selectedTime,
      serviceExtras,
      timeMonthGroups,
      selectedDateKey,
      selectedSlot,
      ...pricing
    });
  },
  onShow() {
    if (!this.data.sitter) {
      return;
    }
    const selectedSitterId = wx.getStorageSync(SELECTED_SITTER_KEY);
    if (selectedSitterId) {
      wx.removeStorageSync(SELECTED_SITTER_KEY);
      this.applySitterSelection(selectedSitterId);
    }
    this.refreshAddresses(this.data.selectedAddressId);
  },
  async refreshAddresses(selectedAddressId) {
    const addresses = await fetchAddresses().catch(() => getAddressesViewModel());
    this.setData({
      addresses,
      ...resolveSelectedAddress(addresses, selectedAddressId || this.data.selectedAddressId)
    });
  },
  updatePricing(nextData) {
    const selectedTime = Object.prototype.hasOwnProperty.call(nextData, "selectedTime")
      ? nextData.selectedTime
      : this.data.selectedTime;
    const serviceExtras = nextData.serviceExtras || this.data.serviceExtras;
    const warmupSelected = Object.prototype.hasOwnProperty.call(nextData, "warmupSelected")
      ? nextData.warmupSelected
      : this.data.warmupSelected;

    this.setData({
      ...nextData,
      ...calculatePricing(selectedTime, serviceExtras, warmupSelected)
    });
  },
  selectPet(event) {
    const id = event.currentTarget.dataset.id;
    const selectedPetIds = this.data.selectedPetIds.includes(id)
      ? this.data.selectedPetIds.filter((item) => item !== id)
      : [...this.data.selectedPetIds, id];

    this.setData({
      selectedPetIds,
      displayPets: markPetsSelected(this.data.pets, selectedPetIds)
    });
  },
  onAddressAction() {
    const addresses = this.data.addresses || [];
    if (!addresses.length) {
      this.createAddress();
      return;
    }

    this.setData({
      addressPickerVisible: true
    });
  },
  closeAddressPicker() {
    this.setData({
      addressPickerVisible: false
    });
  },
  selectAddress(event) {
    const id = event.currentTarget.dataset.id;
    if (!id) {
      return;
    }
    this.setData({
      addressPickerVisible: false,
      ...resolveSelectedAddress(this.data.addresses, id)
    });
  },
  createAddress() {
    this.setData({
      addressPickerVisible: false,
      addressFormVisible: true,
      addressForm: { ...EMPTY_ADDRESS_FORM }
    });
  },
  closeAddressForm() {
    this.setData({
      addressFormVisible: false
    });
  },
  noop() {},
  onAddressFormInput(event) {
    const field = event.currentTarget.dataset.field;
    if (!field) {
      return;
    }
    this.setData({
      [`addressForm.${field}`]: event.detail.value
    });
  },
  chooseLocationForAddressForm() {
    if (!wx.chooseLocation) {
      wx.showToast({
        title: "当前环境暂不支持地图选点",
        icon: "none"
      });
      return;
    }

    wx.chooseLocation({
      success: (res) => {
        this.setData({
          "addressForm.title": res.name || this.data.addressForm.title,
          "addressForm.baseAddress": res.address || res.name || this.data.addressForm.baseAddress
        });
      }
    });
  },
  async saveAddressFromForm() {
    const form = this.data.addressForm || {};
    const baseAddress = String(form.baseAddress || "").trim();
    const houseNumber = String(form.houseNumber || "").trim();
    const contactName = String(form.contactName || "").trim();
    const phone = String(form.phone || "").trim();

    if (!baseAddress || !houseNumber || !contactName || !phone) {
      wx.showToast({
        title: "请补全地址、门牌号、联系人和电话",
        icon: "none"
      });
      return;
    }

    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({
        title: "请输入 11 位手机号",
        icon: "none"
      });
      return;
    }

    const nextAddress = await createAddress({
      title: String(form.title || "").trim() || baseAddress,
      baseAddress,
      houseNumber,
      contactName,
      phone,
      contactPhone: phone,
      detail: `${baseAddress} ${houseNumber}`,
      contact: `${contactName} ${phone}`
    });
    const addresses = await fetchAddresses().catch(() => getAddressesViewModel());

    this.setData({
      addressFormVisible: false,
      addressForm: { ...EMPTY_ADDRESS_FORM },
      addresses,
      ...resolveSelectedAddress(addresses, nextAddress.id)
    });
    wx.showToast({
      title: "地址已保存",
      icon: "success"
    });
  },
  openTimeSheet() {
    this.setData({
      timeSheetVisible: true,
      timeSheetStep: "date"
    });
  },
  closeTimeSheet() {
    this.setData({
      timeSheetVisible: false
    });
  },
  selectDate(event) {
    const { key, disabled } = event.currentTarget.dataset;
    if (!key || Number(disabled) === 1) {
      return;
    }
    this.setData({
      selectedDateKey: key
    });
  },
  selectSheetSlot(event) {
    this.setData({
      selectedSlot: event.currentTarget.dataset.slot
    });
  },
  goTimeSlotStep() {
    const selectedDate = findDateOption(this.data.timeMonthGroups, this.data.selectedDateKey)
      || getFirstDateOption(this.data.timeMonthGroups);
    if (!selectedDate) {
      wx.showToast({
        title: "请先选择日期",
        icon: "none"
      });
      return;
    }
    this.setData({
      selectedDateKey: selectedDate.key,
      timeSheetStep: "slot"
    });
  },
  backTimeDateStep() {
    this.setData({
      timeSheetStep: "date"
    });
  },
  confirmTimeSheet() {
    const selectedDate = findDateOption(this.data.timeMonthGroups, this.data.selectedDateKey)
      || getFirstDateOption(this.data.timeMonthGroups);
    const selectedTime = formatSelectedTime(selectedDate, this.data.selectedSlot);
    this.updatePricing({
      selectedDateKey: selectedDate ? selectedDate.key : "",
      selectedTime,
      timeSheetVisible: false
    });
  },
  onNotesInput(event) {
    this.setData({
      notes: event.detail.value
    });
  },
  togglePetList() {
    this.setData({
      petListExpanded: !this.data.petListExpanded
    });
  },
  toggleExtra(event) {
    const id = event.currentTarget.dataset.id;
    const serviceExtras = this.data.serviceExtras.map((item) => (
      item.id === id ? { ...item, selected: !item.selected } : item
    ));
    this.updatePricing({ serviceExtras });
  },
  async applySitterSelection(id) {
    const option = this.data.sitterOptions.find((item) => item.id === id);
    if (!option) {
      return;
    }
    if (option.taskBusy) {
      wx.showToast({
        title: "该喵护官当前任务中",
        icon: "none"
      });
      return;
    }
    this.setData({
      selectedSitterId: id
    });
    const sitter = await fetchSitterDetailViewModel(id).catch(() => getSitterDetailViewModel(id));
    this.setData({ sitter });
  },
  selectSitter(event) {
    this.applySitterSelection(event.currentTarget.dataset.id);
  },
  openSitterList() {
    wx.navigateTo({
      url: `/pages/sitters/index?from=booking&selectedSitterId=${this.data.selectedSitterId || ""}`
    });
  },
  selectSitterGender(event) {
    this.setData({
      sitterGenderPreference: event.currentTarget.dataset.value
    });
  },
  toggleWarmup() {
    this.updatePricing({
      warmupSelected: !this.data.warmupSelected
    });
  },
  toggleAgreement() {
    this.setData({
      agreementAccepted: !this.data.agreementAccepted
    });
  },
  openAgreement() {
    wx.showModal({
      title: "购买协议",
      content: "请确认服务地址、宠物信息、服务时间与喵护官后再提交订单。支付成功后订单进入待接单状态。",
      showCancel: false,
      confirmText: "我知道了"
    });
  },
  async submitBooking() {
    const selectedPets = this.data.pets.filter((item) => this.data.selectedPetIds.includes(item.id));
    const selectedAddress = this.data.selectedAddress;
    const selectedSitter = this.data.sitterOptions.find((item) => item.id === this.data.selectedSitterId);

    if (!selectedPets.length || !selectedAddress || !this.data.selectedTime || !selectedSitter) {
      wx.showToast({
        title: "请先补全宠物、地址、时间和喵护官",
        icon: "none"
      });
      return;
    }

    if (selectedSitter.taskBusy) {
      wx.showToast({
        title: "请选择可预约喵护官",
        icon: "none"
      });
      return;
    }

    if (!this.data.agreementAccepted) {
      wx.showToast({
        title: "请先同意购买协议",
        icon: "none"
      });
      return;
    }

    wx.showLoading({
      title: "提交中",
      mask: true
    });

    let order;
    try {
      order = await createBackendOrder({
        schedule: this.data.selectedTime,
        scheduleText: this.data.selectedTime,
        addressId: selectedAddress.id,
        addressSummary: selectedAddress.detail,
        contactName: selectedAddress.contactName || selectedAddress.contact || "",
        contactPhone: selectedAddress.contactPhone || selectedAddress.phone || "",
        latitude: Number(selectedAddress.latitude || 31.2218),
        longitude: Number(selectedAddress.longitude || 121.5564),
        sitterId: this.data.sitter.id,
        sitterName: this.data.sitter.name,
        petIds: selectedPets.map((item) => item.id).filter(Boolean),
        pets: selectedPets.map((item) => item.name),
        notes: this.data.notes.trim() || "未填写额外备注",
        warmupSelected: this.data.warmupSelected
      });
    } catch (error) {
      order = createPendingPaymentOrder({
        serviceName: SERVICE_NAME,
        sitterId: this.data.sitter.id,
        sitterName: this.data.sitter.name,
        customerId: (getSession() || {}).userId || "",
        schedule: this.data.selectedTime,
        addressSummary: selectedAddress.detail,
        amount: this.data.totalAmount,
        petNames: selectedPets.map((item) => item.name),
        notes: this.data.notes.trim() || "未填写额外备注",
        priceBreakdown: this.data.priceItems.map((item) => ({
          label: item.label,
          value: item.value
        }))
      });
      wx.showToast({
        title: "后端不可用，已保存本地订单",
        icon: "none"
      });
    } finally {
      wx.hideLoading();
    }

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
