Component({
  properties: {
    pet: {
      type: Object,
      value: {}
    },
    actionText: {
      type: String,
      value: ""
    },
    variant: {
      type: String,
      value: "standalone"
    }
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction", this.properties.pet);
    }
  }
});
