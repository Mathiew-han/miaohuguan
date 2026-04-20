Component({
  properties: {
    status: {
      type: String,
      value: "pending"
    },
    title: String,
    description: String,
    nextActionText: String
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction");
    }
  }
});
