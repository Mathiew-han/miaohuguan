Component({
  properties: {
    sitter: {
      type: Object,
      value: {}
    }
  },
  methods: {
    onTapCard() {
      this.triggerEvent("tapcard");
    }
  }
});
