const { fetchAddresses, createAddress } = require("../../../services/address-store");

const EMPTY_ADDRESS_FORM = {
  title: "",
  baseAddress: "",
  houseNumber: "",
  contactName: "",
  phone: ""
};

Page({
  data: {
    addresses: [],
    defaultAddressCount: 0,
    addressFormVisible: false,
    addressForm: { ...EMPTY_ADDRESS_FORM }
  },
  onShow() {
    this.refreshAddresses();
  },
  async refreshAddresses() {
    const addresses = await fetchAddresses();
    this.setData({
      addresses,
      defaultAddressCount: addresses.filter((item) => item.isDefault).length
    });
  },
  addAddress() {
    this.setData({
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
  chooseLocationForForm() {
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
  async saveAddress() {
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

    await createAddress({
      title: String(form.title || "").trim() || baseAddress,
      baseAddress,
      houseNumber,
      contactName,
      phone,
      contactPhone: phone,
      detail: `${baseAddress} ${houseNumber}`,
      contact: `${contactName} ${phone}`
    });

    this.setData({
      addressFormVisible: false,
      addressForm: { ...EMPTY_ADDRESS_FORM }
    });
    this.refreshAddresses();
    wx.showToast({
      title: "地址已保存",
      icon: "success"
    });
  }
});
