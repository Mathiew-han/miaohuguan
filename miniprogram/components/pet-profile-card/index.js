Component({
  properties: {
    pet: {
      type: Object,
      value: {}
    },
    actionText: {
      type: String,
      value: "编辑"
    }
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction", this.properties.pet);
    }
  }
});
